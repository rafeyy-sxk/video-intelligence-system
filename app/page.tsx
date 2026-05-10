import DashboardLayout from '@/components/DashboardLayout'
import VideoIntelligence from '@/components/VideoIntelligence'
import AuthGuard from '@/components/AuthGuard'

export default function Home() {
  return (
    <AuthGuard>
      <DashboardLayout>
        <VideoIntelligence />
      </DashboardLayout>
    </AuthGuard>
  )
}


