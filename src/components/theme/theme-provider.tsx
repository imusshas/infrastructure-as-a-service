'use client'

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
} from 'react'

type Theme = 'light' | 'dark' | 'system'

type ThemeContextType = {
  theme: Theme
  setTheme: (theme: Theme) => void
  isDark: boolean
}

const ThemeContext = createContext<ThemeContextType | null>(null)

export const THEME_SCRIPT = `
  try {
    var t = localStorage.getItem('theme') || 'system';
    var dark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    var resolved = dark ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.style.colorScheme = resolved;
  } catch (e) {}
`

// --- 1. System Theme Store ---
const subscribeToSystem = (callback: () => void) => {
  if (typeof window === 'undefined') {
    return () => {
      return
    }
  }
  const mql = window.matchMedia('(prefers-color-scheme: dark)')
  mql.addEventListener('change', callback)
  return () => mql.removeEventListener('change', callback)
}

const getSystemSnapshot = (): boolean => {
  if (typeof window === 'undefined') {
    return false
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

// --- 2. LocalStorage Theme Store ---
const subscribeToTheme = (callback: () => void) => {
  if (typeof window === 'undefined') {
    return () => {
      return
    }
  }
  const handleStorage = (e: StorageEvent) => {
    if (e.key === 'theme') {
      callback()
    }
  }
  window.addEventListener('storage', handleStorage) // Listens to other tabs
  window.addEventListener('local-theme-change', callback) // Listens to this tab
  return () => {
    window.removeEventListener('storage', handleStorage)
    window.removeEventListener('local-theme-change', callback)
  }
}

const getThemeSnapshot = (): Theme => {
  if (typeof window === 'undefined') {
    return 'system' as Theme
  }
  return (localStorage.getItem('theme') as Theme) || 'system'
}

export const ThemeProvider = ({
  children,
  initialTheme,
}: {
  children: React.ReactNode
  initialTheme: Theme
}) => {
  const channel = useRef<BroadcastChannel | null>(null)

  // 3. React now reads both values safely without useState or useEffect
  const systemPrefersDark = useSyncExternalStore(
    subscribeToSystem,
    getSystemSnapshot,
    () => false,
  )
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    () => initialTheme,
  )

  const isDark = theme === 'system' ? systemPrefersDark : theme === 'dark'

  const updateDOM = (resolvedIsDark: boolean) => {
    if (typeof window === 'undefined') {
      return
    }
    const root = window.document.documentElement
    const resolved = resolvedIsDark ? 'dark' : 'light'
    root.setAttribute('data-theme', resolved)
    root.style.colorScheme = resolved
  }

  // 4. Skip the first render so React doesn't overwrite the inline script
  useEffect(() => {
    updateDOM(isDark)
  }, [isDark])

  useEffect(() => {
    channel.current = new BroadcastChannel('theme-sync')
    channel.current.onmessage = (e: MessageEvent<Theme>) => {
      localStorage.setItem('theme', e.data)
      window.dispatchEvent(new Event('local-theme-change'))
    }
    return () => {
      channel.current?.close()
      channel.current = null
    }
  }, [])

  const setTheme = (newTheme: Theme) => {
    // Save to storage and trigger the event our Store is listening to
    localStorage.setItem('theme', newTheme)
    window.dispatchEvent(new Event('local-theme-change'))
    channel.current?.postMessage(newTheme)

    // Optimistically update the DOM immediately
    const newIsDark =
      newTheme === 'system' ? getSystemSnapshot() : newTheme === 'dark'
    updateDOM(newIsDark)
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme, isDark }}>
      <script
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }}
      />
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}
