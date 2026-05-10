'use client'

import { useEffect, useState } from 'react'
import { TimelineEvent, timelineManager, Severity } from '@/lib/activityTimeline'
import { supabase, SupabaseEvent } from '@/lib/supabase'

export default function ActivityTimeline() {
  const [events, setEvents] = useState<TimelineEvent[]>([])
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    const loadUserId = async () => {
      if (!supabase) return
      
      try {
        const { data: { user } } = await supabase.auth.getUser()
        setUserId(user?.id || null)
      } catch {
        setUserId(null)
      }
    }
    
    loadUserId()

    if (supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
        loadUserId()
      })

      return () => {
        subscription.unsubscribe()
      }
    }
  }, [])

  useEffect(() => {
    const loadEvents = async () => {
      if (!supabase) {
        setEvents(timelineManager.getEvents())
        return
      }

      try {
        let query = supabase
          .from('events')
          .select('*')
          .order('timestamp', { ascending: false })
          .limit(50)
        
        if (userId) {
          query = query.eq('user_id', userId)
        }
        
        const { data, error } = await query
        
        if (error) throw error
        
        if (data) {
          const mappedEvents: TimelineEvent[] = data.map((e: SupabaseEvent) => ({
            id: e.id,
            timestamp: new Date(e.timestamp),
            description: e.description,
            severity: e.severity_level as Severity,
            type: e.type as TimelineEvent['type']
          }))
          setEvents(mappedEvents)
          mappedEvents.forEach(event => timelineManager.addEvent({
            description: event.description,
            severity: event.severity,
            type: event.type
          }))
        }
      } catch (error) {
        console.error('Failed to load events:', error)
        // Fallback to in-memory timeline - no user error needed, app still works
        setEvents(timelineManager.getEvents())
      }
    }

    loadEvents()
    
    const unsubscribe = timelineManager.subscribe((newEvents) => {
      setEvents(newEvents)
    })

    let channel: any = null
    if (supabase && userId) {
      channel = supabase
        .channel('events_channel')
        .on('postgres_changes', 
          { 
            event: 'INSERT', 
            schema: 'public', 
            table: 'events',
            filter: `user_id=eq.${userId}`
          }, 
          (payload) => {
            const newEvent = payload.new as SupabaseEvent
            const timelineEvent: TimelineEvent = {
              id: newEvent.id,
              timestamp: new Date(newEvent.timestamp),
              description: newEvent.description,
              severity: newEvent.severity_level as Severity,
              type: newEvent.type as TimelineEvent['type']
            }
            setEvents(prev => [timelineEvent, ...prev].slice(0, 50))
          }
        )
        .on('postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'events',
            filter: `user_id=eq.${userId}`
          },
          (payload) => {
            const updatedEvent = payload.new as SupabaseEvent
            setEvents(prev => prev.map(e => 
              e.id === updatedEvent.id 
                ? {
                    id: updatedEvent.id,
                    timestamp: new Date(updatedEvent.timestamp),
                    description: updatedEvent.description,
                    severity: updatedEvent.severity_level as Severity,
                    type: updatedEvent.type as TimelineEvent['type']
                  }
                : e
            ))
          }
        )
        .subscribe()
    }

    return () => {
      unsubscribe()
      if (channel && supabase) {
        supabase.removeChannel(channel)
      }
    }
  }, [userId])

  const getSeverityConfig = (severity: Severity) => {
    switch (severity) {
      case 'high':
        return {
          color: 'text-red-400',
          bgColor: 'bg-gradient-to-br from-red-950/30 to-red-900/20',
          borderColor: 'border-red-500/50',
          dotColor: 'bg-red-500 shadow-glow-red',
          label: 'High',
          glow: 'shadow-red-500/30'
        }
      case 'medium':
        return {
          color: 'text-amber-400',
          bgColor: 'bg-gradient-to-br from-amber-950/30 to-amber-900/20',
          borderColor: 'border-amber-500/50',
          dotColor: 'bg-amber-500 shadow-amber-500/30',
          label: 'Medium',
          glow: 'shadow-amber-500/30'
        }
      case 'low':
        return {
          color: 'text-cyan-300',
          bgColor: 'bg-gradient-to-br from-cyan-500/20 to-cyan-500/10',
          borderColor: 'border-cyan-500/50',
          dotColor: 'bg-cyan-400 shadow-[0_0_15px_rgba(0,217,255,0.4)]',
          label: 'Low',
          glow: 'shadow-cyan-500/30'
        }
      default:
        return {
          color: 'text-slate-400',
          bgColor: 'bg-slate-800/20',
          borderColor: 'border-slate-700/50',
          dotColor: 'bg-slate-500',
          label: null,
          glow: ''
        }
    }
  }

  const formatTimestamp = (date: Date) => {
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const seconds = Math.floor(diff / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)

    if (seconds < 60) {
      return 'Just now'
    } else if (minutes < 60) {
      return `${minutes}m ago`
    } else if (hours < 24) {
      return `${hours}h ago`
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    }
  }

  const getEventIcon = (type: TimelineEvent['type']) => {
    switch (type) {
      case 'monitoring_started':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        )
      case 'monitoring_paused':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        )
      case 'monitoring_resumed':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        )
      case 'alert_triggered':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        )
      case 'alert_resolved':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        )
      case 'image_analyzed':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        )
    }
  }

  if (events.length === 0) {
    return (
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Activity Timeline
        </h2>
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mx-auto mb-4 hover-lift">
            <svg className="w-8 h-8 text-cyan-400/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-text-muted text-sm">No activity recorded yet</p>
        </div>
      </div>
    )
  }

  return (
    <div className="card p-6">
      <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
        <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        Activity Timeline
      </h2>
      <div className="space-y-3 max-h-[600px] overflow-y-auto smooth-scroll scrollbar-thin scrollbar-thumb-primary/40 scrollbar-track-transparent">
        {events.map((event, index) => {
          const severityConfig = getSeverityConfig(event.severity)
          const isLast = index === events.length - 1

          return (
            <div
              key={event.id}
              className={`flex gap-4 pb-3 transition-all duration-300 ease-out hover:bg-gradient-to-r hover:from-cyan-500/5 hover:to-transparent rounded-xl p-3 -m-2 hover-lift animate-fade-in-up ${!isLast ? 'border-b border-cyan-500/10' : ''}`}
            >
              <div className="flex flex-col items-center pt-1">
                <div className={`w-10 h-10 rounded-full ${severityConfig.bgColor} ${severityConfig.borderColor} border-2 flex items-center justify-center ${severityConfig.color} shadow-lg transition-all duration-300 hover:scale-110 hover:shadow-xl ${severityConfig.glow}`}>
                  {getEventIcon(event.type)}
                </div>
                {!isLast && (
                  <div className="w-0.5 h-full bg-gradient-to-b from-cyan-500/40 via-cyan-500/20 to-transparent mt-2"></div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-4 mb-2">
                  <p className="text-sm text-white font-medium leading-relaxed">{event.description}</p>
                  <div className="flex items-center gap-2">
                    {event.severity && (
                      <span className={`text-xs px-3 py-1 rounded-full ${severityConfig.bgColor} ${severityConfig.borderColor} border ${severityConfig.color} font-semibold whitespace-nowrap shadow-md backdrop-blur-sm transition-all duration-200 hover:scale-105`}>
                        {severityConfig.label}
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-xs text-text-muted/80 font-mono bg-slate-800/40 px-2.5 py-1 rounded-lg inline-block border border-slate-700/30">{formatTimestamp(event.timestamp)}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

