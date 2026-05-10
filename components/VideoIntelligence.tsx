'use client'

import { useState, useEffect, useRef } from 'react'
import WebcamCapture from './WebcamCapture'
import MotionDetector from './MotionDetector'
import VideoControls from './VideoControls'
import ImageUpload from './ImageUpload'
import ImageAnalyzer from './ImageAnalyzer'
import MonitoringStatus from './MonitoringStatus'
import ActivityTimeline from './ActivityTimeline'
import { timelineManager, syncEventToSupabase } from '@/lib/activityTimeline'
import { getCurrentUser, AuthUser, getAuthToken } from '@/lib/supabase'
import { alertNotificationManager } from '@/lib/alertNotifications'
import { screenshotManager } from '@/lib/screenshotCapture'
import { MotionEventCandidate } from '@/lib/motionDetection'
import { TimelineEvent } from '@/lib/activityTimeline'

type MonitoringState = 'idle' | 'monitoring' | 'alert' | 'paused'

export default function VideoIntelligence() {
  const [monitoringState, setMonitoringState] = useState<MonitoringState>('idle')
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null)
  const [uploadedImage, setUploadedImage] = useState<{ file: File; url: string } | null>(null)
  const [user, setUser] = useState<AuthUser | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const lastAlertTime = useRef<number>(0)

  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await getCurrentUser()
      setUser(currentUser)
    }
    loadUser()
    
    alertNotificationManager.initialize()
  }, [])

  const handleStart = () => {
    setMonitoringState('monitoring')
    const event = {
      description: 'Monitoring started',
      severity: null,
      type: 'monitoring_started' as const
    }
    timelineManager.addEvent(event)
    syncEventToSupabase(event)
  }

  const handlePause = () => {
    setMonitoringState('paused')
    const event = {
      description: 'Monitoring paused',
      severity: null,
      type: 'monitoring_paused' as const
    }
    timelineManager.addEvent(event)
    syncEventToSupabase(event)
  }

  const handleResume = () => {
    setMonitoringState('monitoring')
    const event = {
      description: 'Monitoring resumed',
      severity: null,
      type: 'monitoring_resumed' as const
    }
    timelineManager.addEvent(event)
    syncEventToSupabase(event)
  }

  // SIMPLIFIED: Event-first architecture - no AI blocking
  const handleMotionCandidate = async (candidate: MotionEventCandidate) => {
    if (monitoringState !== 'monitoring') return

    const now = Date.now()
    if (now - lastAlertTime.current < 5000) return // 5s cooldown
    lastAlertTime.current = now

    const startTime = performance.now()
    const eventId = `event-${candidate.id}`
    const alertId = `alert-${candidate.id}`

    // EVENT CREATION: Instant, no AI blocking
    const description = `Motion detected (confidence: ${candidate.peakMotionLevel.toFixed(2)})`
    const severity: 'low' | 'medium' | 'high' = 'low' // Default to low severity

    const event: TimelineEvent = {
      id: eventId,
      timestamp: candidate.timestamp,
      description,
      severity,
      type: 'alert_triggered' as const
    }

    // Add to timeline immediately (synchronous)
    timelineManager.addEvent(event)

    // Save to Supabase with media_ref (async, don't block)
    syncEventToSupabase({ description, severity, type: 'alert_triggered' }, eventId, undefined, alertId)
      .then(supabaseId => {
        console.log(`[Event Saved] ID: ${eventId}, Supabase: ${supabaseId || 'failed'}, mediaRef: ${alertId}`)
        // Update event in timeline with Supabase ID if we got one
        if (supabaseId && supabaseId !== eventId) {
          timelineManager.addEvent({
            ...event,
            id: supabaseId
          })
        }
      })
      .catch(error => {
        console.error(`[Event Save Failed] ID: ${eventId}:`, error)
      })

    // Screenshot capture (async, non-blocking)
    if (videoRef.current) {
      screenshotManager.captureVideoFrame(videoRef.current)
        .then(async (screenshot) => {
          if (screenshot) {
            try {
              const authToken = await getAuthToken()
              await screenshotManager.uploadScreenshotToBackend(screenshot, alertId, authToken)
            } catch (error) {
              console.error('[Screenshot Upload Failed]:', error)
            }
          }
        })
        .catch(error => console.error('[Screenshot Capture Failed]:', error))
    }

    // MANDATORY NOTIFICATION (try/catch but don't block)
    alertNotificationManager.triggerAlert({
      title: 'Motion Detected',
      description,
      severity,
      timestamp: candidate.timestamp
    }).catch(error => {
      console.error('[Notification Failed]:', error)
    })

    const eventCreationTime = performance.now() - startTime
    console.log(`[Event Created] ID: ${eventId}, Time: ${eventCreationTime.toFixed(2)}ms`)
    
    if (eventCreationTime > 200) {
      console.warn(`[Performance] Event creation took ${eventCreationTime.toFixed(2)}ms (target: <200ms)`)
    }

    setMonitoringState('alert')
  }

  const handleAlert = async (hasAlert: boolean) => {
    if (!hasAlert && monitoringState === 'alert') {
      setMonitoringState('monitoring')
      const event = {
        description: 'Alert resolved - System stable',
        severity: 'low' as const,
        type: 'alert_resolved' as const
      }
      timelineManager.addEvent(event)
      syncEventToSupabase(event)
    }
  }

  const handleImageUploaded = (file: File, imageUrl: string) => {
    setUploadedImage({ file, url: imageUrl })
    if (monitoringState === 'monitoring' || monitoringState === 'alert') {
      setMonitoringState('paused')
      const pauseEvent = {
        description: 'Monitoring paused for image analysis',
        severity: null,
        type: 'monitoring_paused' as const
      }
      timelineManager.addEvent(pauseEvent)
      syncEventToSupabase(pauseEvent)
    }
    const imageEvent = {
      description: `Image analyzed: ${file.name}`,
      severity: 'low' as const,
      type: 'image_analyzed' as const
    }
    timelineManager.addEvent(imageEvent)
    syncEventToSupabase(imageEvent)
  }

  const handleResetImage = () => {
    setUploadedImage(null)
  }

  const isMonitoringActive = monitoringState === 'monitoring' || monitoringState === 'alert'

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto">
      <div className="mb-6 lg:mb-8 animate-fade-in">
        <h1 className="text-2xl lg:text-4xl font-bold text-text-light mb-2 gradient-text">
          Live Monitoring
        </h1>
        <p className="text-text-muted text-sm lg:text-base">Detects motion and lets you ask AI when you want</p>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 mb-6">
        <div className="lg:col-span-2 space-y-4 lg:space-y-6">
          {!uploadedImage && (
            <>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <VideoControls 
                  state={monitoringState}
                  onStart={handleStart}
                  onPause={handlePause}
                  onResume={handleResume}
                />
                <MonitoringStatus state={monitoringState} />
              </div>

              <div>
                <ImageUpload onImageUploaded={handleImageUploaded} />
              </div>

              {isMonitoringActive && (
                <div className="space-y-4 lg:space-y-6">
                  <div className="card p-4 lg:p-6">
                    <h2 className="text-lg font-semibold text-text-light mb-4 flex items-center gap-2">
                      <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      Video Feed
                    </h2>
                    <WebcamCapture 
                      onStreamReady={setVideoStream}
                      isActive={isMonitoringActive}
                      videoRef={videoRef}
                    />
                  </div>
                  
                  {videoStream && (
                    <>
                      <div className="card p-4 lg:p-6">
                        <h2 className="text-lg font-semibold text-text-light mb-4 flex items-center gap-2">
                          <svg className="w-5 h-5 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                          Motion Analysis
                        </h2>
                        <MotionDetector 
                          stream={videoStream} 
                          isActive={isMonitoringActive}
                          onMotionCandidate={handleMotionCandidate}
                          videoRef={videoRef}
                        />
                      </div>

                      {/* Real-Time AI Visualization - REMOVED: Automatic AI analysis disabled */}
                    </>
                  )}
                </div>
              )}

              {monitoringState === 'paused' && (
                <div className="card p-12 text-center border-amber-warning/50 animate-fade-in-up">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-warning/20 border border-amber-warning/50 mb-4 hover-lift shadow-amber-warning/30">
                    <svg className="w-8 h-8 text-amber-warning" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-text-light mb-2">Monitoring Paused</h3>
                  <p className="text-text-muted/80 text-sm">Click resume to continue motion detection, or upload an image for AI analysis</p>
                </div>
              )}

              {monitoringState === 'idle' && (
                <div className="card p-12 text-center animate-fade-in-up">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/20 border border-primary/50 mb-4 hover-lift shadow-glow-blue">
                    <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-text-light mb-2">Monitoring Inactive</h3>
                  <p className="text-text-muted/80 text-sm">Click start to begin motion detection, or upload an image for AI analysis</p>
                </div>
              )}
            </>
          )}

          {uploadedImage && (
            <div className="space-y-4 lg:space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <h2 className="text-xl font-semibold text-text-light">Image Analysis</h2>
                <button
                  onClick={handleResetImage}
                  className="btn-secondary text-sm"
                >
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Upload New Image
                  </span>
                </button>
              </div>
              
              <div className="card p-4 lg:p-6">
                <ImageAnalyzer imageUrl={uploadedImage.url} fileName={uploadedImage.file.name} />
              </div>
            </div>
          )}
        </div>
        
        <div>
          <ActivityTimeline />
        </div>
      </div>
    </div>
  )
}



