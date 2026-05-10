import type { Metadata } from 'next'
import './globals.css'
import { ToastContainer } from '@/lib/toast'

export const metadata: Metadata = {
  title: 'Real-Time Multi-Modal Video Intelligence',
  description: 'Production SaaS video intelligence system',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        {children}
        <ToastContainer />
      </body>
    </html>
  )
}


