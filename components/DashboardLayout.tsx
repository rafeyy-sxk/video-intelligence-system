'use client'

import { ReactNode, useState } from 'react'
import UserMenu from './UserMenu'

interface DashboardLayoutProps {
  children: ReactNode
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Mobile Sidebar Toggle */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-slate-900/90 border border-slate-800 rounded-lg text-white hover:bg-slate-800 transition-colors"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* Sidebar */}
      <aside className={`
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        fixed lg:static inset-y-0 left-0 z-40
        w-64 bg-gradient-to-b from-slate-900/50 to-slate-800/40 backdrop-blur-md
        border-r border-cyan-500/20 flex flex-col
        transition-transform duration-300 ease-in-out
      `}>
        <div className="p-6 border-b border-cyan-500/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/10 flex items-center justify-center border border-cyan-500/20">
              <svg className="w-6 h-6 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Video Intelligence</h1>
              <p className="text-xs text-text-muted">Security Dashboard</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-4 overflow-y-auto">
          <ul className="space-y-2">
            <li>
              <a href="#" className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 rounded-lg hover:bg-cyan-500/15 hover-glow transition-all duration-200">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Live Monitoring
              </a>
            </li>
          </ul>
        </nav>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-30"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Status Bar */}
        <header className="h-16 bg-gradient-to-r from-slate-900/50 via-slate-800/40 to-slate-900/50 backdrop-blur-md border-b border-cyan-500/20 flex items-center justify-between px-4 lg:px-6 gradient-header">
          <div className="flex items-center gap-4">
            <div className="h-2.5 w-2.5 rounded-full bg-cyan-400 animate-pulse-slow shadow-[0_0_10px_rgba(0,217,255,0.5)]"></div>
            <span className="text-sm text-text-light font-medium">System Status: <span className="text-cyan-400 font-semibold">Active</span></span>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-sm text-text-muted font-mono bg-slate-800/30 px-3 py-1.5 rounded-lg border border-slate-700/30">
              {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
            </div>
            <UserMenu />
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto bg-background p-4 lg:p-6">
          {children}
        </main>

        {/* Footer */}
        <footer className="h-14 border-t border-cyan-500/10 bg-gradient-to-r from-slate-900/40 via-slate-800/30 to-slate-900/40 backdrop-blur-md flex items-center justify-center px-4 lg:px-6">
          <p className="text-xs text-text-muted/60 font-light tracking-wider">
            Developed by{' '}
            <span className="text-cyan-400/70 font-normal">
              rafeyy.sxk
            </span>
          </p>
        </footer>
      </div>
    </div>
  )
}
