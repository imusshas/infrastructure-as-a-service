import { Activity } from 'react'

import { ThemeToggle } from '@/components/theme/theme-toggle'
import { LogoutButton } from '@/components/web/logout-button'
import { verifyAuth } from '@/dal/session'

export const Header = async () => {
  // Talk to the server to check the secure HTTP-only cookie
  const session = await verifyAuth()
  const isLoggedIn = session !== null && session !== undefined

  return (
    <header className="flex w-full items-center justify-between px-6 py-4">
      <h1 className="font-bitter text-foreground text-2xl font-bold tracking-tighter">
        IaaS
      </h1>

      <div className="flex items-center gap-4">
        <ThemeToggle />
        {/* Dynamically render the button ONLY if the server confirms the session */}
        <Activity mode={isLoggedIn ? 'visible' : 'hidden'}>
          <LogoutButton />
        </Activity>
      </div>
    </header>
  )
}
