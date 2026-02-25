import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Sherlock - AI Incident Commander',
  description: 'AI-powered root cause analysis for production incidents',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
