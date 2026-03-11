from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api import agents, commands, tasks, chat, stats

app = FastAPI(title="AgentNudge Operations Platform")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(agents.router, prefix="/api/agents", tags=["Agents"])
app.include_router(commands.router, prefix="/api/commands", tags=["Commands"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["Tasks"])
app.include_router(chat.router, prefix="/api/chat", tags=["Chat"])
app.include_router(stats.router, prefix="/api/stats", tags=["Stats"])

@app.get("/health")
def read_health():
    return {"status": "ok"}
