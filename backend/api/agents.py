from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from typing import List
import uuid
from datetime import datetime

from db.database import get_db
from db import models
from . import schemas

router = APIRouter()

from fastapi.responses import FileResponse
from fastapi import Request
import os

@router.get("/install.sh")
def get_install_script(request: Request):
    base_url = str(request.base_url).rstrip("/")
    script = f"""#!/bin/bash
echo "Installing AgentNudge Linux Daemon..."
mkdir -p /opt/agentnudge
cd /opt/agentnudge

if ! command -v python3 &> /dev/null
then
    echo "Python3 could not be found. Please install python3."
    exit
fi

echo "Fetching agent payload from {{base_url}}..."
curl -sSL {base_url}/api/agents/payload/base_agent.py -o base_agent.py
mkdir -p linux_agent
curl -sSL {base_url}/api/agents/payload/linux_agent.py -o linux_agent/agent.py

echo "Installing requests library..."
python3 -m pip install requests

echo "Starting agent in background..."
export BACKEND_URL={base_url}
nohup python3 linux_agent/agent.py > agent.log 2>&1 &

echo "Linux Agent installed and started successfully!"
echo "Check the Web UI Agents page to verify connection."
"""
    return Response(content=script, media_type="text/plain")

@router.get("/payload/{file_name}")
def get_agent_payload(file_name: str):
    root_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    if file_name == "base_agent.py":
        return FileResponse(os.path.join(root_dir, "agents", "base_agent.py"))
    elif file_name == "linux_agent.py":
        return FileResponse(os.path.join(root_dir, "agents", "linux_agent", "agent.py"))
    raise HTTPException(status_code=404, detail="Payload not found")

@router.post("/register", response_model=schemas.AgentResponse)
def register_agent(agent_in: schemas.AgentRegister, db: Session = Depends(get_db)):
    # Check if agent exists by hostname and type
    agent = db.query(models.Agent).filter(
        models.Agent.hostname == agent_in.hostname,
        models.Agent.type == agent_in.type
    ).first()

    if not agent:
        agent = models.Agent(
            hostname=agent_in.hostname,
            type=agent_in.type,
            token=str(uuid.uuid4())
        )
        db.add(agent)
    
    agent.capabilities = agent_in.capabilities
    agent.status = "online"
    agent.last_seen = datetime.utcnow()
    
    db.commit()
    db.refresh(agent)
    return agent

@router.post("/{agent_id}/heartbeat")
def agent_heartbeat(agent_id: int, db: Session = Depends(get_db)):
    agent = db.query(models.Agent).filter(models.Agent.id == agent_id).first()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    agent.last_seen = datetime.utcnow()
    agent.status = "online"
    db.commit()
    return {"status": "ok"}

@router.get("/", response_model=List[schemas.AgentResponse])
def get_agents(db: Session = Depends(get_db)):
    return db.query(models.Agent).all()
