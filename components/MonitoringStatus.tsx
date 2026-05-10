'use client'

type MonitoringState = 'idle' | 'monitoring' | 'alert' | 'paused'

interface MonitoringStatusProps {
  state: MonitoringState
}

export default function MonitoringStatus({ state }: MonitoringStatusProps) {
  const getStatusConfig = () => {
    switch (state) {
      case 'idle':
        return {
          label: 'Idle',
          color: 'text-text-muted',
          bgColor: 'bg-slate-800/50',
          borderColor: 'border-slate-700/50',
          icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          ),
          indicator: 'bg-slate-500'
        }
      case 'monitoring':
        return {
          label: 'Monitoring',
          color: 'text-cyan-400',
          bgColor: 'bg-cyan-500/10',
          borderColor: 'border-cyan-500/30',
          icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ),
          indicator: 'bg-cyan-400 animate-pulse-slow'
        }
      case 'alert':
        return {
          label: 'Alert',
          color: 'text-red-400',
          bgColor: 'bg-red-950/30',
          borderColor: 'border-red-500/50',
          icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          ),
          indicator: 'bg-red-400 animate-pulse'
        }
      case 'paused':
        return {
          label: 'Paused',
          color: 'text-amber-400',
          bgColor: 'bg-amber-950/30',
          borderColor: 'border-amber-500/50',
          icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ),
          indicator: 'bg-amber-400'
        }
    }
  }

  const config = getStatusConfig()

  return (
    <div className={`flex items-center gap-3 px-5 py-3 rounded-xl border backdrop-blur-md ${config.bgColor} ${config.borderColor} ${config.color} transition-all duration-300 ease-out hover:shadow-lg hover-lift`}>
      <div className={`h-2.5 w-2.5 rounded-full ${config.indicator} shadow-lg`}></div>
      <div className={config.color}>
        {config.icon}
      </div>
      <div>
        <div className="text-xs text-text-muted/80 uppercase tracking-wider font-medium">System Status</div>
        <div className={`text-sm font-semibold ${config.color}`}>{config.label}</div>
      </div>
    </div>
  )
}
