import { MotionEventCandidate } from './motionDetection'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export interface BrainAnalysisResult {
  success: boolean
  result?: {
    is_threat: boolean
    description: string
    confidence: number
    severity_level: 'low' | 'medium' | 'high'
    behavior_prediction: string
  }
  error?: string
}

export class Brain {
  async analyze(candidate: MotionEventCandidate, authToken: string | null, userContext?: string): Promise<BrainAnalysisResult> {
    try {
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      }
      
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`
      }

      const requestBody: any = {
        video_frame: candidate.peakFrame,
        user_context: userContext
      }

      // Include audio if available
      if (candidate.audioClip) {
        requestBody.audio_clip = candidate.audioClip
      }

      const response = await fetch(`${API_BASE_URL}/analyze_event`, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Analysis failed' }))
        throw new Error(error.detail || 'Failed to analyze event')
      }

      const result = await response.json()

      return {
        success: true,
        result: {
          is_threat: result.is_threat,
          description: result.description,
          confidence: result.confidence,
          severity_level: result.severity,
          behavior_prediction: result.behavior_prediction || 'none'
        }
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'AI analysis failed'
      }
    }
  }
}

