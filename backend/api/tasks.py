from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime

from db.database import get_db
from db import models
from . import schemas

router = APIRouter()

@router.get("/agent/{agent_id}/pending", response_model=List[schemas.TaskResponse])
def get_pending_tasks(agent_id: int, db: Session = Depends(get_db)):
    tasks = db.query(models.Task).filter(
        models.Task.agent_id == agent_id,
        models.Task.status == "pending"
    ).all()
    return tasks
@router.get("/{task_id}", response_model=schemas.TaskResponse)
def get_task(task_id: int, db: Session = Depends(get_db)):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.post("/{task_id}/status")
def update_task_status(task_id: int, status_update: schemas.TaskResultUpdate, db: Session = Depends(get_db)):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    task.status = status_update.status
    if status_update.output is not None:
        task.results_output = status_update.output
    if status_update.error is not None:
        task.error_logs = status_update.error
        # Mirror error into results_output so the chat UI shows it
        if not task.results_output:
            task.results_output = f"Error: {status_update.error}"
        
    if task.status in ["completed", "failed", "timeout"]:
        task.completed_at = datetime.utcnow()
        
    db.commit()
    return {"status": "ok"}
