"use client"

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, MessageSquareQuote, Server, BookOpen, Activity } from 'lucide-react'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

const navItems = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Chat Ops', href: '/chat', icon: MessageSquareQuote },
    { name: 'Agents', href: '/agents', icon: Server },
    { name: 'Command Library', href: '/commands', icon: BookOpen },
    { name: 'System Status', href: '/status', icon: Activity },
]

export default function Sidebar() {
    const pathname = usePathname()

    return (
        <div className="w-64 h-screen border-r border-white/10 glass flex flex-col fixed left-0 top-0">
            <div className="p-6">
                <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
                    AgentNudge
                </h1>
                <p className="text-xs text-white/50 mt-1 uppercase tracking-wider font-semibold">Operations Platform</p>
            </div>

            <nav className="flex-1 px-4 space-y-2 mt-4">
                {navItems.map((item) => {
                    const isActive = pathname === item.href
                    const Icon = item.icon

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={twMerge(
                                clsx(
                                    "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group text-sm font-medium",
                                    isActive
                                        ? "bg-white/10 text-white shadow-inner border border-white/5"
                                        : "text-white/60 hover:text-white hover:bg-white/5"
                                )
                            )}
                        >
                            <Icon size={18} className={clsx("transition-transform duration-200", isActive ? "text-blue-400" : "group-hover:scale-110")} />
                            {item.name}
                        </Link>
                    )
                })}
            </nav>

            <div className="p-6 border-t border-white/10">
                <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-sm font-medium text-white/80">System Online</span>
                </div>
            </div>
        </div>
    )
}
