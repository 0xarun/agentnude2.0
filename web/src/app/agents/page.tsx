"use client"

import { useEffect, useState } from 'react'
import { Server, Terminal, Globe, Mail, MessageSquare, Activity, RefreshCw, Copy, Check, ChevronDown, CheckCircle2 } from 'lucide-react'
import axios from 'axios'
import { formatDistanceToNow } from 'date-fns'

export default function AgentsPage() {
    const [agents, setAgents] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [copiedScript, setCopiedScript] = useState<string | null>(null)
    const [activeTab, setActiveTab] = useState<'linux' | 'browser' | 'mail' | 'teams'>('linux')
    const [showInstall, setShowInstall] = useState(false)

    const fetchAgents = async () => {
        setLoading(true)
        try {
            const res = await axios.get('http://127.0.0.1:8000/api/agents')
            setAgents(res.data)
        } catch (e) {
            console.error(e)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchAgents()
    }, [])

    const getAgentIcon = (type: string) => {
        switch (type) {
            case 'linux': return <Terminal size={20} className="text-gray-400" />
            case 'browser': return <Globe size={20} className="text-blue-400" />
            case 'mail': return <Mail size={20} className="text-purple-400" />
            case 'teams': return <MessageSquare size={20} className="text-indigo-400" />
            default: return <Server size={20} />
        }
    }

    const copyToClipboard = (text: string, id: string) => {
        navigator.clipboard.writeText(text)
        setCopiedScript(id)
        setTimeout(() => setCopiedScript(null), 2000)
    }

    const installScripts = {
        linux: {
            title: "Linux Daemon Registration",
            desc: "Run this command on your target server. Ensure to replace <YOUR_BACKEND_IP> with the IP address of the machine running the FastAPI backend.",
            code: "curl -sSL http://<YOUR_BACKEND_IP>:8000/api/agents/install.sh | bash",
            verify: "Watch this page. The agent will appear in the table below within 5 seconds."
        },
        browser: {
            title: "Chrome Extension Developer Build",
            desc: "Install the agentnudge extension directly into your browser to orchestrate scraping and alert monitoring.",
            code: "1. Open chrome://extensions/\n2. Enable 'Developer mode'\n3. Click 'Load unpacked'\n4. Select the agentnudge/agents/browser_agent/ directory",
            verify: "The browser agent registers automatically. It will show up with a 'chrome-' hostname prefix."
        },
        mail: {
            title: "SMTP Mail Integration",
            desc: "Run this python agent with your SMTP credentials exposed in the environment to enable email push tasks.",
            code: "export SMTP_HOST=localhost\nexport SMTP_PORT=1025\ncd agents/mail_agent\npython agent.py",
            verify: "The Mail Agent node will pulse green when it connects."
        },
        teams: {
            title: "Microsoft Teams Webhook",
            desc: "Run this python agent to relay messages via Incoming Webhooks to a specific Teams channel.",
            code: "export TEAMS_WEBHOOK_URL='https://your.teams.url/webhook...'\ncd agents/teams_agent\npython agent.py",
            verify: "Once connected, you can immediately send tasks like 'send to teams' in the Chat Ops console."
        }
    }

    return (
        <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-2">Deployed Agents</h1>
                    <p className="text-white/60">Manage all distributed agents communicating with the platform.</p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={() => setShowInstall(!showInstall)}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-white transition-all shadow-lg"
                    >
                        {showInstall ? <ChevronDown size={16} /> : <Terminal size={16} />} Deploy New Agent
                    </button>
                    <button
                        onClick={fetchAgents}
                        className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-white transition-all"
                    >
                        <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
                    </button>
                </div>
            </div>

            {showInstall && (
                <div className="glass-panel p-6 border-t-4 border-t-blue-500 animate-in slide-in-from-top-4 mb-8">
                    <div className="flex border-b border-white/10 mb-6">
                        {(['linux', 'browser', 'mail', 'teams'] as const).map(tab => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-6 py-3 font-medium text-sm transition-colors border-b-2 flex gap-2 items-center ${activeTab === tab ? 'border-blue-500 text-blue-400' : 'border-transparent text-white/50 hover:text-white/80'
                                    }`}
                            >
                                {getAgentIcon(tab)}
                                <span className="capitalize">{tab} Node</span>
                            </button>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div>
                            <h3 className="text-xl font-bold text-white mb-2">{installScripts[activeTab].title}</h3>
                            <p className="text-white/60 text-sm leading-relaxed mb-6">{installScripts[activeTab].desc}</p>

                            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                                <p className="text-emerald-400 font-medium text-sm mb-1 flex items-center gap-2">
                                    <CheckCircle2 size={16} /> Verification Step
                                </p>
                                <p className="text-emerald-300/70 text-sm">{installScripts[activeTab].verify}</p>
                            </div>
                        </div>

                        <div className="relative group">
                            <div className="absolute inset-0 bg-blue-500/5 rounded-xl blur-xl group-hover:bg-blue-500/10 transition-colors" />
                            <div className="relative bg-[#0d1117] border border-white/10 rounded-xl overflow-hidden">
                                <div className="flex items-center justify-between px-4 py-2 bg-white/5 border-b border-white/10">
                                    <span className="text-xs font-mono text-white/50 uppercase tracking-wider">Installation Script</span>
                                    <button
                                        onClick={() => copyToClipboard(installScripts[activeTab].code, activeTab)}
                                        className="p-1.5 hover:bg-white/10 rounded-md transition-colors text-white/60 hover:text-white"
                                    >
                                        {copiedScript === activeTab ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                                    </button>
                                </div>
                                <pre className="p-4 text-sm font-mono text-green-400 overflow-x-auto whitespace-pre-wrap">
                                    {installScripts[activeTab].code}
                                </pre>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className="glass-panel overflow-hidden border border-white/10 shadow-2xl">
                <table className="w-full text-left text-sm text-gray-300">
                    <thead className="text-xs uppercase bg-black/40 text-gray-400 border-b border-white/10">
                        <tr>
                            <th className="px-6 py-4">Agent ID / Type</th>
                            <th className="px-6 py-4">Hostname</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4">Last Heartbeat</th>
                            <th className="px-6 py-4">Capabilities</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {agents.map((agent: any) => {
                            const lastSeen = new Date(agent.last_seen + 'Z')
                            const isOffline = (new Date().getTime() - lastSeen.getTime()) > 60000 // 1 minute offline threshold

                            return (
                                <tr key={agent.id} className="hover:bg-white/5 transition-colors group">
                                    <td className="px-6 py-4 font-medium flex items-center gap-3">
                                        <div className="p-2 bg-white/5 rounded-lg group-hover:bg-white/10 transition-colors">
                                            {getAgentIcon(agent.type)}
                                        </div>
                                        <div>
                                            <span className="text-white capitalize block">{agent.type} Agent</span>
                                            <span className="text-xs text-white/40">ID: {agent.id}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 font-mono text-white/80">{agent.hostname}</td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2">
                                            <div className={`w-2 h-2 rounded-full ${isOffline ? 'bg-red-500' : 'bg-emerald-500 animate-pulse'}`} />
                                            <span className={isOffline ? 'text-red-400' : 'text-emerald-400'}>
                                                {isOffline ? 'Offline' : 'Online'}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-white/50">
                                        {formatDistanceToNow(lastSeen, { addSuffix: true })}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex flex-wrap gap-2">
                                            {agent.capabilities.slice(0, 3).map((cap: string) => (
                                                <span key={cap} className="px-2 py-1 bg-white/5 border border-white/10 rounded-md text-xs text-blue-300 bg-opacity-30">
                                                    {cap}
                                                </span>
                                            ))}
                                            {agent.capabilities.length > 3 && (
                                                <span className="px-2 py-1 bg-white/5 border border-white/10 rounded-md text-xs text-white/40">
                                                    +{agent.capabilities.length - 3}
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            )
                        })}

                        {agents.length === 0 && !loading && (
                            <tr>
                                <td colSpan={5} className="px-6 py-8 text-center text-white/40">
                                    <Activity className="mx-auto mb-3 opacity-50" size={32} />
                                    No agents currently registered with the platform. Click "Deploy New Agent" to begin.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
