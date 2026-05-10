'use client'

import { useEffect, useRef, useState } from 'react'

interface WebcamCaptureProps {
  onStreamReady: (stream: MediaStream | null) => void
  isActive: boolean
  videoRef?: React.RefObject<HTMLVideoElement>
}

export default function WebcamCapture({ onStreamReady, isActive, videoRef: externalVideoRef }: WebcamCaptureProps) {
  const internalVideoRef = useRef<HTMLVideoElement>(null)
  const videoRef = externalVideoRef || internalVideoRef
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const streamRef = useRef<MediaStream | null>(null)

  useEffect(() => {
    if (!isActive) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
        streamRef.current = null
      }
      onStreamReady(null)
      setIsLoading(false)
      return
    }

    let stream: MediaStream | null = null

    const initializeWebcam = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720 },
          audio: false
        })

        streamRef.current = stream

        if (videoRef.current && isActive) {
          videoRef.current.srcObject = stream
          videoRef.current.play()
          onStreamReady(stream)
          setIsLoading(false)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to access webcam')
        setIsLoading(false)
        onStreamReady(null)
      }
    }

    initializeWebcam()

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop())
      }
      streamRef.current = null
      onStreamReady(null)
    }
  }, [onStreamReady, isActive])

  if (error) {
    return (
      <div className="p-4 bg-red-950/30 border border-red-800/50 rounded-lg text-red-400 text-sm">
        <div className="flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{error}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="relative">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm rounded-lg z-10">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-sm text-text-muted">Initializing camera...</span>
          </div>
        </div>
      )}
      <div className="relative rounded-xl overflow-hidden bg-slate-900/40 border border-cyan-500/20 shadow-lg hover:border-cyan-400/30 transition-all duration-300 backdrop-blur-sm">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-auto block"
        />
        <div className="absolute top-4 right-4 flex items-center gap-2 px-3 py-1.5 bg-slate-900/60 backdrop-blur-md rounded-xl border border-cyan-400/40 shadow-[0_0_20px_rgba(0,217,255,0.4)]">
          <div className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_10px_rgba(0,217,255,0.6)]"></div>
          <span className="text-xs text-cyan-300 font-semibold tracking-wider">LIVE</span>
        </div>
      </div>
    </div>
  )
}


