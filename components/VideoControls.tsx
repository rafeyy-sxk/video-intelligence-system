'use client'

type MonitoringState = 'idle' | 'monitoring' | 'alert' | 'paused'

interface VideoControlsProps {
  state: MonitoringState
  onStart: () => void
  onPause: () => void
  onResume: () => void
}

export default function VideoControls({ state, onStart, onPause, onResume }: VideoControlsProps) {
  if (state === 'idle') {
    return (
      <button
        onClick={onStart}
        className="btn-primary"
      >
        <span className="flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Start Monitoring
        </span>
      </button>
    )
  }

  if (state === 'monitoring' || state === 'alert') {
    return (
      <button
        onClick={onPause}
        className="px-6 py-3 rounded-xl font-semibold text-sm bg-gradient-to-r from-amber-500/90 to-amber-600 text-white border border-amber-500/30 shadow-lg hover:shadow-[0_0_25px_rgba(245,158,11,0.4)] transition-all duration-200 ease-out hover:scale-[1.02] active:scale-[0.98]"
      >
        <span className="flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Pause Monitoring
        </span>
      </button>
    )
  }

  if (state === 'paused') {
    return (
      <button
        onClick={onResume}
        className="btn-primary"
      >
        <span className="flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Resume Monitoring
        </span>
      </button>
    )
  }

  return null
}
