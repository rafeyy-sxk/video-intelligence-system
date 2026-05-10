/**
 * Audio capture utility for capturing microphone audio during motion events
 */

export interface AudioCaptureConfig {
  durationMs: number // Duration to capture (default 2500ms for 2.5 seconds)
  sampleRate?: number // Optional sample rate override
}

export class AudioCaptureManager {
  private mediaRecorder: MediaRecorder | null = null
  private audioStream: MediaStream | null = null
  private chunks: Blob[] = []
  private isCapturing: boolean = false

  async initialize(): Promise<boolean> {
    try {
      this.audioStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100
        }
      })
      return true
    } catch (error) {
      console.error('Failed to initialize audio capture:', error)
      return false
    }
  }

  async capture(config: AudioCaptureConfig = { durationMs: 2500 }): Promise<string | null> {
    if (!this.audioStream) {
      const initialized = await this.initialize()
      if (!initialized) {
        return null
      }
    }

    if (!this.audioStream) {
      return null
    }

    const stream = this.audioStream
    return new Promise((resolve) => {
      try {
        this.chunks = []
        this.mediaRecorder = new MediaRecorder(stream, {
          mimeType: 'audio/webm;codecs=opus'
        })

        this.mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            this.chunks.push(event.data)
          }
        }

        this.mediaRecorder.onstop = () => {
          const blob = new Blob(this.chunks, { type: 'audio/webm;codecs=opus' })
          const reader = new FileReader()
          reader.onloadend = () => {
            const base64 = reader.result as string
            resolve(base64)
          }
          reader.onerror = () => {
            console.error('Failed to convert audio to base64')
            resolve(null)
          }
          reader.readAsDataURL(blob)
        }

        this.mediaRecorder.onerror = (event) => {
          console.error('MediaRecorder error:', event)
          resolve(null)
        }

        this.isCapturing = true
        this.mediaRecorder.start()

        setTimeout(() => {
          if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
            this.mediaRecorder.stop()
          }
          this.isCapturing = false
        }, config.durationMs)
      } catch (error) {
        console.error('Failed to start audio capture:', error)
        resolve(null)
      }
    })
  }

  stop(): void {
    if (this.mediaRecorder && this.isCapturing) {
      try {
        if (this.mediaRecorder.state !== 'inactive') {
          this.mediaRecorder.stop()
        }
      } catch (error) {
        console.error('Error stopping audio capture:', error)
      }
      this.isCapturing = false
    }
  }

  cleanup(): void {
    this.stop()
    if (this.audioStream) {
      this.audioStream.getTracks().forEach(track => track.stop())
      this.audioStream = null
    }
    this.mediaRecorder = null
    this.chunks = []
  }
}

// Singleton instance
let audioCaptureManager: AudioCaptureManager | null = null

export function getAudioCaptureManager(): AudioCaptureManager {
  if (!audioCaptureManager) {
    audioCaptureManager = new AudioCaptureManager()
  }
  return audioCaptureManager
}

