from tasks.celery_app import celery_app
from db.database import SessionLocal
from db import models
from parser.normalizer import parse_command
import json

@celery_app.task(name="tasks.worker.process_chat_command")
def process_chat_command(chat_text: str, user_id: str, parsed: dict = None):
    db = SessionLocal()
    try:
        # Fast path if API already parsed the command text accurately
        if not parsed:
            commands = db.query(models.Command).all()
            parsed = parse_command(chat_text, commands)
            
        if not parsed:
            return {"status": "error", "message": "Could not understand the command.", "text": chat_text}
            
        # Find an available agent
        query = db.query(models.Agent).filter(
            models.Agent.type == parsed["agent_type"],
            models.Agent.status == "online"
        )
        
        target_hostname = parsed["params"].get("target_agent")
        if target_hostname:
            query = query.filter(models.Agent.hostname == target_hostname)
            
        agent = query.first() # In a real app we'd do load balancing or capabilities matching more strictly
        
        if not agent:
            msg = f"No online agent type '{parsed['agent_type']}' found"
            if target_hostname:
                msg += f" with hostname '{target_hostname}'"
            return {"status": "error", "message": msg + "."}
            
        # Create task
        task = models.Task(
            agent_id=agent.id,
            capability=parsed["capability"],
            params=parsed["params"],
            status="pending"
        )
        db.add(task)
        db.commit()
        db.refresh(task)
        
        return {
            "status": "success", 
            "message": "Task created", 
            "task_id": task.id, 
            "agent": agent.hostname
        }
    finally:
        db.close()
