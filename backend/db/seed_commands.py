import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.orm import Session
from db.database import SessionLocal
from db import models

def seed_db():
    db = SessionLocal()
    # Always wipe and reseed so we keep commands up-to-date
    db.query(models.Command).delete()
    db.commit()

    commands = [
        models.Command(
            tag="Check System Service",
            patterns=[r"check (?P<service>ssh|nginx|docker|apache2|mysql|postgres|redis)(?:\s+on\s+(?P<target_agent>[\w\.-]+))?"],
            capability="check_service",
            agent_type="linux",
            command_template="systemctl status {service}"
        ),
        models.Command(
            tag="Check Disk Usage",
            patterns=[r"(?:check )?(?:system )?disk (?:usage|space)(?:\s+on\s+(?P<target_agent>[\w\.-]+))?"],
            capability="disk_usage",
            agent_type="linux",
            command_template="df -h"
        ),
        models.Command(
            tag="Check Process List",
            patterns=[r"process list(?:\s+on\s+(?P<target_agent>[\w\.-]+))?", r"(?:check )?top processes(?:\s+on\s+(?P<target_agent>[\w\.-]+))?"],
            capability="process_list",
            agent_type="linux",
            command_template="ps aux --sort=-%cpu | head -n 10"
        ),
        models.Command(
            tag="Check Active Ports",
            patterns=[r"check (?:active |open )?ports(?:\s+on\s+(?P<target_agent>[\w\.-]+))?"],
            capability="port_check",
            agent_type="linux",
            command_template="ss -tulnp"
        ),
        models.Command(
            tag="Send to Teams message",
            patterns=[r"(?:send|message) (?:to )?teams(?::)?\s*(?P<message>.*)"],
            capability="send_teams_message",
            agent_type="teams",
            command_template=""
        ),
        models.Command(
            tag="Slash: Execute Raw Bash",
            patterns=[r"^/run\s+(?P<cmd>.+?)(?:\s+on\s+(?P<target_agent>[\w\.-]+))?$"],
            capability="run_command",
            agent_type="linux",
            command_template="{cmd}"
        ),
        models.Command(
            tag="Slash: Service Status",
            patterns=[r"^/status\s+(?P<service>[\w\.-]+)(?:\s+on\s+(?P<target_agent>[\w\.-]+))?$"],
            capability="check_service",
            agent_type="linux",
            command_template="systemctl status {service}"
        ),
        models.Command(
            tag="Slash: Start Service",
            patterns=[r"^/start\s+(?P<service>[\w\.-]+)(?:\s+on\s+(?P<target_agent>[\w\.-]+))?$"],
            capability="run_command",
            agent_type="linux",
            command_template="systemctl start {service} && systemctl status {service}"
        ),
        models.Command(
            tag="Slash: Check Disk",
            patterns=[r"^/disk(?:\s+on\s+(?P<target_agent>[\w\.-]+))?$"],
            capability="disk_usage",
            agent_type="linux",
            command_template="df -h && echo '' && lsblk"
        ),
        models.Command(
            tag="Slash: Browser Scrape Tag",
            patterns=[r"^/browser\s+(?P<target_tag>[\w-]+)$"],
            capability="scrape_tag",
            agent_type="browser",
            command_template=""
        ),
        models.Command(
            tag="Send Email",
            patterns=[
                r"(?:send|write|compose) (?:a |an |the )?(?:mail|email)(?: to)?\s+(?P<to>[\w.@+-]+)\s+(?P<body>.+)",
                r"email\s+(?P<to>[\w.@+-]+)\s+(?P<body>.+)",
                r"/mail\s+(?P<to>[\w.@+-]+)\s+(?P<body>.+)"
            ],
            capability="send_mail",
            agent_type="mail",
            command_template=""
        )
    ]

    for c in commands:
        db.add(c)
    
    db.commit()
    print("Database seeded with default commands.")
    db.close()

if __name__ == "__main__":
    seed_db()
