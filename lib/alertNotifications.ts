export class AlertNotificationManager {
  private audioContext: AudioContext | null = null
  private alertSound: AudioBuffer | null = null
  private isPlaying = false

  async initialize() {
    if (typeof window === 'undefined') return
    
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      await this.loadAlertSound()
    } catch (error) {
      console.warn('Audio context not available:', error)
    }
  }

  private async loadAlertSound() {
    if (!this.audioContext) return

    try {
      const response = await fetch('/alert-sound.mp3').catch(() => null)
      if (response) {
        const arrayBuffer = await response.arrayBuffer()
        this.alertSound = await this.audioContext.decodeAudioData(arrayBuffer)
      }
    } catch (error) {
      console.warn('Could not load alert sound file, using fallback')
    }
  }

  async playAlertSound() {
    if (this.isPlaying || !this.audioContext) return

    try {
      if (this.alertSound) {
        const source = this.audioContext.createBufferSource()
        source.buffer = this.alertSound
        source.connect(this.audioContext.destination)
        source.start(0)
        this.isPlaying = true
        source.onended = () => {
          this.isPlaying = false
        }
      } else {
        this.playFallbackSound()
      }
    } catch (error) {
      console.warn('Could not play alert sound:', error)
      this.playFallbackSound()
    }
  }

  private playFallbackSound() {
    const oscillator = this.audioContext!.createOscillator()
    const gainNode = this.audioContext!.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(this.audioContext!.destination)
    
    oscillator.frequency.value = 800
    oscillator.type = 'sine'
    
    gainNode.gain.setValueAtTime(0.3, this.audioContext!.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext!.currentTime + 0.5)
    
    oscillator.start(this.audioContext!.currentTime)
    oscillator.stop(this.audioContext!.currentTime + 0.5)
  }

  async requestNotificationPermission(): Promise<boolean> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return false
    }

    if (Notification.permission === 'granted') {
      return true
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission()
      return permission === 'granted'
    }

    return false
  }

  async showBrowserNotification(title: string, options?: NotificationOptions) {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return
    }

    const hasPermission = await this.requestNotificationPermission()
    if (!hasPermission) return

    try {
      const notification = new Notification(title, {
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: 'security-alert',
        requireInteraction: true,
        ...options
      })

      notification.onclick = () => {
        window.focus()
        notification.close()
      }

      setTimeout(() => notification.close(), 10000)
    } catch (error) {
      console.warn('Could not show notification:', error)
    }
  }

  async triggerAlert(alertData: {
    title: string
    description: string
    severity: 'low' | 'medium' | 'high'
    timestamp: Date
  }) {
    await this.playAlertSound()
    
    await this.showBrowserNotification('🚨 Security Alert', {
      body: alertData.description,
      data: alertData
    })
  }
}

export const alertNotificationManager = new AlertNotificationManager()


