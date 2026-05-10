'use client'

import { useEffect, useRef, useState } from 'react'
import { detectMotion, MotionEventCandidate } from '@/lib/motionDetection'
import { Watchman } from '@/lib/watchman'

interface MotionDetectorProps {
  stream: MediaStream
  isActive: boolean
  onMotionCandidate: (candidate: MotionEventCandidate) => void
  videoRef?: React.RefObject<HTMLVideoElement>
}

export default function MotionDetector({ stream, isActive, onMotionCandidate, videoRef: externalVideoRef }: MotionDetectorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const internalVideoRef = useRef<HTMLVideoElement>(null)
  const videoRef = externalVideoRef || internalVideoRef
  const [motionDetected, setMotionDetected] = useState(false)
  const [motionLevel, setMotionLevel] = useState(0)
  const animationFrameRef = useRef<number>()
  const watchmanRef = useRef<Watchman | null>(null)

  useEffect(() => {
    if (!isActive || !videoRef.current || !canvasRef.current) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
      if (watchmanRef.current) {
        watchmanRef.current.reset()
      }
      setMotionDetected(false)
      setMotionLevel(0)
      return
    }

    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d', { willReadFrequently: true })

    if (!ctx) return

    video.srcObject = stream
    video.play()

    canvas.width = video.videoWidth || 1280
    canvas.height = video.videoHeight || 720

    const watchman = new Watchman({
      motionThreshold: 1.0,
      persistenceDurationMs: 1500,
      onMotionCandidate: (candidate) => {
        onMotionCandidate(candidate)
      }
    })

    watchman.setCanvas(canvas)
    watchmanRef.current = watchman

    let previousFrame: ImageData | null = null

    const processFrame = () => {
      if (!isActive) {
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current)
        }
        return
      }

      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        const currentFrame = ctx.getImageData(0, 0, canvas.width, canvas.height)

        if (previousFrame) {
          const result = detectMotion(previousFrame, currentFrame)
          setMotionDetected(result.detected)
          setMotionLevel(result.level)
          
          watchman.processFrame(currentFrame)
        }

        previousFrame = currentFrame
      }

      animationFrameRef.current = requestAnimationFrame(processFrame)
    }

    processFrame()

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
      if (watchmanRef.current) {
        watchmanRef.current.reset()
      }
    }
  }, [stream, isActive, onMotionCandidate])

  return (
    <div className="space-y-6">
      <canvas
        ref={canvasRef}
        className="hidden"
      />
      <div className="relative rounded-lg overflow-hidden bg-card-bg border-2 transition-colors duration-300 shadow-lg"
           style={{
             borderColor: motionDetected ? '#ef4444' : '#6FFFB0'
           }}>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-auto block"
        />
        <div className={`absolute top-4 right-4 flex items-center gap-2 px-3 py-1.5 rounded-md backdrop-blur-sm border transition-colors duration-300 shadow-md ${
          motionDetected 
            ? 'bg-red-950/80 border-red-800/50' 
            : 'bg-card-bg/90 border-border'
        }`}>
          <div className={`h-2 w-2 rounded-full ${motionDetected ? 'bg-red-400' : 'bg-secondary'} ${motionDetected ? 'animate-pulse' : ''}`}></div>
          <span className={`text-xs font-medium ${motionDetected ? 'text-red-400' : 'text-secondary'}`}>
            {motionDetected ? 'MOTION DETECTED' : 'STABLE'}
          </span>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-card-bg rounded-lg border border-border p-5 shadow-md">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-text-muted">Status</span>
            <div className={`h-2 w-2 rounded-full ${motionDetected ? 'bg-red-400' : 'bg-secondary'}`}></div>
          </div>
          <p className="text-2xl font-semibold text-text-light">
            {motionDetected ? 'Motion Detected' : 'No Motion'}
          </p>
        </div>
        
        <div className="bg-card-bg rounded-lg border border-border p-5 shadow-md">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-text-muted">Motion Level</span>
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
  )
}


