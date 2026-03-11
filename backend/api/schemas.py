from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from datetime import datetime

class AgentRegister(BaseModel):
    hostname: str
    type: str
    capabilities: List[str]

class AgentResponse(BaseModel):
    id: int
    hostname: str
    type: str
    status: str
    last_seen: datetime
    capabilities: List[str]
    token: str

class CommandCreate(BaseModel):
    tag: str
    patterns: List[str]
    capability: str
    agent_type: str
    command_template: str

class CommandResponse(CommandCreate):
    id: int

class TaskResponse(BaseModel):
    id: int
    agent_id: int
    capability: str
    params: Dict[str, Any]
    status: str
    created_at: datetime
    completed_at: Optional[datetime]
    results_output: Optional[str]
    error_logs: Optional[str]

class TaskResultUpdate(BaseModel):
    status: str
    output: Optional[str] = None
    error: Optional[str] = None
