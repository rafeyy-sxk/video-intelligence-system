import { supabase, getCurrentUser } from './supabase'

export async function saveEventToSupabase(
  type: string,
  description: string,
  severity: 'low' | 'medium' | 'high' | null = null,
  userId: string | null = null,
  eventId?: string,
  confidence?: number,
  mediaRef?: string
) {
  if (!supabase) {
    console.error('ERROR: Supabase client not initialized - cannot save event')
    return null
  }

  try {
    let finalUserId = userId
    if (!finalUserId) {
      const user = await getCurrentUser()
      finalUserId = user?.id || null
    }

    const eventData: any = {
      user_id: finalUserId,
      type,
      description,
      severity_level: severity
    }

    if (confidence !== undefined) {
      eventData.confidence = confidence
    }

    if (mediaRef) {
      eventData.media_ref = mediaRef
    }

    // If eventId is provided and event exists, update it instead of creating a new one
    if (eventId) {
      const { data: existingEvent, error: fetchError } = await supabase
        .from('events')
        .select('id')
        .eq('id', eventId)
        .single()

      if (!fetchError && existingEvent) {
        // Update existing event
        const { data, error } = await supabase
          .from('events')
          .update(eventData)
          .eq('id', eventId)
          .select()
          .single()

        if (error) {
          console.error('ERROR: Failed to update event in Supabase:', error)
          return null
        }

        return data
      }
    }

    // Insert new event
    const { data, error } = await supabase
      .from('events')
      .insert(eventData)
      .select()
      .single()

    if (error) {
      console.error('ERROR: Failed to save event to Supabase:', error)
      return null
    }

    return data
  } catch (error) {
    console.error('ERROR: Error saving event:', error)
    return null
  }
}

