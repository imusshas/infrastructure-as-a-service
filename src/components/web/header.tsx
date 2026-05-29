import { ThemeToggle } from '@/components/theme/theme-toggle'

export const Header = () => {
  return (
    <header>
      <h1 className="font-semibold tracking-tighter">IaaS</h1>
      <ThemeToggle />
    </header>
  )
}
