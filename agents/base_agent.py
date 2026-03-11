import os
import time
import requests
import socket
import threading

BACKEND_URL = os.getenv("BACKEND_URL", "http://127.0.0.1:8000")

class BaseAgent:
    def __init__(self, agent_type: str, capabilities: list):
        self.agent_type = agent_type
        self.hostname = socket.gethostname()
        self.capabilities = capabilities
        self.agent_id = None
        self.token = None
        self.polling_interval = 5  # seconds
    
    def register(self):
        print(f"[{self.agent_type}] Registering with backend at {BACKEND_URL}...")
        try:
            resp = requests.post(f"{BACKEND_URL}/api/agents/register", json={
                "hostname": self.hostname,
                "type": self.agent_type,
                "capabilities": self.capabilities
            })
            resp.raise_for_status()
            data = resp.json()
            self.agent_id = data["id"]
            self.token = data["token"]
            print(f"[{self.agent_type}] Registered successfully. ID: {self.agent_id}")
            return True
        except Exception as e:
            print(f"[{self.agent_type}] Registration failed: {e}")
            return False

    def heartbeat_loop(self):
        while True:
            try:
                if self.agent_id:
                    requests.post(f"{BACKEND_URL}/api/agents/{self.agent_id}/heartbeat")
            except Exception as e:
                pass
            time.sleep(30)
            
    def fetch_tasks(self):
        try:
            resp = requests.get(f"{BACKEND_URL}/api/tasks/agent/{self.agent_id}/pending")
            return resp.json() if resp.status_code == 200 else []
        except Exception as e:
            return []

    def update_task_status(self, task_id: int, status: str, output: str = None, error: str = None):
        try:
            requests.post(f"{BACKEND_URL}/api/tasks/{task_id}/status", json={
                "status": status,
                "output": output,
                "error": error
            })
        except Exception as e:
            print(f"Failed to update task {task_id}: {e}")

    def execute_task(self, task: dict):
        raise NotImplementedError("Must implement execute_task")

    def run_loop(self):
        while not self.register():
            time.sleep(5)
            
        threading.Thread(target=self.heartbeat_loop, daemon=True).start()
        
        print(f"[{self.agent_type}] Polling for tasks...")
        while True:
            tasks = self.fetch_tasks()
            for t in tasks:
                self.update_task_status(t["id"], "running")
                try:
                    self.execute_task(t)
                except Exception as e:
                    self.update_task_status(t["id"], "failed", error=str(e))
            time.sleep(self.polling_interval)
