"use client"

import { useState, useRef, useEffect } from 'react'
import { Send, TerminalSquare, Loader2, StopCircle, Command as CmdIcon } from 'lucide-react'
import axios from 'axios'
import { clsx } from 'clsx'

type Message = {
    id: string
    role: 'user' | 'system'
    content: string
    status?: 'pending' | 'running' | 'completed' | 'failed'
    task_id?: number
}

export default function ChatPage() {
    const [messages, setMessages] = useState<Message[]>([])
    const [input, setInput] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [isMounted, setIsMounted] = useState(false)
    const [commands, setCommands] = useState<any[]>([])
    const [agents, setAgents] = useState<any[]>([])
    const [showAutocomplete, setShowAutocomplete] = useState(false)
    const [filteredSuggestions, setFilteredSuggestions] = useState<any[]>([])
    const [selectedIndex, setSelectedIndex] = useState(0)
    const cancelledTasks = useRef<Set<string>>(new Set())
    const bottomRef = useRef<HTMLDivElement>(null)

    const isAnyPending = messages.some(m => m.status === 'pending')

    useEffect(() => {
        setIsMounted(true)
        const saved = localStorage.getItem('agentnudge_chat')
        if (saved) {
            try { setMessages(JSON.parse(saved)) } catch (e) { }
        } else {
            setMessages([{ id: '1', role: 'system', content: 'AgentNudge ChatOps terminal ready. Execute commands across your infrastructure.' }])
        }

        const loadRegistry = async () => {
            const backendUrl = window.location.hostname === 'localhost' ? 'http://127.0.0.1:8000' : `http://${window.location.hostname}:8000`;
            try {
                const [cmdRes, agtRes] = await Promise.all([
                    axios.get(`${backendUrl}/api/commands`),
                    axios.get(`${backendUrl}/api/agents`)
                ]);
                setCommands(cmdRes.data);
                setAgents(agtRes.data);
            } catch (e) { }
        };
        loadRegistry();
    }, [])

    useEffect(() => {
        if (isMounted && messages.length > 0) {
            localStorage.setItem('agentnudge_chat', JSON.stringify(messages))
        }
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages, isMounted])

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setInput(val);

        if (val.startsWith('/')) {
            const parts = val.split(' ');
            const cmdPart = parts[0];
            let suggestions: any[] = [];

            if (cmdPart === '/agent') {
                const query = parts[1] || '';
                const matchingAgents = agents.filter(a => a.hostname.toLowerCase().startsWith(query.toLowerCase()));
                suggestions = matchingAgents.map(a => ({
                    title: `Target ${a.hostname}`,
                    subtitle: `${a.type} worker`,
                    insert: `/agent ${a.hostname} `
                }));
            } else {
                commands.forEach(c => {
                    c.patterns.forEach((p: string) => {
                        const match = p.match(/\^?\/([\w]+)/);
                        if (match) {
                            const slashCmd = '/' + match[1];
                            if (slashCmd.startsWith(cmdPart)) {
                                suggestions.push({
                                    title: slashCmd,
                                    subtitle: c.tag,
                                    insert: slashCmd + ' '
                                });
                            }
                        }
                    });
                });
                if ('/agent'.startsWith(cmdPart)) {
                    suggestions.push({
                        title: '/agent',
                        subtitle: 'Target a specific agent hostname',
                        insert: '/agent '
                    });
                }
            }
            // Deduplicate
            const unique = Array.from(new Map(suggestions.map(item => [item.title, item])).values());
            setFilteredSuggestions(unique);
            setSelectedIndex(0);
            setShowAutocomplete(unique.length > 0);
        } else {
            setShowAutocomplete(false);
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (showAutocomplete && filteredSuggestions.length > 0) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex(prev => (prev + 1) % filteredSuggestions.length);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex(prev => (prev - 1 + filteredSuggestions.length) % filteredSuggestions.length);
            } else if (e.key === 'Enter') {
                e.preventDefault(); // prevent form submission
                setInput(filteredSuggestions[selectedIndex].insert);
                setShowAutocomplete(false);
            } else if (e.key === 'Escape') {
                setShowAutocomplete(false);
            }
        }
    }

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!input.trim() || isLoading) return

        let outputInput = input;
        let finalMessage = input;

        // Auto-rewrite /agent <hostname> <command> -> <command> on <hostname>
        if (input.startsWith('/agent ')) {
            const parts = input.split(' ');
            if (parts.length >= 3) {
                const targetAgent = parts[1];
                finalMessage = parts.slice(2).join(' ') + ` on ${targetAgent}`;
            }
        }

        const userMsg: Message = { id: Date.now().toString(), role: 'user', content: outputInput }
        setMessages(prev => [...prev, userMsg])
        setInput('')
        setShowAutocomplete(false)
        setIsLoading(true)

        try {
            const backendUrl = window.location.hostname === 'localhost'
                ? 'http://127.0.0.1:8000'
                : `http://${window.location.hostname}:8000`;

            const resp = await axios.post(`${backendUrl}/api/chat/`, {
                user_id: "admin",
                message: finalMessage
            })

            if (resp.data.type === 'chat') {
                setMessages(prev => [...prev, {
                    id: Date.now().toString() + '1',
                    role: 'system',
                    content: resp.data.message,
                    status: 'completed'
                }])
            } else {
                const pendingId = Date.now().toString() + '1';
                setMessages(prev => [...prev, {
                    id: pendingId,
                    role: 'system',
                    content: `Status: Processing task in background (Job ID: ${resp.data.job_id})`,
                    status: 'pending'
                }])

                const jobId = resp.data.job_id;

                // Poll for Celery Job first
                const pollInterval = setInterval(async () => {
                    if (cancelledTasks.current.has(pendingId)) {
                        clearInterval(pollInterval);
                        return;
                    }

                    try {
                        const jobRes = await axios.get(`${backendUrl}/api/chat/job/${jobId}`);
                        if (jobRes.data.ready) {
                            clearInterval(pollInterval);

                            const taskResult = jobRes.data.result;
                            if (taskResult.status === 'error') {
                                setMessages(prev => prev.map(m => m.id === pendingId ? {
                                    ...m, status: 'failed', content: `Routing Error: ${taskResult.message}`
                                } : m));
                                return;
                            }

                            const taskId = taskResult.task_id;

                            // Now poll the DB task for Agent execution
                            const taskInterval = setInterval(async () => {
                                if (cancelledTasks.current.has(pendingId)) {
                                    clearInterval(taskInterval);
                                    return;
                                }

                                try {
                                    const tRes = await axios.get(`${backendUrl}/api/tasks/${taskId}`);
                                    const task = tRes.data;

                                    if (task.status === 'completed' || task.status === 'failed' || task.status === 'timeout') {
                                        clearInterval(taskInterval);
                                        setMessages(prev => prev.map(m => m.id === pendingId ? {
                                            ...m,
                                            status: task.status === 'completed' ? 'completed' : 'failed',
                                            content: `[Agent: ${taskResult.agent}] Task ${task.status.toUpperCase()}:\n\n${task.results_output || task.error_logs || 'No output.'}`
                                        } : m));
                                    }
                                } catch (e) { console.error(e) }
                            }, 2000);
                        }
                    } catch (e) { console.error(e) }
                }, 1000);
            }
        } catch (err: any) {
            setMessages(prev => [...prev, {
                id: Date.now().toString() + '1',
                role: 'system',
                content: `Error: ${err.message}`,
                status: 'failed'
            }])
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="flex flex-col h-[calc(100vh-4rem)] max-w-5xl mx-auto glass-panel overflow-hidden animate-in fade-in zoom-in-95 duration-500">
            <div className="flex items-center gap-3 p-4 border-b border-white/10 bg-black/40">
                <TerminalSquare className="text-blue-400" />
                <h2 className="text-lg font-semibold text-white">Operations Terminal</h2>
                <div className="ml-auto flex items-center gap-2">
                    <button
                        onClick={() => {
                            if (window.confirm('Clear all chat history?')) {
                                localStorage.removeItem('agentnudge_chat');
                                setMessages([{ id: '1', role: 'system', content: 'AgentNudge ChatOps terminal ready. Execute commands across your infrastructure.' }]);
                            }
                        }}
                        className="text-xs text-white/50 hover:text-white px-3 py-1 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-colors"
                    >
                        Clear Chat
                    </button>
                    <div className="text-xs text-white/50 bg-white/5 px-3 py-1 rounded-full flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> WebSocket Connected
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {messages.map((msg) => (
                    <div key={msg.id} className={clsx("flex flex-col max-w-[80%]", msg.role === 'user' ? "ml-auto items-end" : "items-start")}>
                        <div className={clsx(
                            "px-5 py-3 rounded-2xl text-sm font-mono shadow-lg relative tracking-tight flex items-center justify-between",
                            msg.role === 'user'
                                ? "bg-blue-600 text-white rounded-br-sm"
                                : "glass bg-white/5 text-gray-200 border-l-4 border-l-emerald-500 rounded-bl-sm"
                        )}>
                            <div>
                                {msg.status === 'pending' && <Loader2 size={16} className="absolute -left-6 top-3 animate-spin text-blue-400" />}
                                {msg.content}
                            </div>
                            {msg.role === 'system' && msg.status === 'pending' && (
                                <button
                                    onClick={() => {
                                        cancelledTasks.current.add(msg.id);
                                        setMessages(prev => prev.map(m => m.id === msg.id ? {
                                            ...m, status: 'failed', content: m.content + '\n\n[Task Cancelled by User]'
                                        } : m));
                                    }}
                                    className="ml-4 text-red-400 hover:text-red-300 transition-colors flex items-center gap-1 bg-white/5 px-2 py-1 rounded"
                                    title="Stop Task"
                                >
                                    <StopCircle size={14} /> <span className="text-[10px] uppercase font-bold tracking-wider">Stop</span>
                                </button>
                            )}
                        </div>
                        {msg.role === 'user' && <span className="text-[10px] text-white/40 mt-1 mr-1">You</span>}
                        {msg.role === 'system' && <span className="text-[10px] text-white/40 mt-1 ml-1">System</span>}
                    </div>
                ))}
                <div ref={bottomRef} />
            </div>

            <div className="p-4 bg-black/40 border-t border-white/10 mt-auto relative">
                {showAutocomplete && (
                    <div className="absolute bottom-full left-4 right-4 mb-2 glass border border-white/10 rounded-xl overflow-hidden shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200">
                        {filteredSuggestions.map((s, i) => (
                            <button
                                key={i}
                                type="button"
                                onClick={() => {
                                    setInput(s.insert);
                                    setShowAutocomplete(false);
                                }}
                                onMouseEnter={() => setSelectedIndex(i)}
                                className={clsx(
                                    "w-full text-left px-4 py-3 border-b border-white/5 last:border-0 flex items-center gap-3 transition-colors",
                                    i === selectedIndex ? "bg-white/10" : "hover:bg-white/5"
                                )}
                            >
                                <CmdIcon size={16} className="text-blue-400" />
                                <div>
                                    <div className="text-white font-mono text-sm">{s.title}</div>
                                    <div className="text-white/40 text-xs">{s.subtitle}</div>
                                </div>
                            </button>
                        ))}
                    </div>
                )}
                <form onSubmit={handleSend} className="relative flex items-center">
                    <input
                        type="text"
                        value={input}
                        onChange={handleInputChange}
                        onKeyDown={handleKeyDown}
                        disabled={isLoading}
                        placeholder="Type a command e.g. 'check ssh' or 'download ioc and email arun'"
                        className="w-full glass bg-white/5 border border-white/10 rounded-xl px-4 py-4 pr-24 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-mono placeholder:text-white/30"
                    />
                    {isAnyPending && (
                        <button
                            type="button"
                            onClick={() => {
                                messages.filter(m => m.status === 'pending').forEach(m => {
                                    cancelledTasks.current.add(m.id);
                                });
                                setMessages(prev => prev.map(m => m.status === 'pending' ? {
                                    ...m, status: 'failed', content: m.content + '\n\n[Task Cancelled by User]'
                                } : m));
                            }}
                            className="absolute right-12 p-2 rounded-lg bg-red-500/80 text-white hover:bg-red-600 transition-colors flex items-center gap-1"
                            title="Stop all running tasks"
                        >
                            <StopCircle size={18} />
                        </button>
                    )}
                    <button
                        type="submit"
                        disabled={!input.trim() || isLoading}
                        className="absolute right-2 p-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50 disabled:hover:bg-blue-500 transition-colors"
                    >
                        <Send size={18} />
                    </button>
                </form>
            </div>
        </div>
    )
}
