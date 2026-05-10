import { detectMotion, MotionEventCandidate } from './motionDetection'

export interface WatchmanConfig {
  motionThreshold: number
  persistenceDurationMs: number
  onMotionCandidate: (candidate: MotionEventCandidate) => void
}

export class Watchman {
  private config: WatchmanConfig
  private motionStartTime: number | null = null
  private peakMotionLevel: number = 0
  private peakFrame: ImageData | null = null
  private isTracking: boolean = false
  private lastFrame: ImageData | null = null
  private canvas: HTMLCanvasElement | null = null

  constructor(config: WatchmanConfig) {
    this.config = config
  }

  setCanvas(canvas: HTMLCanvasElement) {
    this.canvas = canvas
  }

  processFrame(currentFrame: ImageData): void {
    if (!this.lastFrame) {
      this.lastFrame = currentFrame
      return
    }

    const result = detectMotion(this.lastFrame, currentFrame)

    if (result.detected && result.level >= this.config.motionThreshold) {
      if (!this.isTracking) {
        this.motionStartTime = Date.now()
        this.peakMotionLevel = result.level
        this.peakFrame = this.cloneImageData(currentFrame)
        this.isTracking = true
      } else {
        if (result.level > this.peakMotionLevel) {
          this.peakMotionLevel = result.level
          this.peakFrame = this.cloneImageData(currentFrame)
        }
      }
    } else {
      if (this.isTracking) {
        const duration = Date.now() - (this.motionStartTime || 0)
        
        if (duration >= this.config.persistenceDurationMs) {
          this.createMotionCandidate()
        }
        
        this.resetTracking()
      }
    }

    this.lastFrame = currentFrame
  }

  private createMotionCandidate(): void {
    if (!this.peakFrame || !this.canvas || this.motionStartTime === null) {
      return
    }

    const frameDataUrl = this.imageDataToDataUrl(this.peakFrame)
    const duration = Date.now() - this.motionStartTime

    const candidate: MotionEventCandidate = {
      id: `motion-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(this.motionStartTime),
      peakFrame: frameDataUrl,
      peakMotionLevel: this.peakMotionLevel,
      duration: duration
    }

    this.config.onMotionCandidate(candidate)
  }

  private resetTracking(): void {
    this.motionStartTime = null
    this.peakMotionLevel = 0
    this.peakFrame = null
    this.isTracking = false
  }

  private cloneImageData(imageData: ImageData): ImageData {
    const newImageData = new ImageData(imageData.width, imageData.height)
    newImageData.data.set(imageData.data)
    return newImageData
  }

  private imageDataToDataUrl(imageData: ImageData): string {
    if (!this.canvas) {
      return ''
    }

    const tempCanvas = document.createElement('canvas')
    tempCanvas.width = imageData.width
    tempCanvas.height = imageData.height
    const ctx = tempCanvas.getContext('2d')
    
    if (!ctx) {
      return ''
    }

    ctx.putImageData(imageData, 0, 0)
    return tempCanvas.toDataURL('image/jpeg', 0.9)
  }

  reset(): void {
    this.resetTracking()
    this.lastFrame = null
  }
}

