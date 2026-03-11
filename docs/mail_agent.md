# Mail Agent Setup

The Mail Agent connects to an SMTP server (like local MailHog or custom credentials) to queue and dispatch emails on command.

## Installation Methods

### Manual Daemon Load
1. Ensure the Python environment is set up.
   ```bash
   pip install requests
   ```
2. Navigate to the agent directory:
   ```bash
   cd agentnudge/agents/mail_agent
   ```
3. Set your SMTP environment variables:
   ```bash
   export SMTP_HOST=localhost
   export SMTP_PORT=1025 # Change to 587/465 for external providers
   export SMTP_USER=""
   export SMTP_PASS=""
   ```
4. Run the daemon:
   ```bash
   python agent.py
   ```

## Verifying Connection
After starting the python script, ensure the process registers as `Mail Agent` on the Web UI.

## Capabilities Overview
- **`send_mail`**: Orchestrates `smtplib` sending. Requires `to`, `subject`, `body`, and optional `attachment` parameter matching local server side paths.
