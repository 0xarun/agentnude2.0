# AgentNudge Browser Extension Agent

A Chrome Extension that registers with the AgentNudge backend and executes authenticated data-fetching tasks inside your browser session.

## Files

| File | Purpose |
|---|---|
| `manifest.json` | Chrome Manifest V3 configuration |
| `background.js` | Background service worker — registers, polls for tasks, executes fetches |
| `popup.html` | Extension popup UI |
| `popup.js` | Popup logic for saving Tag → URL mappings |

---

## Installation (Load Unpacked in Chrome)

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer Mode** (toggle in top-right corner)
3. Click **Load unpacked**
4. Select the folder: `agents/browser_agent/`
5. The extension icon will appear in your Chrome toolbar

---

## Connecting the Extension

1. Make sure your **AgentNudge backend** is running on `http://127.0.0.1:8000`
2. Click the **AgentNudge extension icon** in your Chrome toolbar
3. The extension auto-registers with the backend when it first loads
4. Check the **Agents page** in the Web UI to see a new `browser` type agent appear online

> If you backend runs on a different host or port, edit the `BACKEND_URL` constant at the top of `background.js` before loading the extension.

---

## Adding URL Tag Mappings

Click the extension icon in Chrome and fill in:
- **Tag Name**: a short keyword you'll type in the chat (e.g. `elastic`)
- **Target API URL**: the full URL to fetch (e.g. `https://siem.company.com/api/alerts?size=10`)

The mapping is stored securely in the browser's local storage. Add as many as you need.

---

## Using in ChatOps

Once your tag is saved, in the AgentNudge Chat terminal type:

```
/browser elastic
```

The extension receives the task, looks up the URL you saved for `elastic`, makes an invisible `fetch()` request (inheriting your active login cookies), and returns the data to the ChatOps terminal.

---

## How the Authenticated Fetch Works

The `fetch()` in `background.js` runs with `credentials: 'include'`. This means Chrome automatically attaches:
- All active session cookies for the target domain
- Authentication headers from your logged-in browser session

This lets you access Elastic SIEM, internal dashboards, or any page you're already logged into — no OAuth setup needed.
