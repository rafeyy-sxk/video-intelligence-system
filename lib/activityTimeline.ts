export type Severity = 'low' | 'medium' | 'high' | null

export interface TimelineEvent {
  id: string
  timestamp: Date
  description: string
  severity: Severity
  type: 'monitoring_started' | 'monitoring_paused' | 'monitoring_resumed' | 'alert_triggered' | 'alert_resolved' | 'image_analyzed'
}

const MAX_EVENTS = 50

class ActivityTimelineManager {
  private events: TimelineEvent[] = []
  private listeners: Set<(events: TimelineEvent[]) => void> = new Set()

  addEvent(event: Omit<TimelineEvent, 'id' | 'timestamp'> | TimelineEvent) {
    let newEvent: TimelineEvent
    
    if ('id' in event && 'timestamp' in event) {
      newEvent = event as TimelineEvent
      const existingIndex = this.events.findIndex(e => e.id === newEvent.id)
      if (existingIndex >= 0) {
        this.events[existingIndex] = newEvent
        this.notifyListeners()
        return
      }
    } else {
      newEvent = {
        ...event,
        id: `${Date.now()}-${Math.random()}`,
        timestamp: new Date()
      }
    }

    this.events.unshift(newEvent)
    
    if (this.events.length > MAX_EVENTS) {
      this.events = this.events.slice(0, MAX_EVENTS)
    }

    this.notifyListeners()
  }

  getEvents(): TimelineEvent[] {
    return [...this.events]
  }

  subscribe(listener: (events: TimelineEvent[]) => void) {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private notifyListeners() {
    const events = this.getEvents()
    this.listeners.forEach(listener => listener(events))
  }
}

export const timelineManager = new ActivityTimelineManager()

export async function syncEventToSupabase(
  event: Omit<TimelineEvent, 'id' | 'timestamp'>,
  eventId?: string,
  confidence?: number,
  mediaRef?: string
) {
  if (typeof window === 'undefined') return
  
  try {
    const { saveEventToSupabase } = await import('./supabaseEvents')
    const result = await saveEventToSupabase(
      event.type,
      event.description,
      event.severity,
      null,
      eventId,
      confidence,
      mediaRef
    )
    return result?.id || null
  } catch (error) {
    console.error('Failed to sync event to Supabase:', error)
    return null
  }
}

