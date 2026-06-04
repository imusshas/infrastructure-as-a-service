import NextLink, { LinkProps as NextLinkProps } from 'next/link'
import { AnchorHTMLAttributes } from 'react'

export type LinkVariant = 'default' | 'muted' | 'destructive' | 'nav' | 'button'

type BaseLinkProps = {
  variant?: LinkVariant
  isActive?: boolean
} & NextLinkProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof NextLinkProps>

type TextLinkProps = BaseLinkProps & {
  size?: 'default'
  shape?: 'default'
  'aria-label'?: string
}

type IconLinkProps = BaseLinkProps & {
  size: 'icon'
  shape?: 'default' | 'rounded'
  'aria-label': string
}

export type LinkProps = TextLinkProps | IconLinkProps

export const Link = ({
  variant = 'default',
  size = 'default',
  shape = 'default',
  isActive = false,
  className = '',
  'aria-disabled': ariaDisabled,
  children,
  ...props
}: LinkProps) => {
  if (variant === 'button') {
    return (
      <NextLink
        className={className}
        {...props}>
        {children}
      </NextLink>
    )
  }

  const baseStyles =
    'inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring aria-disabled:opacity-50 aria-disabled:pointer-events-none'

  const isDisabled = ariaDisabled === true || ariaDisabled === 'true'

  const sizeStyles = size === 'icon' ? 'h-10 w-10 shrink-0' : ''
  const shapeStyles = shape === 'rounded' ? 'rounded-full' : 'rounded-sm'

  const variants: Record<Exclude<LinkVariant, 'button'>, string> = {
    default:
      'text-primary hover:text-primary-emphasis hover:underline underline-offset-4',
    muted: 'text-foreground-secondary hover:text-foreground',
    destructive:
      'text-destructive hover:text-destructive-emphasis hover:underline underline-offset-4',
    nav: isActive
      ? `font-semibold text-primary bg-surface-raised ${
          size !== 'icon' ? 'px-3 py-2' : ''
        }`
      : `font-medium text-foreground-secondary hover:text-primary hover:bg-surface-raised ${
          size !== 'icon' ? 'px-3 py-2' : ''
        }`,
  }

  return (
    <NextLink
      className={`${baseStyles} ${sizeStyles} ${shapeStyles} ${variants[variant]} ${className}`}
      aria-disabled={isDisabled ? 'true' : undefined}
      tabIndex={isDisabled ? -1 : undefined}
      onClick={(e) => {
        if (isDisabled) {
          e.preventDefault()
        }
        if (props.onClick) {
          props.onClick(e)
        }
      }}
      {...props}>
      {children}
    </NextLink>
  )
}
