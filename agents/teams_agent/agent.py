import os
import sys
import requests

# Find the repo root (agents/teams_agent -> agents -> repo_root)
_repo_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
_env_path = os.path.join(_repo_root, "backend", ".env")

# Load backend/.env if present
try:
    from dotenv import load_dotenv
    load_dotenv(_env_path)
    print(f"[TeamsAgent] Loaded environment from {_env_path}")
except ImportError:
    # Fallback: parse .env manually if dotenv not installed
    if os.path.exists(_env_path):
        with open(_env_path) as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, _, v = line.partition("=")
                    os.environ.setdefault(k.strip(), v.strip())

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from base_agent import BaseAgent

TEAMS_WEBHOOK_URL = os.getenv("TEAMS_WEBHOOK_URL", "")

class TeamsAgent(BaseAgent):
    def __init__(self):
        super().__init__("teams", ["send_teams_message"])
        if not TEAMS_WEBHOOK_URL:
            print("[TeamsAgent] WARNING: TEAMS_WEBHOOK_URL is not set in .env")
        else:
            print(f"[TeamsAgent] Webhook URL loaded: {TEAMS_WEBHOOK_URL[:40]}...")

    def send_webhook(self, message: str) -> dict:
        if not TEAMS_WEBHOOK_URL:
            return {"success": False, "error": "TEAMS_WEBHOOK_URL is not set. Add it to backend/.env and restart."}

        # Microsoft Teams Adaptive Card format (works with both Workflows and Incoming Webhook)
        payload = {
            "type": "message",
            "attachments": [
                {
                    "contentType": "application/vnd.microsoft.card.adaptive",
                    "content": {
                        "$schema": "http://adaptivecards.io/schemas/adaptive-card.json",
                        "type": "AdaptiveCard",
                        "version": "1.2",
                        "body": [
                            {
                                "type": "TextBlock",
                                "text": "🤖 AgentNudge",
                                "weight": "Bolder",
                                "color": "Accent"
                            },
                            {
                                "type": "TextBlock",
                                "text": message,
                                "wrap": True
                            }
                        ]
                    }
                }
            ]
        }

        try:
            resp = requests.post(TEAMS_WEBHOOK_URL, json=payload, timeout=10)
            if resp.status_code in [200, 201, 202]:
                return {"success": True, "output": f"✅ Message posted to Teams successfully."}
            # Some webhooks return 200 with "1" as body indicating success
            if resp.text.strip() == "1":
                return {"success": True, "output": "✅ Message posted to Teams successfully."}
            return {"success": False, "error": f"Webhook returned HTTP {resp.status_code}: {resp.text[:200]}"}
        except requests.exceptions.Timeout:
            return {"success": False, "error": "Webhook request timed out after 10s."}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def execute_task(self, task: dict):
        print(f"[TeamsAgent] Executing task {task['id']}: {task['capability']}")

        if task["capability"] == "send_teams_message":
            params = task.get("params", {})\
            
            # Capture message from params (matched from chat pattern)
            message = params.get("message", "").strip()
            if not message:
                message = "Notification from AgentNudge"

            res = self.send_webhook(message)
            if res["success"]:
                self.update_task_status(task["id"], "completed", output=res["output"])
            else:
                self.update_task_status(task["id"], "failed", error=res.get("error", "Unknown error"))
        else:
            self.update_task_status(task["id"], "failed", error=f"Unknown capability: {task['capability']}")

if __name__ == "__main__":
    agent = TeamsAgent()
    agent.run_loop()
