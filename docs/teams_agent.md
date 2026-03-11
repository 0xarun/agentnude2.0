# Teams Agent Setup

The Teams Agent dispatches alerts and chat-ops command updates into a configured Microsoft Teams channel via Inbound Webhooks.

## Installation Methods

### Manual Daemon Load
1. Open Microsoft Teams, click the **...** next to your channel name and go to **Connectors**.
2. Add an **Incoming Webhook** and copy the associated URL.
3. On the host server where the agent runs, install dependencies:
   ```bash
   pip install requests
   ```
4. Put the webhook into the environment variables:
   ```bash
   export TEAMS_WEBHOOK_URL="https://your.teams.domain.com/webhookb2/..."
   ```
5. Navigate to the agent directory:
   ```bash
   cd agentnudge/agents/teams_agent
   ```
6. Run the local daemon:
   ```bash
   python agent.py
   ```

## Verifying Connection
After starting the python script, ensure the process registers as `Teams Agent` on the Web UI. It will be immediately ready to broadcast messages.

## Capabilities Overview
- **`send_teams_message`**: Receives a `message` parameter from the task queue and relays it as a chat card to Microsoft Teams. 
