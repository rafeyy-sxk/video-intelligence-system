import { getAuthToken } from './supabase'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export interface FreeAnalysisResult {
  is_threat: boolean
  description: string
  confidence: number
  severity_level: 'low' | 'medium' | 'high'
}

export async function analyzeImageFree(
  imageBase64: string,
  authToken: string | null
): Promise<FreeAnalysisResult> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  }
  
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`
  }

  const response = await fetch(`${API_BASE_URL}/analyze_image_free`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      image_base64: imageBase64,
    }),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Analysis failed' }))
    throw new Error(error.detail || 'Failed to analyze image')
  }

  return response.json()
}

