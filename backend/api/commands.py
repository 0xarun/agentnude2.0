from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from db.database import get_db
from db import models
from . import schemas

router = APIRouter()

@router.get("/", response_model=List[schemas.CommandResponse])
def get_commands(db: Session = Depends(get_db)):
    return db.query(models.Command).all()

@router.post("/", response_model=schemas.CommandResponse)
def create_command(cmd_in: schemas.CommandCreate, db: Session = Depends(get_db)):
    # Check if tag exists
    cmd = db.query(models.Command).filter(models.Command.tag == cmd_in.tag).first()
    if cmd:
        raise HTTPException(status_code=400, detail="Command tag already exists")
    
    cmd = models.Command(
        tag=cmd_in.tag,
        patterns=cmd_in.patterns,
        capability=cmd_in.capability,
        agent_type=cmd_in.agent_type,
        command_template=cmd_in.command_template
    )
    db.add(cmd)
    db.commit()
    db.refresh(cmd)
    return cmd
