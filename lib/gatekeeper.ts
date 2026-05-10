import { MotionEventCandidate } from './motionDetection'

export interface GatekeeperConfig {
  userTier: 'free' | 'pro'
  userId: string | null
}

export interface GatekeeperDecision {
  allowed: boolean
  reason?: string
  cooldownRemaining?: number
}

export interface RateLimitCheck {
  dailyCount: number
  hourlyCount: number
  lastCallTime: number | null
  dailyLimit: number
  hourlyLimit: number
  cooldownSeconds: number
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export class Gatekeeper {
  private config: GatekeeperConfig
  private rateLimitCache: RateLimitCheck | null = null
  private cacheTimestamp: number = 0
  private cacheTTL: number = 5000

  constructor(config: GatekeeperConfig) {
    this.config = config
  }

  async checkRateLimit(): Promise<RateLimitCheck> {
    const now = Date.now()
    
    if (this.rateLimitCache && (now - this.cacheTimestamp) < this.cacheTTL) {
      return this.rateLimitCache
    }

    if (!this.config.userId) {
      return {
        dailyCount: 0,
        hourlyCount: 0,
        lastCallTime: null,
        dailyLimit: 0,
        hourlyLimit: 0,
        cooldownSeconds: 0
      }
    }

    try {
      const authToken = await this.getAuthToken()
      if (!authToken) {
        throw new Error('No auth token')
      }

      const response = await fetch(`${API_BASE_URL}/check_rate_limit`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        },
        cache: 'no-store'
      })

      if (!response.ok) {
        throw new Error('Rate limit check failed')
      }

      const data = await response.json()
      
      this.rateLimitCache = {
        dailyCount: data.daily_count || 0,
        hourlyCount: data.hourly_count || 0,
        lastCallTime: data.last_call_time ? new Date(data.last_call_time).getTime() : null,
        dailyLimit: data.daily_limit || 0,
        hourlyLimit: data.hourly_limit || 0,
        cooldownSeconds: data.cooldown_seconds || 0
      }
      
      this.cacheTimestamp = now
      
      return this.rateLimitCache
    } catch (error) {
      console.error('Rate limit check failed:', error)
      return {
        dailyCount: 0,
        hourlyCount: 0,
        lastCallTime: null,
        dailyLimit: this.config.userTier === 'pro' ? 100 : 5,
        hourlyLimit: this.config.userTier === 'pro' ? 100 : 1,
        cooldownSeconds: this.config.userTier === 'pro' ? 60 : 3600
      }
    }
  }

  async decide(candidate: MotionEventCandidate): Promise<GatekeeperDecision> {
    if (!this.config.userId) {
      return {
        allowed: false,
        reason: 'User not authenticated'
      }
    }

    const limits = await this.checkRateLimit()
    const now = Date.now()

    if (limits.dailyCount >= limits.dailyLimit) {
      return {
        allowed: false,
        reason: `Daily limit reached (${limits.dailyLimit} calls/day)`
      }
    }

    if (limits.hourlyCount >= limits.hourlyLimit) {
      return {
        allowed: false,
        reason: `Hourly limit reached (${limits.hourlyLimit} calls/hour)`
      }
    }

    if (limits.lastCallTime) {
      const timeSinceLastCall = (now - limits.lastCallTime) / 1000
      const cooldownRemaining = limits.cooldownSeconds - timeSinceLastCall
      
      if (cooldownRemaining > 0) {
        return {
          allowed: false,
          reason: 'Cooldown active',
          cooldownRemaining: Math.ceil(cooldownRemaining)
        }
      }
    }

    return {
      allowed: true
    }
  }

  async recordAICall(): Promise<void> {
    if (!this.config.userId) {
      return
    }

    try {
      const authToken = await this.getAuthToken()
      if (!authToken) {
        return
      }

      await fetch(`${API_BASE_URL}/record_ai_call`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      })

      this.rateLimitCache = null
    } catch (error) {
      console.error('Failed to record AI call:', error)
    }
  }

  private async getAuthToken(): Promise<string | null> {
    try {
      const { getAuthToken } = await import('./supabase')
      return await getAuthToken()
    } catch {
      return null
    }
  }
}

