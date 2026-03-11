"use client"

import { useEffect, useState } from 'react'
import { TerminalSquare, Plus, Save, X } from 'lucide-react'
import axios from 'axios'

export default function CommandsPage() {
    const [commands, setCommands] = useState<any[]>([])
    const [showForm, setShowForm] = useState(false)
    const [formData, setFormData] = useState({
        tag: '',
        patterns: '',
        capability: '',
        agent_type: 'linux',
        command_template: ''
    })

    const getBackendUrl = () => {
        if (typeof window !== 'undefined') {
            return window.location.hostname === 'localhost'
                ? 'http://127.0.0.1:8000'
                : `http://${window.location.hostname}:8000`
        }
        return 'http://127.0.0.1:8000'
    }

    const fetchCommands = () => {
        axios.get(`${getBackendUrl()}/api/commands`)
            .then(res => setCommands(res.data))
            .catch(err => console.error(err))
    }

    useEffect(() => {
        fetchCommands()
    }, [])

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            const patternsArray = formData.patterns.split(',').map(p => p.trim()).filter(p => p)
            await axios.post(`${getBackendUrl()}/api/commands`, {
                ...formData,
                patterns: patternsArray
            })
            setShowForm(false)
            setFormData({ tag: '', patterns: '', capability: '', agent_type: 'linux', command_template: '' })
            fetchCommands()
        } catch (err: any) {
            console.error("Failed to add command", err)
            alert(err.response?.data?.detail || "Failed to add command")
        }
    }

    return (
        <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-2">Command Registry</h1>
                    <p className="text-white/60">Configure how natural language maps to executable agent capabilities.</p>
                </div>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg text-white font-medium shadow-lg shadow-blue-500/20 transition-all"
                >
                    {showForm ? <X size={18} /> : <Plus size={18} />} {showForm ? 'Cancel' : 'Add Command'}
                </button>
            </div>

            {showForm && (
                <form onSubmit={handleAdd} className="glass-panel p-6 border-t-4 border-t-blue-500 animate-in slide-in-from-top-4 mb-8">
                    <h3 className="text-xl font-bold text-white mb-6">Create New Mapping</h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                        <div>
                            <label className="block text-sm font-medium text-white/70 mb-2">Tag (Friendly Name)</label>
                            <input required type="text" value={formData.tag} onChange={e => setFormData({ ...formData, tag: e.target.value })} className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500" placeholder="e.g. Check SSH Status" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-white/70 mb-2">Regex Patterns (comma separated)</label>
                            <input required type="text" value={formData.patterns} onChange={e => setFormData({ ...formData, patterns: e.target.value })} className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-white font-mono focus:outline-none focus:border-blue-500" placeholder="e.g. check ssh, check service (?P<service>\w+)" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-white/70 mb-2">Target Capability</label>
                            <input required type="text" value={formData.capability} onChange={e => setFormData({ ...formData, capability: e.target.value })} className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-white font-mono focus:outline-none focus:border-blue-500" placeholder="e.g. check_service" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-white/70 mb-2">Agent Type</label>
                            <select required value={formData.agent_type} onChange={e => setFormData({ ...formData, agent_type: e.target.value })} className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500">
                                <option value="linux">Linux Worker</option>
                                <option value="browser">Browser Extension</option>
                                <option value="mail">SMTP Mailer</option>
                                <option value="teams">Teams Webhook</option>
                            </select>
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-white/70 mb-2">Template String (Optional override)</label>
                            <input type="text" value={formData.command_template} onChange={e => setFormData({ ...formData, command_template: e.target.value })} className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-white font-mono focus:outline-none focus:border-blue-500" placeholder="e.g. systemctl status {service}" />
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button type="submit" className="flex items-center gap-2 px-6 py-2 bg-emerald-500 hover:bg-emerald-600 rounded-lg text-white font-medium transition-colors">
                            <Save size={18} /> Save Mapping
                        </button>
                    </div>
                </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {commands.map((cmd) => (
                    <div key={cmd.id} className="glass-card flex flex-col group hover:-translate-y-1 transition-transform duration-300">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
                                <TerminalSquare size={20} />
                            </div>
                            <h3 className="text-lg font-bold text-white tracking-wide">{cmd.tag}</h3>
                        </div>

                        <div className="space-y-4 flex-1">
                            <div>
                                <p className="text-xs text-white/40 uppercase tracking-wider mb-2 font-semibold">Matched Patterns</p>
                                <div className="flex flex-wrap gap-2">
                                    {cmd.patterns.map((p: string, i: number) => (
                                        <span key={i} className="px-2 py-1 bg-white/5 border border-white/10 rounded font-mono text-xs text-emerald-300">
                                            /{p}/
                                        </span>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <p className="text-xs text-white/40 uppercase tracking-wider mb-2 font-semibold">Execution Target</p>
                                <div className="bg-black/40 rounded-lg p-3 border border-white/5 space-y-2">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-white/50">Agent Type</span>
                                        <span className="text-blue-300 font-medium capitalize">{cmd.agent_type}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-white/50">Capability</span>
                                        <span className="text-purple-300 font-mono text-xs mt-1">{cmd.capability}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}

                {commands.length === 0 && (
                    <div className="md:col-span-2 xl:col-span-3 text-center py-12 text-white/50 glass-panel border border-white/5 border-dashed">
                        <TerminalSquare size={48} className="mx-auto mb-4 opacity-20" />
                        No commands registered yet. Click "Add Command" to get started.
                    </div>
                )}
            </div>
        </div>
    )
}
