'use client'

import { useTheme } from '@/components/theme/theme-provider'
import { Button } from '@/components/ui/button'

type Theme = 'light' | 'system' | 'dark'
const THEMES: Theme[] = ['light', 'system', 'dark']

const icons: Record<Theme, React.ReactNode> = {
  light: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 md:h-4.5 md:w-4.5">
      <circle
        cx="12"
        cy="12"
        r="5"
      />
      <line
        x1="12"
        y1="1"
        x2="12"
        y2="3"
      />
      <line
        x1="12"
        y1="21"
        x2="12"
        y2="23"
      />
      <line
        x1="4.22"
        y1="4.22"
        x2="5.64"
        y2="5.64"
      />
      <line
        x1="18.36"
        y1="18.36"
        x2="19.78"
        y2="19.78"
      />
      <line
        x1="1"
        y1="12"
        x2="3"
        y2="12"
      />
      <line
        x1="21"
        y1="12"
        x2="23"
        y2="12"
      />
      <line
        x1="4.22"
        y1="19.78"
        x2="5.64"
        y2="18.36"
      />
      <line
        x1="18.36"
        y1="5.64"
        x2="19.78"
        y2="4.22"
      />
    </svg>
  ),
  system: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 md:h-4.5 md:w-4.5">
      <rect
        x="2"
        y="3"
        width="20"
        height="14"
        rx="2"
        ry="2"
      />
      <line
        x1="8"
        y1="21"
        x2="16"
        y2="21"
      />
      <line
        x1="12"
        y1="17"
        x2="12"
        y2="21"
      />
    </svg>
  ),
  dark: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 md:h-4.5 md:w-4.5">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  ),
}

export const ThemeToggle = () => {
  const { theme, setTheme } = useTheme()

  const cycleTheme = () => {
    const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]
    setTheme(next)
  }

  return (
    <>
      <Button
        title="Change Theme"
        variant="glass-prominent"
        size="icon"
        shape="circle"
        onClick={cycleTheme}
        aria-label={`Switch theme`}
        className="lg:hidden">
        {icons[theme]}
      </Button>
      <div className="border-border bg-surface-raised hidden w-fit items-center gap-1 rounded-full border p-1 lg:inline-flex">
        {THEMES.map((value) => (
          <span
            key={value}
            className="">
            <Button
              title="Change Theme"
              variant={theme === value ? 'glass-prominent' : 'glass-clear'}
              size="icon"
              shape="circle"
              onClick={() => setTheme(value)}
              aria-label={`${value} theme`}>
              {icons[value]}
            </Button>
          </span>
        ))}
      </div>
    </>
  )
}
