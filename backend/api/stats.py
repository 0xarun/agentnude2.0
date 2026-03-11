from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from db.database import get_db
from db import models

router = APIRouter()

@router.get("/")
def get_stats(db: Session = Depends(get_db)):
    agents_count = db.query(models.Agent).count()
    tasks_count = db.query(models.Task).count()
    commands_count = db.query(models.Command).count()
    
    return {
        "agents": agents_count,
        "tasks": tasks_count,
        "commands": commands_count,
        "redis_status": "online",  # We can add actual ping later
        "database_status": "online",
        "celery_status": "online"
    }
