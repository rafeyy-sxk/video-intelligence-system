'use client'

import { useState, useEffect } from 'react'
import { supabase, getCurrentUser, AuthUser } from '@/lib/supabase'

export default function UserMenu() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [showMenu, setShowMenu] = useState(false)

  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await getCurrentUser()
      setUser(currentUser)
    }

    loadUser()

    if (supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
        loadUser()
      })

      return () => {
        subscription.unsubscribe()
      }
    }
  }, [])

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut()
    }
  }

  if (!user) return null

  return (
    <div className="relative">
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-card-bg hover:bg-background border border-border transition-all duration-200 shadow-md hover:shadow-lg"
      >
        <div className="flex items-center gap-2">
          <div className={`h-2 w-2 rounded-full ${user.tier === 'pro' ? 'bg-primary' : 'bg-text-muted'}`}></div>
          <span className="text-sm text-text-light">{user.email || 'User'}</span>
        </div>
        <svg className="w-4 h-4 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {showMenu && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setShowMenu(false)}
          ></div>
          <div className="absolute right-0 mt-2 w-48 bg-card-bg border border-border rounded-lg shadow-lg z-20">
            <div className="p-3 border-b border-border">
              <p className="text-xs text-text-muted mb-1">Account</p>
              <p className="text-sm text-text-light font-medium">{user.email}</p>
              <div className="flex items-center gap-2 mt-2">
                <span className={`text-xs px-2 py-0.5 rounded border ${
                  user.tier === 'pro' 
                    ? 'bg-primary/20 border-primary/50 text-primary' 
                    : 'bg-card-bg border-border text-text-muted'
                }`}>
                  {user.tier.toUpperCase()}
                </span>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full text-left px-3 py-2 text-sm text-text-light hover:bg-background transition-colors duration-200"
            >
              Sign Out
            </button>
          </div>
        </>
      )}
    </div>
  )
}

