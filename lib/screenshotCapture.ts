export interface ScreenshotData {
  imageData: string
  timestamp: Date
  alertId?: string
}

export class ScreenshotManager {
  async captureVideoFrame(videoElement: HTMLVideoElement): Promise<string | null> {
    try {
      const canvas = document.createElement('canvas')
      canvas.width = videoElement.videoWidth || 1280
      canvas.height = videoElement.videoHeight || 720
      
      const ctx = canvas.getContext('2d')
      if (!ctx) return null

      ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height)
      
      return canvas.toDataURL('image/jpeg', 0.9)
    } catch (error) {
      console.error('Failed to capture screenshot:', error)
      return null
    }
  }

  async captureCanvas(canvas: HTMLCanvasElement): Promise<string | null> {
    try {
      return canvas.toDataURL('image/jpeg', 0.9)
    } catch (error) {
      console.error('Failed to capture canvas:', error)
      return null
    }
  }

  async saveScreenshot(imageData: string, filename?: string): Promise<void> {
    try {
      const link = document.createElement('a')
      link.download = filename || `alert-${Date.now()}.jpg`
      link.href = imageData
      link.click()
    } catch (error) {
      console.error('Failed to save screenshot:', error)
    }
  }

  async uploadScreenshotToBackend(
    imageData: string,
    alertId: string,
    authToken: string | null
  ): Promise<boolean> {
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
      
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      }
      
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`
      }

      const response = await fetch(`${API_BASE_URL}/save_alert_screenshot`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          image_base64: imageData,
          alert_id: alertId,
          timestamp: new Date().toISOString()
        })
      })

      return response.ok
    } catch (error) {
      console.error('Failed to upload screenshot:', error)
      return false
    }
  }
}

export const screenshotManager = new ScreenshotManager()


