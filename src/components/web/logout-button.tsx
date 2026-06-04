'use client'

import { useRouter } from 'next/navigation'
import { startTransition, useState } from 'react'

import { logout } from '@/actions/auth'
import { Button } from '@/components/ui/button'

export const LogoutButton = () => {
  const router = useRouter()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const handleLogout = () => {
    setIsLoggingOut(true)

    startTransition(async () => {
      try {
        await logout()
        router.push('/login')
      } finally {
        setIsLoggingOut(false)
      }
    })
  }

  return (
    <Button
      intent="error"
      shape="capsule"
      onClick={handleLogout}
      disabled={isLoggingOut}>
      {isLoggingOut ? 'Logging out...' : 'Log out'}
    </Button>
  )
}
