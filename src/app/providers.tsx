import { ThemeProvider } from '@/components/theme/theme-provider'
import { ProcessingProvider } from '@/contexts/processing-context'

export const Providers = ({
  theme,
  children,
}: {
  children: React.ReactNode
  theme: 'light' | 'dark' | 'system'
}) => {
  return (
    <>
      <ThemeProvider initialTheme={theme}>
        <ProcessingProvider>{children}</ProcessingProvider>
      </ThemeProvider>
    </>
  )
}
