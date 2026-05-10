export interface MotionResult {
  detected: boolean
  level: number
}

export interface MotionEventCandidate {
  id: string
  timestamp: Date
  peakFrame: string
  peakMotionLevel: number
  duration: number
  audioClip?: string // base64 encoded audio data URL
}

export function detectMotion(
  previousFrame: ImageData,
  currentFrame: ImageData
): MotionResult {
  if (
    previousFrame.width !== currentFrame.width ||
    previousFrame.height !== currentFrame.height
  ) {
    return { detected: false, level: 0 }
  }

  const threshold = 30
  const sensitivity = 1.0
  let diffCount = 0
  let totalDiff = 0

  const pixels = previousFrame.data.length / 4

  for (let i = 0; i < pixels; i++) {
    const idx = i * 4
    const prevR = previousFrame.data[idx]
    const prevG = previousFrame.data[idx + 1]
    const prevB = previousFrame.data[idx + 2]

    const currR = currentFrame.data[idx]
    const currG = currentFrame.data[idx + 1]
    const currB = currentFrame.data[idx + 2]

    const diffR = Math.abs(currR - prevR)
    const diffG = Math.abs(currG - prevG)
    const diffB = Math.abs(currB - prevB)

    const totalPixelDiff = diffR + diffG + diffB

    if (totalPixelDiff > threshold) {
      diffCount++
    }

    totalDiff += totalPixelDiff
  }

  const motionLevel = (diffCount / pixels) * 100
  const detected = motionLevel > sensitivity

  return {
    detected,
    level: motionLevel
  }
}


