import { ButtonHTMLAttributes } from 'react'

export type SolidVariant = 'primary' | 'secondary' | 'accent'
export type GlassVariant = 'glass' | 'glass-clear' | 'glass-prominent'
export type IntentType =
  | 'success'
  | 'warning'
  | 'error'
  | 'destructive'
  | 'info'

export type GlassIntent = IntentType | SolidVariant

export type ButtonStyleProps =
  | { variant?: SolidVariant; intent?: never; outlined?: boolean }
  | { variant?: never; intent: IntentType; outlined?: boolean }
  | { variant: GlassVariant; intent?: IntentType; outlined?: never }
  | { variant: GlassVariant; intent?: GlassIntent; outlined?: never }

export type ButtonSizeProps =
  | { size?: 'default'; shape?: 'default' | 'rounded' | 'capsule' }
  | {
      size: 'icon'
      shape?: 'default' | 'rounded' | 'circle'
      'aria-label': string
    }

export type ButtonVariantProps = ButtonStyleProps &
  ButtonSizeProps & {
    floating?: boolean
  }

export const buttonVariants = (props: ButtonVariantProps = {}) => {
  const {
    variant,
    intent,
    outlined = false,
    size = 'default',
    shape = 'default',
    floating = false,
  } = props

  const baseStyles =
    'inline-flex items-center justify-center font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 disabled:pointer-events-none overflow-hidden'

  const sizeStyles = size === 'icon' ? 'h-10 w-10 shrink-0' : 'px-4 py-2'

  let shapeStyles = 'rounded-md'
  if (shape === 'rounded') {
    shapeStyles = 'rounded-xl'
  }
  if (shape === 'capsule' || shape === 'circle') {
    shapeStyles = 'rounded-full'
  }

  const floatingStylesStr = floating
    ? 'shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 active:shadow-sm'
    : ''

  const isGlass =
    variant === 'glass' ||
    variant === 'glass-clear' ||
    variant === 'glass-prominent'

  let colorStylesStr = ''

  if (isGlass) {
    const glassBase = {
      glass: 'glass hover:brightness-110',
      'glass-clear': 'glass-clear hover:bg-fill-secondary',
      'glass-prominent': 'glass-prominent hover:brightness-110',
    }[variant as GlassVariant]

    const intentAddon = intent
      ? `text-${intent} border-${intent}`
      : 'text-foreground'
    colorStylesStr = `${glassBase} ${intentAddon}`
  } else {
    const colorKey = (intent || variant || 'primary') as
      | SolidVariant
      | IntentType

    const colorMap: Record<
      SolidVariant | IntentType,
      { solid: string; outlined: string }
    > = {
      primary: {
        solid:
          'bg-primary text-primary-fg hover:bg-primary-emphasis border border-transparent',
        outlined:
          'bg-transparent text-primary border border-primary hover:bg-primary-muted',
      },
      secondary: {
        solid:
          'bg-secondary text-secondary-fg hover:bg-secondary-emphasis border border-transparent',
        outlined:
          'bg-transparent text-secondary border border-secondary hover:bg-secondary-muted',
      },
      accent: {
        solid:
          'bg-accent text-accent-fg hover:bg-accent-emphasis border border-transparent',
        outlined:
          'bg-transparent text-accent border border-accent hover:bg-accent-muted',
      },
      success: {
        solid:
          'bg-success text-success-fg hover:bg-success-emphasis border border-transparent',
        outlined:
          'bg-transparent text-success border border-success hover:bg-success-muted',
      },
      warning: {
        solid:
          'bg-warning text-warning-fg hover:bg-warning-emphasis border border-transparent',
        outlined:
          'bg-transparent text-warning border border-warning hover:bg-warning-muted',
      },
      error: {
        solid:
          'bg-error text-error-fg hover:bg-error-emphasis border border-transparent',
        outlined:
          'bg-transparent text-error border border-error hover:bg-error-muted',
      },
      destructive: {
        solid:
          'bg-destructive text-destructive-fg hover:bg-destructive-emphasis border border-transparent',
        outlined:
          'bg-transparent text-destructive border border-destructive hover:bg-destructive-muted',
      },
      info: {
        solid:
          'bg-info text-info-fg hover:bg-info-emphasis border border-transparent',
        outlined:
          'bg-transparent text-info border border-info hover:bg-info-muted',
      },
    }

    colorStylesStr = colorMap[colorKey][outlined ? 'outlined' : 'solid']
  }

  return [
    baseStyles,
    sizeStyles,
    shapeStyles,
    colorStylesStr,
    floatingStylesStr,
  ]
    .filter(Boolean)
    .join(' ')
}

export type ButtonProps = ButtonVariantProps &
  ButtonHTMLAttributes<HTMLButtonElement>

export const Button = ({ className = '', children, ...props }: ButtonProps) => {
  const { variant, intent, outlined, size, shape, floating, ...htmlProps } =
    props

  return (
    <button
      className={`${buttonVariants(props)} ${className}`.trim()}
      {...htmlProps}>
      {children}
    </button>
  )
}
