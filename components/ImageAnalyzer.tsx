'use client'

import { useEffect, useRef, useState } from 'react'
import { detectMotion } from '@/lib/motionDetection'
import { analyzeImageWithGemini, GeminiAnalysisResult } from '@/lib/geminiAnalysis'
import { analyzeImageFree, FreeAnalysisResult } from '@/lib/freeAnalysis'
import { timelineManager, syncEventToSupabase } from '@/lib/activityTimeline'
import { getCurrentUser, getAuthToken, AuthUser } from '@/lib/supabase'

interface ImageAnalyzerProps {
  imageUrl: string
  fileName?: string
}

export default function ImageAnalyzer({ imageUrl, fileName }: ImageAnalyzerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const [motionDetected, setMotionDetected] = useState(false)
  const [motionLevel, setMotionLevel] = useState(0)
  const [isAnalyzing, setIsAnalyzing] = useState(true)
  const [geminiResult, setGeminiResult] = useState<GeminiAnalysisResult | null>(null)
  const [freeResult, setFreeResult] = useState<FreeAnalysisResult | null>(null)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [analysisError, setAnalysisError] = useState<string | null>(null)

  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await getCurrentUser()
      setUser(currentUser)
    }
    loadUser()
  }, [])

  useEffect(() => {
    if (!imageRef.current || !canvasRef.current) return

    const img = imageRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d', { willReadFrequently: true })

    if (!ctx) return

    img.onload = async () => {
      canvas.width = img.width
      canvas.height = img.height
      ctx.drawImage(img, 0, 0)

      const currentFrame = ctx.getImageData(0, 0, canvas.width, canvas.height)

      const neutralFrame = new ImageData(canvas.width, canvas.height)
      const neutralGray = 128
      for (let i = 0; i < neutralFrame.data.length; i += 4) {
        neutralFrame.data[i] = neutralGray
        neutralFrame.data[i + 1] = neutralGray
        neutralFrame.data[i + 2] = neutralGray
        neutralFrame.data[i + 3] = 255
      }

      const result = detectMotion(neutralFrame, currentFrame)
      setMotionDetected(result.detected)
      setMotionLevel(result.level)

      if (user) {
        try {
          const authToken = await getAuthToken()
          
          if (user.tier === 'pro') {
            try {
              const geminiAnalysis = await analyzeImageWithGemini(imageUrl, authToken)
              setGeminiResult(geminiAnalysis)
              if (geminiAnalysis.is_threat) {
                setMotionDetected(true)
              }
              
              const severity = geminiAnalysis.is_threat 
                ? (geminiAnalysis.severity_level as 'low' | 'medium' | 'high')
                : 'low'
              
              const event = {
                description: `AI Analysis: ${geminiAnalysis.is_threat ? 'Threat detected' : 'No threat'} - ${geminiAnalysis.description}`,
                severity: severity,
                type: 'image_analyzed' as const
              }
              timelineManager.addEvent(event)
              syncEventToSupabase(event)
            } catch (error: any) {
              const errorMessage = error.message || 'AI analysis failed'
              setAnalysisError(errorMessage)
              if (error.message?.includes('403') || error.message?.includes('Pro tier')) {
                console.error('Pro tier required')
              } else {
                console.error('Gemini analysis failed:', error)
              }
            }
          } else {
            try {
              const freeAnalysis = await analyzeImageFree(imageUrl, authToken)
              setFreeResult(freeAnalysis)
              if (freeAnalysis.is_threat) {
                setMotionDetected(true)
              }
              
              const severity = freeAnalysis.is_threat 
                ? (freeAnalysis.severity_level as 'low' | 'medium' | 'high')
                : 'low'
              
              const event = {
                description: `Analysis: ${freeAnalysis.description}`,
                severity: severity,
                type: 'image_analyzed' as const
              }
              timelineManager.addEvent(event)
              syncEventToSupabase(event)
            } catch (error: any) {
              const errorMessage = error.message || 'Analysis failed'
              setAnalysisError(errorMessage)
              console.error('Free analysis failed:', error)
            }
          }
        } catch (error: any) {
          const errorMessage = error.message || 'Analysis failed'
          setAnalysisError(errorMessage)
          console.error('Analysis failed:', error)
        }
      }

      setIsAnalyzing(false)
      setAnalysisError(null)
    }

    img.src = imageUrl
  }, [imageUrl, user])

  return (
    <div className="space-y-6">
      <div className="relative rounded-lg overflow-hidden bg-card-bg border-2 transition-colors duration-300 shadow-lg"
           style={{
             borderColor: motionDetected ? '#ef4444' : '#6FFFB0'
           }}>
        <img
          ref={imageRef}
          src={imageUrl}
          alt="Uploaded for analysis"
          className="w-full h-auto block"
        />
        <canvas
          ref={canvasRef}
          className="hidden"
        />
        {!isAnalyzing && (
          <div className={`absolute top-4 right-4 flex items-center gap-2 px-3 py-1.5 rounded-md backdrop-blur-sm border transition-colors duration-300 shadow-md ${
            motionDetected 
              ? 'bg-red-950/80 border-red-800/50' 
              : 'bg-card-bg/90 border-border'
          }`}>
            <div className={`h-2 w-2 rounded-full ${motionDetected ? 'bg-red-400' : 'bg-secondary'} ${motionDetected ? 'animate-pulse' : ''}`}></div>
            <span className={`text-xs font-medium ${motionDetected ? 'text-red-400' : 'text-secondary'}`}>
              {motionDetected ? 'ACTIVITY DETECTED' : 'STABLE'}
            </span>
          </div>
        )}
        {isAnalyzing && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
              <span className="text-sm text-text-light">Analyzing...</span>
            </div>
          </div>
        )}
      </div>
      
      {!isAnalyzing && (
        <div className="space-y-4">
          {analysisError && (
            <div className="bg-gradient-to-br from-red-950/50 via-red-900/40 to-red-950/50 backdrop-blur-md rounded-2xl border border-red-500/30 p-6 shadow-xl">
              <div className="flex items-center gap-3 text-red-400">
                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-sm font-semibold mb-1">Analysis Error</p>
                  <p className="text-xs text-red-300/80">{analysisError}</p>
                </div>
              </div>
            </div>
          )}
          {(geminiResult || freeResult) ? (
            <div className="bg-gradient-to-br from-slate-900/50 via-slate-800/40 to-slate-900/50 backdrop-blur-md rounded-2xl border border-cyan-500/30 p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-cyan-300">AI Analysis Result</h3>
                <span className={`text-xs px-3 py-1 rounded-full font-medium border backdrop-blur-sm ${
                  (geminiResult || freeResult)?.severity_level === 'high' ? 'bg-red-950/40 border-red-500/50 text-red-400' :
                  (geminiResult || freeResult)?.severity_level === 'medium' ? 'bg-amber-950/40 border-amber-500/50 text-amber-400' :
                  'bg-cyan-950/40 border-cyan-500/50 text-cyan-400'
                }`}>
                  {(geminiResult || freeResult)?.severity_level.toUpperCase()}
                </span>
              </div>
              <p className="text-sm text-text-light mb-4 leading-relaxed line-clamp-3">
                {(geminiResult || freeResult)?.description}
              </p>
              <div className="flex items-center gap-3 pt-3 border-t border-cyan-500/20">
                <span className="text-xs text-text-muted font-medium">Confidence:</span>
                <div className="flex-1 bg-slate-900/60 rounded-full h-2.5 overflow-hidden border border-cyan-500/20">
                  <div 
                    className="h-full bg-gradient-to-r from-cyan-500 to-cyan-400 transition-all duration-300"
                    style={{ width: `${((geminiResult || freeResult)?.confidence || 0) * 100}%` }}
                  ></div>
                </div>
                <span className="text-xs text-cyan-300 font-semibold min-w-[3rem] text-right">{(((geminiResult || freeResult)?.confidence || 0) * 100).toFixed(0)}%</span>
              </div>
            </div>
          ) : (
            <div className="bg-gradient-to-br from-slate-900/50 via-slate-800/40 to-slate-900/50 backdrop-blur-md rounded-2xl border border-slate-700/30 p-6 shadow-xl">
              <div className="flex items-center gap-3 text-text-muted">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm">AI analysis unavailable. Please try another image.</p>
              </div>
            </div>
          )}
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-card-bg rounded-lg border border-border p-5 shadow-md">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-text-muted">Status</span>
                <div className={`h-2 w-2 rounded-full ${motionDetected ? 'bg-red-400' : 'bg-secondary'}`}></div>
              </div>
              <p className="text-2xl font-semibold text-text-light">
                {motionDetected ? 'Activity Detected' : 'No Activity'}
              </p>
            </div>
            
            <div className="bg-card-bg rounded-lg border border-border p-5 shadow-md">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-text-muted">Activity Level</span>
                <span className="text-xs text-primary font-medium">%</span>
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl font-semibold text-text-light">
                  {motionLevel.toFixed(2)}
                </p>
                <div className="flex-1 bg-background rounded-full h-2 overflow-hidden border border-border">
                  <div 
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${Math.min(motionLevel * 10, 100)}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

