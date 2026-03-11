# AgentNudge Operations Platform

A centralized operations platform that controls distributed agents through a chat interface and command registry.

## Project Overview

The platform allows users to execute operational tasks across multiple environments (Linux servers, Browsers, Microsoft Teams, Email) using simple conversational chat commands. By leveraging a centralized command registry, tasks execute deterministically without relying heavily on LLM reasoning.

### Architecture Diagram

```mermaid
graph TD
    User([User Chat Input]) --> WebUI[Web UI (Next.js)]
    WebUI -- REST & WebSocket --> API[FastAPI Backend]
    
    subgraph Backend Container
        API --> Parser[Command Normalizer/Parser]
        API --> TaskMan[Task Manager]
        Parser -.->|LLM Fallback| Ollama[(Ollama)]
        Parser --> DB[(PostgreSQL)]
        TaskMan --> Celery[Celery Workers]
    end
    
    Celery --> Redis[(Redis Queue)]
    
    Redis --> LinuxAgent[Linux Agent]
    Redis --> BrowserAgent[Browser Extension Agent]
    Redis --> MailAgent[Mail SMTP Agent]
    Redis --> TeamsAgent[Teams Webhook Agent]
    
    LinuxAgent --> API
    BrowserAgent --> API
    MailAgent --> API
    TeamsAgent --> API
```

## Features
- **Deterministic Command Parsing:** Uses regex maps for blazing fast execution, with optional LLM fallback for parsing highly ambiguous inputs.
- **Distributed Agents:** Lightweight Python daemons and Browser extensions pulling tasks over REST/WebSockets.
- **Observability:** Glassmorphism Next.js UI monitoring real-time server metrics, queue counts, and live logs.
- **Security Constraints:** Agents enforce strict shell timeouts, blacklist checks, and output size truncating capabilities (Max 5 lines / 500 chars).
- **Multi-step execution:** Orchestrate capabilities like `"download ioc and send to arun@gmail.com"`.

---

## Installation Guide

### Infrastructure (Postgres & Redis)
The backend requires PostgreSQL and Redis.
By default, the `.env` configuration points to a remote instance at `10.202.228.179`.

### 1. Backend Setup (FastAPI & Celery)
Open a terminal in the `backend/` directory:

```bash
# Create a virtual environment
python -m venv venv
# Activate it
source venv/bin/activate  # On Windows: .\venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run initialization to create the DB tables
python -m db.init_db

# Start the FastAPI Server
uvicorn main:app --reload

# Start the Celery Worker (In a separate terminal, within the backend folder)
celery -A tasks.celery_app worker --loglevel=info -P solo
```

### 2. Web UI Setup (Next.js)
Open a terminal in the `web/` directory:

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```
Navigate to `http://localhost:3000` to view the beautiful dashboard.

### 3. Agent Setup
Agents run independently. 

**Linux Agent:**
```bash
cd agents/linux_agent
python agent.py
```
*(Optionally, create a systemd service for persistence).*

**Browser Agent:**
1. Open Google Chrome.
2. Go to `chrome://extensions`.
3. Enable "Developer mode".
4. Click "Load unpacked" and select the `agents/browser_agent/` folder.

**Mail / Teams Agents:**
Configure environment variables (`SMTP_HOST`, `TEAMS_WEBHOOK_URL`) before running the Python scripts.

---

## Example Commands
In the ChatOps Web UI terminal, try firing these commands:
- `check ssh`
- `disk usage`
- `download ioc`
- `download ioc and send to email`
- `scrape page`

## Security Notes
1. **Command Blacklist**: The Linux Agent inherently blocks dangerous commands (e.g., `rm -rf`, `dd`, `mkfs`).
2. **Output Formatting**: The platform forces output truncation at 500 characters or 5 lines to prevent log flooding.
3. **Agent Tokens**: Agents use authenticated UUIDs for verifying identity during polling loops. 
