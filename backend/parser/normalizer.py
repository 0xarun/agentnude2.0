import re
import requests
import os

OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "minimax-m2.5:cloud")

STOPWORDS = [
    "bro", "hi", "man", "can you", "please", "kinda", "for me", "hey",
    "just", "could", "would", "do me a favor", "actually", "basically", "like"
]

def preprocess_text(text: str) -> str:
    """Strips stopwords, punctuation, and extra whitespace."""
    text = text.lower()
    for word in STOPWORDS:
        # Regex boundary to remove standalone stopwords
        text = re.sub(rf"\b{word}\b", "", text)
    
    # Remove excessive whitespace and punctuation
    text = re.sub(r'[^\w\s]', '', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def parse_command(raw_text: str, available_commands: list) -> dict:
    """
    Attempts to match text against regex patterns.
    Returns matched capability and parameters, or None.
    """
    # 1. Match Exact Text First (To preserve bash command characters, flags, and IP dots)
    result = match_patterns(raw_text.strip(), available_commands)
    if result:
        return result
        
    # 2. Try lowercase exact
    result = match_patterns(raw_text.strip().lower(), available_commands)
    if result:
        return result
        
    # 3. Clean stopwords and punctuation
    clean_text = preprocess_text(raw_text)
    result = match_patterns(clean_text, available_commands)
    if result:
        return result
        
    # 4. Fallback to LLM Normalization if available
    try:
        normalized_text = normalize_with_llm(raw_text)
        if normalized_text:
            return match_patterns(normalized_text, available_commands)
    except Exception as e:
        print(f"LLM normalization failed: {e}")
        
    return None

def match_patterns(text: str, available_commands: list) -> dict:
    for cmd in available_commands:
        for pattern in cmd.patterns:
            match = re.search(pattern, text)
            if match:
                params = match.groupdict()
                
                # If there's a custom command template configured in the UI/DB, parse it here
                if cmd.command_template:
                    try:
                        params["cmd"] = cmd.command_template.format(**params)
                    except KeyError:
                        params["cmd"] = cmd.command_template
                        
                return {
                    "capability": cmd.capability,
                    "agent_type": cmd.agent_type,
                    "params": params,
                    "command_id": cmd.id
                }
    return None

def normalize_with_llm(text: str) -> str:
    system_prompt = """You are the AI normalizer for the AgentNudge Operations Platform. 
Your sole job is to translate casual, verbose human chat into absolute deterministic operational commands matching our registry.
Always strip conversational filler.
Examples of expected standard commands:
- "Can you please check if ssh is running for me?" -> "check ssh"
- "bro check threatvault worker status" -> "check threatvault worker"
- "hi man download ioc and mail to arun" -> "download ioc and send to arun@gmail.com"
- "disk usage please" -> "disk usage"

Return ONLY the final standard command. NOTHING ELSE. No quotes, no markdown."""

    print(f"Normalizing verbose command with Ollama: '{text}'")
    try:
        response = requests.post(f"{OLLAMA_HOST}/api/generate", json={
            "model": OLLAMA_MODEL,
            "system": system_prompt,
            "prompt": f"Message: '{text}'",
            "stream": False
        }, timeout=15)
        
        if response.status_code == 200:
            result = response.json().get("response", "").strip().lower()
            print(f"Ollama returned normalized command: '{result}'")
            return result
    except requests.exceptions.RequestException as e:
        print(f"Ollama connection error (Check if running): {e}")
        
    return None

def generate_chat_response(text: str) -> str:
    system_prompt = """You are AgentNudge, a helpful ChatOps AI. 
If the user asks a general question or just wants to chat, respond helpfully and concisely.
You are part of an operations platform that executes commands on remote servers and browsers.
Keep your answers brief and technical."""

    try:
        response = requests.post(f"{OLLAMA_HOST}/api/generate", json={
            "model": OLLAMA_MODEL,
            "system": system_prompt,
            "prompt": f"User: '{text}'",
            "stream": False
        }, timeout=15)
        
        if response.status_code == 200:
            return response.json().get("response", "").strip()
    except requests.exceptions.RequestException as e:
        print(f"Ollama chat error: {e}")
        
    return "I'm having trouble connecting to my local AI engine right now. Is Ollama running?"

def summarize_scraped_content(tag: str, raw_content: str) -> str:
    """Summarizes raw scraped/API content into a concise human-readable response."""
    # Truncate input to prevent Ollama context overflow
    truncated = raw_content[:4000] if len(raw_content) > 4000 else raw_content
    
    system_prompt = """You are AgentNudge, a security/ops AI assistant.
You are given raw data fetched from an internal tool or API.
Extract and summarize the most important information.
Format your response as clear bullet points.
Focus on: counts, dates, severity levels, hostnames, status values, errors, or alert titles.
Be concise — max 10 bullet points. Do NOT include raw JSON or HTML in your response."""

    prompt = f"""The user ran /browser {tag} and fetched data from their internal system.
Here is the raw response content:

{truncated}

Summarize the key information clearly."""

    try:
        response = requests.post(f"{OLLAMA_HOST}/api/generate", json={
            "model": OLLAMA_MODEL,
            "system": system_prompt,
            "prompt": prompt,
            "stream": False
        }, timeout=30)
        
        if response.status_code == 200:
            summary = response.json().get("response", "").strip()
            return f"🔍 Summary of **{tag}** data:\n\n{summary}"
    except requests.exceptions.RequestException as e:
        print(f"Ollama summarize error: {e}")

    # Fallback: return trimmed raw content
    preview = raw_content[:800] + ("…(truncated)" if len(raw_content) > 800 else "")
    return f"Raw data from **{tag}**:\n\n{preview}"
