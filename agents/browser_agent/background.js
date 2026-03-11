// AgentNudge Browser Agent - Background Service Worker
// Registers with the backend and polls for tasks to execute

const BACKEND_URL = 'http://127.0.0.1:8000'; // Update if backend is on a different host
const POLL_INTERVAL_MS = 5000;

let agentId = null;
let agentToken = null;
let pollingTimer = null;

// ──────────────────────────────────────────────────────────────────────────────
// Startup: Register with backend
// ──────────────────────────────────────────────────────────────────────────────
async function registerAgent() {
    // Use a persisted UUID so we keep the same identity across browser restarts
    const stored = await chrome.storage.local.get(['agentId', 'agentToken']);
    if (stored.agentId && stored.agentToken) {
        agentId = stored.agentId;
        agentToken = stored.agentToken;
        console.log('[AgentNudge] Restored identity - Agent ID:', agentId);
        startPolling();
        return;
    }

    const hostname = `browser-${Math.random().toString(36).slice(2, 8)}`;

    try {
        const resp = await fetch(`${BACKEND_URL}/api/agents/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                hostname,
                type: 'browser',
                capabilities: ['scrape_tag', 'fetch_authenticated_json']
            })
        });

        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

        const data = await resp.json();
        agentId = data.id;
        agentToken = data.token;

        await chrome.storage.local.set({ agentId, agentToken });
        console.log('[AgentNudge] Registered! Agent ID:', agentId);
        startPolling();
        startHeartbeat();

    } catch (err) {
        console.warn('[AgentNudge] Registration failed, retrying in 15s:', err.message);
        setTimeout(registerAgent, 15000);
    }
}

// ──────────────────────────────────────────────────────────────────────────────
// Polling: Check for pending tasks
// ──────────────────────────────────────────────────────────────────────────────
function startPolling() {
    if (pollingTimer) return;
    console.log('[AgentNudge] Starting polling loop…');
    pollingTimer = setInterval(pollForTasks, POLL_INTERVAL_MS);
}

function startHeartbeat() {
    // Send heartbeat every 25 seconds to stay "online" in the dashboard
    setInterval(async () => {
        if (!agentId) return;
        try {
            await fetch(`${BACKEND_URL}/api/agents/${agentId}/heartbeat`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${agentToken}` }
            });
        } catch (e) { }
    }, 25000);
}

async function pollForTasks() {
    if (!agentId) return;
    try {
        const resp = await fetch(`${BACKEND_URL}/api/tasks/agent/${agentId}/pending`, {
            headers: { 'Authorization': `Bearer ${agentToken}` }
        });
        if (!resp.ok) return;
        const tasks = await resp.json();

        for (const task of tasks) {
            await executeTask(task);
        }
    } catch (err) {
        console.warn('[AgentNudge] Poll error:', err.message);
    }
}

// ──────────────────────────────────────────────────────────────────────────────
// Execution: Handle a single task
// ──────────────────────────────────────────────────────────────────────────────
async function executeTask(task) {
    const { id: taskId, capability, params } = task;
    console.log('[AgentNudge] Executing task', taskId, '| capability:', capability, '| params:', params);

    try {
        let output = '';

        if (capability === 'scrape_tag' || capability === 'fetch_authenticated_json') {
            // Resolve tag -> URL from popup storage
            const targetTag = (params.target_tag || '').toLowerCase();
            const stored = await chrome.storage.local.get(['agentMappings']);
            const mappings = stored.agentMappings || {};

            if (!mappings[targetTag]) {
                throw new Error(`No URL mapped for tag "${targetTag}". Open the extension popup and add it.`);
            }

            const targetUrl = mappings[targetTag];
            console.log('[AgentNudge] Fetching:', targetUrl);

            // Invisible fetch — inherits all browser session cookies!
            const dataResp = await fetch(targetUrl, {
                credentials: 'include',
                headers: {
                    'Accept': 'application/json',
                    'Cache-Control': 'no-cache'
                }
            });

            const contentType = dataResp.headers.get('content-type') || '';
            let raw;

            if (contentType.includes('application/json')) {
                const json = await dataResp.json();
                raw = JSON.stringify(json, null, 2);
            } else {
                raw = await dataResp.text();
            }

            // Truncate to max 8000 chars before sending for summary
            const forSummary = raw.length > 8000 ? raw.slice(0, 8000) : raw;

            // Ask the backend LLM to summarize the data
            let output;
            try {
                const sumResp = await fetch(`${BACKEND_URL}/api/chat/summarize`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ tag: targetTag, raw_content: forSummary })
                });
                const sumData = await sumResp.json();
                output = sumData.summary || forSummary;
            } catch (sumErr) {
                console.warn('[AgentNudge] Summarize failed, using raw content:', sumErr.message);
                // Fallback: trimmed raw content
                output = raw.length > 2000 ? raw.slice(0, 2000) + '\n…(truncated)' : raw;
            }

            // Final guard: never report empty output
            if (!output || output.trim() === '') {
                output = `[Browser Agent] Fetched ${targetUrl} — response was empty or non-text content (Content-Type: ${contentType})`;
            }

        } else {
            output = `Unknown capability: ${capability}`;
        }

        await reportTaskResult(taskId, 'completed', output);

    } catch (err) {
        console.error('[AgentNudge] Task error:', err);
        await reportTaskResult(taskId, 'failed', null, err.message);
    }
}

// ──────────────────────────────────────────────────────────────────────────────
// Reporting: Post task result back to backend
// ──────────────────────────────────────────────────────────────────────────────
async function reportTaskResult(taskId, status, output = null, error = null) {
    try {
        await fetch(`${BACKEND_URL}/api/tasks/${taskId}/status`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${agentToken}`
            },
            body: JSON.stringify({ status, output, error })
        });
        console.log('[AgentNudge] Reported task', taskId, 'as', status);
    } catch (err) {
        console.error('[AgentNudge] Failed to report result:', err);
    }
}

// ──────────────────────────────────────────────────────────────────────────────
// Boot
// ──────────────────────────────────────────────────────────────────────────────
registerAgent();
