import os
import sys
import subprocess

# Add parent directory to path to import BaseAgent
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from base_agent import BaseAgent

MAX_LINES = 50
MAX_CHARS = 5000
TIMEOUT = 30  # seconds

class LinuxAgent(BaseAgent):
    def __init__(self):
        super().__init__("linux", [
            "check_service", "run_command", "disk_usage", "process_list", "port_check"
        ])
        
    def truncate_output(self, output: str) -> str:
        lines = output.splitlines()
        if len(lines) > MAX_LINES:
            output = "\n".join(lines[:MAX_LINES]) + f"\n... [{len(lines) - MAX_LINES} more lines truncated]"
            
        if len(output) > MAX_CHARS:
            output = output[:MAX_CHARS] + f"... [{len(output) - MAX_CHARS} more chars truncated]"
            
        return output

    def execute_command_safely(self, cmd: str) -> dict:
        # Simple blacklist check
        blacklist = ["rm -rf", ":(){:|:&};:", "mkfs", "dd"]
        for b in blacklist:
            if b in cmd:
                return {"success": False, "error": f"Command blocked by blacklist: {b}"}
                
        try:
            result = subprocess.run(
                cmd, shell=True, capture_output=True, text=True, timeout=TIMEOUT
            )
            output = result.stdout.strip() if result.returncode == 0 else result.stderr.strip()
            if not output and result.returncode == 0:
                output = "[Command executed successfully, no output]"
            if result.returncode == 0:
                return {"success": True, "output": self.truncate_output(output)}
            else:
                err = output or f"Command exited with code {result.returncode}"
                return {"success": False, "error": self.truncate_output(err)}
        except subprocess.TimeoutExpired:
            return {"success": False, "error": "Command timed out."}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def execute_task(self, task: dict):
        print(f"[LinuxAgent] Executing task {task['id']}: {task['capability']}")
        
        cap = task["capability"]
        params = task.get("params", {})
        
        cmd = ""
        if cap == "run_command":
            cmd = params.get("cmd", "")
        elif cap == "check_service":
            service = params.get("service", "")
            cmd = f"systemctl status {service}"
        elif cap == "disk_usage":
            cmd = "df -h"
        elif cap == "process_list":
            cmd = "ps aux --sort=-%cpu | head -n 10"
        elif cap == "port_check":
            cmd = "ss -tulnp"
            
        if not cmd:
            self.update_task_status(task["id"], "failed", error=f"Unknown capability '{cap}' or missing parameters")
            return
            
        res = self.execute_command_safely(cmd)
        if res["success"]:
            self.update_task_status(task["id"], "completed", output=res["output"])
        else:
            self.update_task_status(task["id"], "failed", error=res.get("error", "Command failed"))

if __name__ == "__main__":
    agent = LinuxAgent()
    agent.run_loop()
