import { createClient, SupabaseClient, User } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY

let supabase: SupabaseClient | null = null

if (supabaseUrl && supabaseAnonKey) {
  try {
    supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  } catch (error) {
    console.warn('Failed to initialize Supabase client:', error)
  }
} else {
  console.warn('Supabase environment variables not set. Database features disabled.')
}

export { supabase }

export type UserTier = 'free' | 'pro'

export interface AuthUser {
  id: string
  email?: string
  tier: UserTier
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  if (!supabase) return null
  
  try {
    const { data: { user }, error } = await supabase.auth.getUser()
    if (error || !user) return null
    
    const tier = (user.user_metadata?.tier || 'free') as UserTier
    return {
      id: user.id,
      email: user.email,
      tier: tier === 'pro' ? 'pro' : 'free'
    }
  } catch {
    return null
  }
}

export async function getAuthToken(): Promise<string | null> {
  if (!supabase) return null
  
  try {
    const { data: { session } } = await supabase.auth.getSession()
    return session?.access_token || null
  } catch {
    return null
  }
}

export interface SupabaseEvent {
  id: string
  user_id: string | null
  timestamp: string
  type: string
  description: string
  severity_level: 'low' | 'medium' | 'high' | null
  media_ref?: string | null
  confidence?: number | null
}

export interface SupabaseAnalysisResult {
  id: string
  user_id: string | null
  image_ref: string | null
  video_frame_ref: string | null
  is_threat: boolean
  description: string
  confidence: number
  severity_level: 'low' | 'medium' | 'high'
  timestamp: string
}

