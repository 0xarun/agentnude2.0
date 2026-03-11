import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Sidebar from '@/components/Sidebar'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'AgentNudge | Operations Platform',
  description: 'A centralized operations platform that controls distributed agents through a chat interface.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} flex h-screen overflow-hidden`}>
        <Sidebar />
        <main className="flex-1 ml-64 p-8 overflow-y-auto bg-gradient-to-br from-background to-black relative">
          {children}
        </main>
      </body>
    </html>
  )
}
