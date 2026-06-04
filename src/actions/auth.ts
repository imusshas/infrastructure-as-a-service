'use server'

import { cookies } from 'next/headers'

import {
  getUserByUsername,
  createUser,
  hashPassword,
  createSession,
  deleteSession,
} from '@/dal/auth'
import { SESSION_DURATION } from '@/dal/session'
import { authCredentialsSchema } from '@/schema/auth'

type Response =
  | {
      error: string
      success?: undefined
    }
  | {
      error?: undefined
      success: boolean
    }

export async function signup(
  username: string,
  password: string,
): Promise<Response> {
  const parsed = authCredentialsSchema.safeParse({ username, password })
  if (!parsed.success) {
    return { error: parsed.error.message }
  }

  const safeUsername = parsed.data.username
  const safePassword = parsed.data.password

  const existingUser = await getUserByUsername(safeUsername)
  if (existingUser !== undefined && existingUser !== null) {
    return { error: 'Username already exists' }
  }

  await createUser(safeUsername, hashPassword(safePassword))

  await createSessionAndSetCookie(safeUsername)

  return { success: true }
}

export async function login(
  username: string,
  password: string,
): Promise<Response> {
  const parsed = authCredentialsSchema.safeParse({ username, password })
  if (!parsed.success) {
    return { error: parsed.error.message }
  }

  const safeUsername = parsed.data.username
  const safePassword = parsed.data.password

  const user = await getUserByUsername(safeUsername)

  if (
    user === undefined ||
    user === null ||
    user.hash !== hashPassword(safePassword)
  ) {
    return { error: 'Invalid username or password' }
  }

  await createSessionAndSetCookie(safeUsername)

  return { success: true }
}

export async function logout(): Promise<void> {
  const cookieStore = await cookies()
  const sessionId = cookieStore.get('iaas_session')?.value

  if (sessionId !== undefined && sessionId !== '' && sessionId !== null) {
    await deleteSession(sessionId)
  }

  cookieStore.delete('iaas_session')
}

const createSessionAndSetCookie = async (username: string): Promise<void> => {
  const sessionId = await createSession(username, SESSION_DURATION)

  const cookieStore = await cookies()
  cookieStore.set('iaas_session', sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_DURATION / 1000,
    path: '/',
  })
}
