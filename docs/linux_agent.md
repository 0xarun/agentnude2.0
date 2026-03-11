# Linux Agent Setup

The Linux Agent runs as a background process on your Linux servers to execute OS-level commands deterministicly based on the Backend Task Queue.

## Installation Methods

### 1. Quick One-liner
You can deploy the agent instantly over SSH by running the following command on your target server:
```bash
curl -sSL http://127.0.0.1:8000/api/agents/install.sh | bash
```

### 2. Manual Installation
1. Clone the repository to the server.
2. Navigate to the agent directory:
   ```bash
   cd agentnudge/agents/linux_agent
   ```
3. Install dependencies (if any). The base agent requires `requests`.
   ```bash
   pip install requests
   ```
4. Run the daemon:
   ```bash
   python agent.py
   ```

## Verifying Connection
Once the script is running, check the Web UI **Agents** page. A new Linux Agent should appear online within seconds, showing its active capabilities (e.g., `check_service`, `run_command`).

## Capabilities Overview
- **`run_command`**: General bash command execution (filtered by a strict blacklist).
- **`check_service`**: Runs `systemctl status <service>`.
- **`disk_usage`**: Extracts output from `df -h`.
- **`process_list`**: Lists top 10 CPU consuming processes.
- **`port_check`**: Checks active listening ports via `ss -tulnp`.

## Security Features
- **Timeouts**: All commands are terminated forcefully if they exceed 15 seconds.
- **Output Limits**: Max 5 lines and 500 characters sent back to the control plane.
- **Blacklists**: Hardcoded rejection of destructive commands like `rm -rf`.
