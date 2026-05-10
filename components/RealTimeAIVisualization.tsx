'use client'

import { useEffect, useState, useRef } from 'react'
import { getCurrentUser, getAuthToken } from '@/lib/supabase'
import { Brain } from '@/lib/brain'

interface RealTimeAIVisualizationProps {
  videoRef: React.RefObject<HTMLVideoElement>
  isActive: boolean
  userTier: 'free' | 'pro' | null
}

interface AIAnalysis {
  description: string
  confidence: number
  severity: 'low' | 'medium' | 'high'
  behavior_prediction: string
  timestamp: Date
  isAnalyzing: boolean
}

export default function RealTimeAIVisualization({ videoRef, isActive, userTier }: RealTimeAIVisualizationProps) {
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const brainRef = useRef<Brain | null>(null)
  const analysisIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const lastAnalysisTimeRef = useRef<number>(0)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    // Initialize Brain for all users
    brainRef.current = new Brain()
  }, [])

  const captureFrame = async (): Promise<string | null> => {
    if (!videoRef.current || !canvasRef.current) return null

    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')

    if (!ctx) return null

    // Optimize canvas size for faster processing (max 640x480)
    const maxWidth = 640
    const maxHeight = 480
    const videoWidth = video.videoWidth || 640
    const videoHeight = video.videoHeight || 480
    
    // Calculate optimal size maintaining aspect ratio
    let canvasWidth = videoWidth
    let canvasHeight = videoHeight
    
    if (videoWidth > maxWidth || videoHeight > maxHeight) {
      const scale = Math.min(maxWidth / videoWidth, maxHeight / videoHeight)
      canvasWidth = Math.floor(videoWidth * scale)
      canvasHeight = Math.floor(videoHeight * scale)
    }
    
    canvas.width = canvasWidth
    canvas.height = canvasHeight

    // Draw current video frame to canvas (scaled down for faster processing)
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    // Convert to base64 with lower quality for faster transfer (0.75 instead of 0.85)
    return canvas.toDataURL('image/jpeg', 0.75)
  }

  const performAnalysis = async () => {
    if (!isActive || !brainRef.current || isAnalyzing) return

    const now = Date.now()
    // Throttle: Only analyze every 8 seconds (optimized for faster updates)
    if (now - lastAnalysisTimeRef.current < 8000) {
      return
    }

    setIsAnalyzing(true)
    setError(null)

    try {
      const frameDataUrl = await captureFrame()
      if (!frameDataUrl) {
        setIsAnalyzing(false)
        return
      }

      const authToken = await getAuthToken()
      
      // Use the Brain's analyze method with a mock candidate
      const candidate = {
        id: `realtime-${Date.now()}`,
        timestamp: new Date(),
        peakFrame: frameDataUrl,
        peakMotionLevel: 0,
        duration: 0
      }

      const result = await brainRef.current.analyze(candidate, authToken)

      if (result.success && result.result) {
        setAnalysis({
          description: result.result.description,
          confidence: result.result.confidence,
          severity: result.result.severity_level,
          behavior_prediction: result.result.behavior_prediction,
          timestamp: new Date(),
          isAnalyzing: false
        })
      } else {
        setError(result.error || 'Analysis failed')
      }
    } catch (err: any) {
      setError(err.message || 'Failed to analyze frame')
      console.error('Real-time AI analysis error:', err)
    } finally {
      setIsAnalyzing(false)
      lastAnalysisTimeRef.current = Date.now()
    }
  }

  useEffect(() => {
    // Create hidden canvas for frame capture
    const canvas = document.createElement('canvas')
    canvas.style.display = 'none'
    canvasRef.current = canvas
    document.body.appendChild(canvas)

    return () => {
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas)
      }
    }
  }, [])

  useEffect(() => {
    if (!isActive || !userTier) {
      // Disable if not active or no user
      if (analysisIntervalRef.current) {
        clearInterval(analysisIntervalRef.current)
        analysisIntervalRef.current = null
      }
      return
    }

    // Perform real-time analysis (available to all users during testing)
    // Initial analysis
    performAnalysis()

    // Set up interval for periodic analysis (every 10 seconds - optimized for faster updates)
    analysisIntervalRef.current = setInterval(() => {
      performAnalysis()
    }, 10000)

    return () => {
      if (analysisIntervalRef.current) {
        clearInterval(analysisIntervalRef.current)
        analysisIntervalRef.current = null
      }
    }
  }, [isActive, userTier])

  const getSeverityColor = (severity: 'low' | 'medium' | 'high') => {
    switch (severity) {
      case 'high':
        return 'text-red-400 border-red-500/50 bg-red-950/20'
      case 'medium':
        return 'text-amber-400 border-amber-500/50 bg-amber-950/20'
      case 'low':
        return 'text-primary border-primary/50 bg-primary/20'
      default:
        return 'text-slate-400 border-slate-500/50 bg-slate-800/20'
    }
  }

  const getBehaviorIcon = (behavior: string) => {
    if (behavior.toLowerCase().includes('loiter')) {
      return (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    }
    if (behavior.toLowerCase().includes('carry')) {
      return (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      )
    }
    return (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    )
  }

  // Removed Pro tier restriction for testing phase - available to all users

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-text-light flex items-center gap-2">
          <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          AI Real-Time Analysis
        </h2>
        {isAnalyzing && (
          <div className="flex items-center gap-2 text-sm text-secondary">
            <div className="w-3 h-3 border-2 border-secondary border-t-transparent rounded-full animate-spin"></div>
            <span>Analyzing...</span>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-950/30 border border-red-500/30 rounded-lg text-red-400 text-sm">
          {error}
        </div>
      )}

      {analysis && !isAnalyzing ? (
        <div className="space-y-4 animate-fade-in-up">
          {/* Main Description */}
          <div className="bg-gradient-to-br from-slate-800/60 to-slate-900/60 rounded-xl p-5 border border-primary/20">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-secondary animate-pulse"></div>
                <span className="text-xs text-text-muted font-mono uppercase tracking-wider">Live Analysis</span>
              </div>
              <span className={`text-xs px-2.5 py-1 rounded-full border font-semibold ${getSeverityColor(analysis.severity)}`}>
                {analysis.severity.toUpperCase()}
              </span>
            </div>
            <p className="text-text-light text-base leading-relaxed mb-3">{analysis.description}</p>
            
            {/* Confidence Meter */}
            <div className="flex items-center gap-3">
              <span className="text-xs text-text-muted">Confidence:</span>
              <div className="flex-1 bg-slate-800/50 rounded-full h-2 overflow-hidden border border-slate-700/50">
                <div 
                  className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-500 rounded-full"
                  style={{ width: `${analysis.confidence * 100}%` }}
                />
              </div>
              <span className="text-xs text-text-muted font-mono w-12 text-right">
                {(analysis.confidence * 100).toFixed(0)}%
              </span>
            </div>
          </div>

          {/* Behavior Prediction */}
          {analysis.behavior_prediction && analysis.behavior_prediction !== 'none' && (
            <div className="bg-gradient-to-br from-primary/10 to-secondary/5 rounded-xl p-4 border border-primary/20">
              <div className="flex items-center gap-2 mb-2">
                {getBehaviorIcon(analysis.behavior_prediction)}
                <span className="text-sm font-semibold text-text-light">Behavior Detected</span>
              </div>
              <p className="text-sm text-text-muted capitalize">{analysis.behavior_prediction.replace(/_/g, ' ')}</p>
            </div>
          )}

          {/* Timestamp */}
          <div className="flex items-center justify-between text-xs text-text-muted/60">
            <span>Last updated: {analysis.timestamp.toLocaleTimeString()}</span>
            <span className="font-mono">Next analysis in ~10s</span>
          </div>
        </div>
      ) : !analysis && !isAnalyzing ? (
        <div className="text-center py-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 border border-primary/20 mb-4">
            <svg className="w-8 h-8 text-primary/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
          <p className="text-text-muted">Starting AI analysis...</p>
          <p className="text-xs text-text-muted/60 mt-2">Waiting for video feed</p>
        </div>
      ) : (
        <div className="text-center py-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary/10 border border-secondary/20 mb-4">
            <div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="text-text-light font-medium">Analyzing frame...</p>
          <p className="text-xs text-text-muted/60 mt-2">Processing with AI vision model</p>
        </div>
      )}
    </div>
  )
}

