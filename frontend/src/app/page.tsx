'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function Home() {
  const router = useRouter()

  useEffect(() => {
    router.replace('/investigate')
  }, [router])

  return (
    <div className="h-screen flex items-center justify-center bg-background text-textSecondary">
      Redirecting...
    </div>
  )
}
