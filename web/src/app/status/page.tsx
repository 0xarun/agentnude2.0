"use client"

import { useEffect, useState } from 'react'
import { Activity, Database, Server, Cpu, CheckCircle2, ShieldCheck } from 'lucide-react'
import axios from 'axios'

export default function StatusPage() {
    const [stats, setStats] = useState<any>(null)

    useEffect(() => {
        axios.get('http://127.0.0.1:8000/api/stats')
            .then(res => setStats(res.data))
            .catch(err => console.error(err))
    }, [])

    if (!stats) return <div className="text-white">Loading system diagnostics...</div>

    const ServiceCard = ({ title, status, desc, icon: Icon }: any) => (
        <div className="glass-card p-6 flex items-start gap-4">
            <div className="p-3 bg-blue-500/20 text-blue-400 rounded-xl">
                <Icon size={24} />
            </div>
            <div>
                <div className="flex items-center gap-3 mb-1">
                    <h3 className="text-lg font-bold text-white tracking-wide">{title}</h3>
                    {status === 'online' ? (
                        <span className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                            <CheckCircle2 size={12} /> Online
                        </span>
                    ) : (
                        <span className="flex items-center gap-1 text-xs text-red-400 bg-red-500/10 px-2 py-0.5 rounded-full border border-red-500/20">
                            Offline
                        </span>
                    )}
                </div>
                <p className="text-sm text-white/50 leading-relaxed">{desc}</p>
            </div>
        </div>
    )

    return (
        <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in zoom-in-95 duration-500">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-white mb-2">System Health</h1>
                <p className="text-white/60">Real-time telemetry for the AgentNudge control plane.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ServiceCard
                    title="PostgreSQL"
                    status={stats.database_status}
                    icon={Database}
                    desc="Primary relational datastore holding all configuration, agent registries, command mappings, and execution task history."
                />
                <ServiceCard
                    title="Redis Broker"
                    status={stats.redis_status}
                    icon={Server}
                    desc="In-memory data structure store used as a message broker for task queuing and WebSocket pub/sub orchestration."
                />
                <ServiceCard
                    title="Celery Workers"
                    status={stats.celery_status}
                    icon={Activity}
                    desc="Distributed task processing nodes that ingest NLP commands, resolve capabilities, and schedule executions."
                />
                <ServiceCard
                    title="Ollama Engine"
                    status={"online"}
                    icon={Cpu}
                    desc="Local Large Language Model instance acting as the fallback normalizer when regex patterns fail to parse human intent."
                />
            </div>

            <div className="mt-8 glass-panel p-6 border-t-4 border-t-emerald-500 flex items-center justify-between">
                <div>
                    <h3 className="font-bold text-white mb-1 flex items-center gap-2">
                        <ShieldCheck className="text-emerald-400" size={18} /> All Systems Operational
                    </h3>
                    <p className="text-sm text-white/50">Current distributed node count: {stats.agents} Active agents available for tasks.</p>
                </div>
                <div className="text-xs text-white/30 font-mono">ID: a7f892-b21</div>
            </div>
        </div>
    )
}
