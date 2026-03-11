import os
import sys
import smtplib
import ssl
from email.message import EmailMessage

# Find the repo root (agents/mail_agent -> agents -> repo_root)
_repo_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
_env_path = os.path.join(_repo_root, "backend", ".env")

# Load backend/.env if present
try:
    from dotenv import load_dotenv
    load_dotenv(_env_path)
    print(f"[MailAgent] Loaded environment from {_env_path}")
except ImportError:
    # If dotenv not available, fall back to reading the file manually
    if os.path.exists(_env_path):
        with open(_env_path) as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, _, v = line.partition("=")
                    os.environ.setdefault(k.strip(), v.strip())

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from base_agent import BaseAgent

# Resend SMTP settings (read from environment / .env)
SMTP_HOST = os.getenv("SMTP_HOST", "smtp.resend.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "465"))
SMTP_USER = os.getenv("SMTP_USER", "resend")
SMTP_PASS = os.getenv("RESEND_API_KEY", "")  # Your Resend API key
FROM_ADDRESS = os.getenv("MAIL_FROM", "onboarding@resend.dev")

class MailAgent(BaseAgent):
    def __init__(self):
        super().__init__("mail", ["send_mail"])
        
    def send_email(self, to: str, subject: str, body: str, attachment_path: str = None) -> dict:
        if not SMTP_PASS:
            return {"success": False, "error": "RESEND_API_KEY is not set in environment."}
        
        msg = EmailMessage()
        msg['Subject'] = subject
        msg['From'] = FROM_ADDRESS
        msg['To'] = to
        msg.set_content(body)
        
        if attachment_path and os.path.exists(attachment_path):
            with open(attachment_path, 'rb') as fp:
                msg.add_attachment(fp.read(), maintype='application', subtype='octet-stream', filename=os.path.basename(attachment_path))
                
        try:
            # Resend uses SSL on port 465 (not STARTTLS)
            ctx = ssl.create_default_context()
            with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, context=ctx) as server:
                server.login(SMTP_USER, SMTP_PASS)
                server.send_message(msg)
            return {"success": True, "output": f"Email sent to {to}"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def execute_task(self, task: dict):
        print(f"[MailAgent] Executing task {task['id']}: {task['capability']}")
        
        if task["capability"] == "send_mail":
            params = task.get("params", {})
            to = params.get("to")
            subject = params.get("subject", "AgentNudge Notification")
            body = params.get("body", "Attached files or notification from AgentNudge.")
            att = params.get("attachment")
            
            if not to:
                self.update_task_status(task["id"], "failed", error="Missing 'to' parameter")
                return
                
            res = self.send_email(to, subject, body, att)
            if res["success"]:
                self.update_task_status(task["id"], "completed", output=res["output"])
            else:
                self.update_task_status(task["id"], "failed", error=res.get("error"))
        else:
            self.update_task_status(task["id"], "failed", error="Unknown capability")

if __name__ == "__main__":
    agent = MailAgent()
    agent.run_loop()
