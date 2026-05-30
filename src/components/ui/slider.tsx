import { forwardRef, InputHTMLAttributes } from 'react'

export type SliderProps = {
  intent?: 'primary' | 'success' | 'warning' | 'error' | 'info'
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>

export const Slider = forwardRef<HTMLInputElement, SliderProps>(
  ({ className = '', intent = 'info', ...props }, ref) => {
    // Map the intent to the CSS variables defined in globals.css
    const intentColor = {
      primary: 'var(--color-primary)',
      success: 'var(--color-success)',
      warning: 'var(--color-warning)',
      error: 'var(--color-error)',
      info: 'var(--color-info)',
    }[intent]

    return (
      <input
        type="range"
        ref={ref}
        className={`bg-surface-inset h-2 w-full cursor-pointer appearance-none rounded-lg disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
        style={{ accentColor: intentColor }}
        {...props}
      />
    )
  },
)

Slider.displayName = 'Slider'
