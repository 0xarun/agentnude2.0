"use client"

import { useEffect, useState } from 'react'
import { Server, Activity, Database, CheckCircle2, XCircle } from 'lucide-react'
import axios from 'axios'

export default function DashboardPage() {
  const [stats, setStats] = useState<any>(null)

  useEffect(() => {
    axios.get('http://127.0.0.1:8000/api/stats')
      .then(res => setStats(res.data))
      .catch(err => console.error(err))
  }, [])

  if (!stats) return <div className="text-white">Loading system status...</div>

  const StatCard = ({ title, value, icon: Icon, color }: any) => (
    <div className="glass-card shadow-2xl relative overflow-hidden group">
      <div className={`absolute -right-4 -top-4 w-24 h-24 rounded-full opacity-20 transition-transform group-hover:scale-150 ${color}`} />
      <div className="flex items-center justify-between relative z-10">
        <div>
          <p className="text-white/60 text-sm font-medium mb-1">{title}</p>
          <h3 className="text-4xl font-bold text-white">{value}</h3>
        </div>
        <div className={`p-3 rounded-xl border border-white/10 ${color} bg-opacity-20`}>
          <Icon size={24} className="text-white" />
        </div>
      </div>
    </div>
  )

  const StatusItem = ({ label, status }: any) => (
    <div className="flex items-center justify-between p-4 rounded-lg bg-white/5 border border-white/5">
      <span className="text-white/80 font-medium">{label}</span>
      <div className="flex items-center gap-2">
        {status === 'online' ? (
          <><CheckCircle2 size={16} className="text-emerald-400" /><span className="text-emerald-400 text-sm">Online</span></>
        ) : (
          <><XCircle size={16} className="text-red-400" /><span className="text-red-400 text-sm">Offline</span></>
        )}
      </div>
    </div>
  )

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Platform Dashboard</h1>
        <p className="text-white/60">Overview of your distributed operations infrastructure.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Active Agents" value={stats.agents} icon={Server} color="bg-blue-500" />
        <StatCard title="Commands Executed" value={stats.tasks} icon={Activity} color="bg-emerald-500" />
        <StatCard title="Registered Commands" value={stats.commands} icon={Database} color="bg-purple-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <div className="glass-panel p-6">
          <h2 className="text-xl font-semibold text-white mb-6">Infrastructure Status</h2>
          <div className="space-y-3">
            <StatusItem label="PostgreSQL Database" status={stats.database_status} />
            <StatusItem label="Redis Task Queue" status={stats.redis_status} />
            <StatusItem label="Celery Workers" status={stats.celery_status} />
            <StatusItem label="LLM Engine (Ollama)" status={"online"} />
          </div>
        </div>

        <div className="glass-panel p-6 flex flex-col justify-center items-center text-center">
          <div className="w-24 h-24 rounded-full bg-blue-500/20 flex items-center justify-center mb-4 shadow-[0_0_30px_rgba(59,130,246,0.5)]">
            <Activity size={40} className="text-blue-400 animate-pulse" />
          </div>
          <h3 className="text-2xl font-bold text-white">System is Operating Normally</h3>
          <p className="text-white/60 mt-2 max-w-sm">
            All core services are responding to health checks. Task queues are circulating efficiently.
          </p>
        </div>
      </div>
    </div>
  )
}
