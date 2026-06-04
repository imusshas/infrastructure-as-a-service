import 'server-only'
import { cookies } from 'next/headers'

import { getSession } from '@/dal/auth'

export const SESSION_DURATION = 6 * 60 * 60 * 1000 // 6 Hours in milliseconds

type SessionInfo = {
  id: string
  username: string
}

export async function verifyAuth(): Promise<SessionInfo | null> {
  const cookieStore = await cookies()
  const sessionId = cookieStore.get('iaas_session')?.value

  if (sessionId === undefined || sessionId === '' || sessionId === null) {
    return null
  }

  const session = await getSession(sessionId)

  // Check if session exists AND hasn't expired yet
  if (!session || session.expiresAt < Date.now()) {
    return null
  }

  return session
}

// Attach this to the top of every secure Compute Server Action
export async function protectAction(): Promise<SessionInfo> {
  const session = await verifyAuth()
  if (!session) {
    throw new Error('Unauthorized. Your session has expired.')
  }
  return session
}
