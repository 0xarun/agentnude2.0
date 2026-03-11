from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from db.database import get_db
from db import models
from tasks.worker import process_chat_command
from parser.normalizer import parse_command, generate_chat_response, summarize_scraped_content

router = APIRouter()

class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            await connection.send_json(message)

manager = ConnectionManager()

class ChatMessage(BaseModel):
    user_id: str
    message: str

@router.post("/")
def post_chat_message(chat: ChatMessage, db: Session = Depends(get_db)):
    # Check if this maps to a command
    commands = db.query(models.Command).all()
    parsed = parse_command(chat.message, commands)
    
    if parsed:
        # Enqueue to Celery for remote execution
        task = process_chat_command.delay(chat.message, chat.user_id, parsed=parsed)
        return {"type": "task", "status": "processing", "message": "Command received", "job_id": task.id}
    else:
        # Just answer it conversationally directly via LLM
        reply = generate_chat_response(chat.message)
        return {"type": "chat", "message": reply}

from tasks.celery_app import celery_app
from celery.result import AsyncResult

@router.get("/job/{job_id}")
def get_job_status(job_id: str):
    res = AsyncResult(job_id, app=celery_app)
    if res.ready():
        return {"ready": True, "result": res.result}
    return {"ready": False}

class SummarizeRequest(BaseModel):
    tag: str
    raw_content: str

@router.post("/summarize")
def summarize_data(req: SummarizeRequest):
    """Browser extension calls this to get an LLM summary of raw scraped content."""
    summary = summarize_scraped_content(req.tag, req.raw_content)
    return {"summary": summary}

@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            # Respond to ping or handle immediate feedback
            await websocket.send_text(f"Message text was: {data}")
    except WebSocketDisconnect:
        manager.disconnect(websocket)
