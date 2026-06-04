'use client'

import { useRouter } from 'next/navigation'
import { useTransition, useSyncExternalStore } from 'react'

import { logout } from '@/actions/auth'
import { Button } from '@/components/ui/button'
import { useProcessing } from '@/contexts/processing-context'
import {
  subscribeToSSE,
  getSSESnapshot,
  getServerSSESnapshot,
} from '@/lib/sse-store'

export const LogoutButton = () => {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const { isMutating } = useProcessing()
  const { instances } = useSyncExternalStore(
    subscribeToSSE,
    getSSESnapshot,
    getServerSSESnapshot,
  )

  const isServerProcessing = instances.some((inst) => inst.isProcessing)
  const isDisabled = isPending || isMutating || isServerProcessing

  const handleLogout = () => {
    startTransition(async () => {
      await logout()
      router.push('/login')
    })
  }

  return (
    <Button
      intent="error"
      shape="capsule"
      onClick={handleLogout}
      disabled={isDisabled}>
      {isPending ? 'Logging out...' : 'Log out'}
    </Button>
  )
}
