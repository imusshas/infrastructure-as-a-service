'server only'

import crypto from 'crypto'
import fs from 'fs'
import fsp from 'fs/promises'
import path from 'path'

// Use a hidden directory in the project root to store auth data safely
const DATA_DIR = path.join(process.cwd(), '.auth_data')
const USERS_FILE = path.join(DATA_DIR, 'users.json')
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json')

export type User = { username: string; hash: string }
export type Session = { id: string; username: string; expiresAt: number }

// Helper: Ensure files exist
const initFiles = async (): Promise<void> => {
  await fsp.mkdir(DATA_DIR, { recursive: true }).catch(() => {
    return
  })
  if (!fs.existsSync(USERS_FILE)) {
    await fsp.writeFile(USERS_FILE, '[]')
  }
  if (!fs.existsSync(SESSIONS_FILE)) {
    await fsp.writeFile(SESSIONS_FILE, '[]')
  }
}

// Scramble the password using Node.js's built-in cryptography
export const hashPassword = (password: string): string => {
  return crypto.createHash('sha256').update(password).digest('hex')
}

export const getUserByUsername = async (
  username: string,
): Promise<User | undefined> => {
  await initFiles()
  const users: User[] = JSON.parse(await fsp.readFile(USERS_FILE, 'utf-8'))
  return users.find((u) => u.username === username)
}

export const createUser = async (
  username: string,
  hash: string,
): Promise<void> => {
  await initFiles()
  const users: User[] = JSON.parse(await fsp.readFile(USERS_FILE, 'utf-8'))
  users.push({ username, hash })
  await fsp.writeFile(USERS_FILE, JSON.stringify(users, null, 2))
}

export const createSession = async (
  username: string,
  durationMs: number,
): Promise<string> => {
  await initFiles()
  const sessions: Session[] = JSON.parse(
    await fsp.readFile(SESSIONS_FILE, 'utf-8'),
  )

  // Create a random 32-character Session ID
  const sessionId = crypto.randomBytes(16).toString('hex')
  const expiresAt = Date.now() + durationMs

  sessions.push({ id: sessionId, username, expiresAt })
  await fsp.writeFile(SESSIONS_FILE, JSON.stringify(sessions, null, 2))

  return sessionId
}

export const getSession = async (
  sessionId: string,
): Promise<Session | undefined> => {
  await initFiles()
  const sessions: Session[] = JSON.parse(
    await fsp.readFile(SESSIONS_FILE, 'utf-8'),
  )
  return sessions.find((s) => s.id === sessionId)
}

export const deleteSession = async (sessionId: string): Promise<void> => {
  await initFiles()
  let sessions: Session[] = JSON.parse(
    await fsp.readFile(SESSIONS_FILE, 'utf-8'),
  )
  sessions = sessions.filter((s) => s.id !== sessionId)
  await fsp.writeFile(SESSIONS_FILE, JSON.stringify(sessions, null, 2))
}
