import { ThemeProvider } from '@/components/theme/theme-provider'

export const Providers = ({
  theme,
  children,
}: {
  children: React.ReactNode
  theme: 'light' | 'dark' | 'system'
}) => {
  return (
    <>
      <ThemeProvider initialTheme={theme}>{children}</ThemeProvider>
    </>
  )
}
