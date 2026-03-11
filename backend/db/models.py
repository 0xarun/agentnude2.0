from sqlalchemy import Column, Integer, String, DateTime, JSON, ForeignKey
from sqlalchemy.orm import relationship
import datetime

from .database import Base

class Agent(Base):
    __tablename__ = "agents"

    id = Column(Integer, primary_key=True, index=True)
    type = Column(String, index=True)
    hostname = Column(String)
    status = Column(String, default="offline")
    last_seen = Column(DateTime, default=datetime.datetime.utcnow)
    token = Column(String, unique=True, index=True)
    capabilities = Column(JSON, default=list)

    tasks = relationship("Task", back_populates="agent")

class Command(Base):
    __tablename__ = "commands"

    id = Column(Integer, primary_key=True, index=True)
    tag = Column(String, unique=True, index=True)
    patterns = Column(JSON, default=list)
    capability = Column(String)
    agent_type = Column(String)
    command_template = Column(String)

class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    agent_id = Column(Integer, ForeignKey("agents.id"))
    capability = Column(String)
    params = Column(JSON, default=dict)
    status = Column(String, default="pending")  # pending, running, completed, failed, timeout
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    results_output = Column(String, nullable=True)
    error_logs = Column(String, nullable=True)

    agent = relationship("Agent", back_populates="tasks")
