import {
  forwardRef,
  SelectHTMLAttributes,
  ChangeEventHandler,
  FocusEventHandler,
} from 'react'

export type SolidVariant = 'primary' | 'secondary' | 'accent'
export type GlassVariant = 'glass' | 'glass-clear' | 'glass-prominent'
export type IntentType =
  | 'success'
  | 'warning'
  | 'error'
  | 'destructive'
  | 'info'
export type GlassIntent = IntentType | SolidVariant

export type SelectStyleProps =
  | { variant?: SolidVariant; intent?: never; outlined?: boolean }
  | { variant?: never; intent: IntentType; outlined?: boolean }
  | { variant: GlassVariant; intent?: IntentType; outlined?: never }
  | { variant: GlassVariant; intent?: GlassIntent; outlined?: never }

export type SelectShapeProps = {
  shape?: 'default' | 'rounded' | 'capsule'
}

export type SelectVariantProps = SelectStyleProps &
  SelectShapeProps & {
    error?: boolean
  }

export const selectVariants = (props: SelectVariantProps = {}) => {
  const { variant, intent, outlined = true, shape = 'default', error } = props

  const activeIntent = error !== undefined && error !== false ? 'error' : intent

  // FIX: Added 'min-w-0' and 'truncate' to prevent horizontal overflow on tiny screens
  const baseStyles =
    'flex h-10 w-full min-w-0 truncate appearance-none justify-start text-start font-normal cursor-pointer px-3 py-2 pr-8 text-sm transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50 bg-[url("data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20fill%3D%22none%22%20viewBox%3D%220%200%2020%2020%22%3E%3Cpath%20stroke%3D%22%236b7280%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20stroke-width%3D%221.5%22%20d%3D%22m6%208%204%204%204-4%22%2F%3E%3C%2Fsvg%3E")] bg-[length:1.25rem_1.25rem] bg-[right_0.5rem_center] bg-no-repeat'

  let shapeStyles = 'rounded-md'
  if (shape === 'rounded') {
    shapeStyles = 'rounded-xl'
  }
  if (shape === 'capsule') {
    shapeStyles = 'rounded-full'
  }

  const isGlass =
    variant === 'glass' ||
    variant === 'glass-clear' ||
    variant === 'glass-prominent'

  let colorStylesStr = ''

  if (isGlass) {
    const glassBase = {
      glass: 'glass focus:brightness-110',
      'glass-clear': 'glass-clear focus:bg-fill-secondary',
      'glass-prominent': 'glass-prominent focus:brightness-110',
    }[variant as GlassVariant]

    const intentAddon = activeIntent
      ? `text-${activeIntent} border-${activeIntent} focus:ring-${activeIntent}`
      : 'text-foreground focus:ring-focus-ring'
    colorStylesStr = `${glassBase} ${intentAddon}`
  } else {
    const colorKey = (activeIntent || variant || 'primary') as
      | SolidVariant
      | IntentType

    const colorMap: Record<
      SolidVariant | IntentType,
      { solid: string; outlined: string }
    > = {
      primary: {
        solid:
          'bg-primary text-primary-fg border border-transparent focus:ring-primary focus:border-primary',
        outlined:
          'bg-surface text-foreground border border-border focus:border-focus focus:ring-focus-ring',
      },
      secondary: {
        solid:
          'bg-secondary text-secondary-fg border border-transparent focus:ring-secondary',
        outlined:
          'bg-transparent text-secondary border border-secondary focus:ring-secondary focus:bg-secondary-muted',
      },
      accent: {
        solid:
          'bg-accent text-accent-fg border border-transparent focus:ring-accent',
        outlined:
          'bg-transparent text-accent border border-accent focus:ring-accent focus:bg-accent-muted',
      },
      success: {
        solid:
          'bg-success text-success-fg border border-transparent focus:ring-success',
        outlined:
          'bg-transparent text-success border border-success focus:ring-success focus:bg-success-muted',
      },
      warning: {
        solid:
          'bg-warning text-warning-fg border border-transparent focus:ring-warning',
        outlined:
          'bg-transparent text-warning border border-warning focus:ring-warning focus:bg-warning-muted',
      },
      error: {
        solid:
          'bg-error text-error-fg border border-transparent focus:ring-error',
        outlined:
          'bg-transparent text-error border border-error focus:ring-error focus:bg-error-muted',
      },
      destructive: {
        solid:
          'bg-destructive text-destructive-fg border border-transparent focus:ring-destructive',
        outlined:
          'bg-transparent text-destructive border border-destructive focus:ring-destructive focus:bg-destructive-muted',
      },
      info: {
        solid: 'bg-info text-info-fg border border-transparent focus:ring-info',
        outlined:
          'bg-transparent text-info border border-info focus:ring-info focus:bg-info-muted',
      },
    }

    colorStylesStr = colorMap[colorKey][outlined ? 'outlined' : 'solid']
  }

  return [baseStyles, shapeStyles, colorStylesStr].filter(Boolean).join(' ')
}

export type BaseSelectProps = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'id' | 'name' | 'required' | '' | 'onBlur' | 'onChange' | 'aria-label'
> & {
  name: string
  required: boolean
  error: boolean
  id: string
  onBlur: FocusEventHandler<HTMLSelectElement>
  onChange: ChangeEventHandler<HTMLSelectElement>
  'aria-label': string
}

export type SelectProps = BaseSelectProps & SelectVariantProps

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className = '', id, children, ...props }, ref) => {
    // We destructure these simply to remove them from htmlProps so React doesn't complain.
    // The selectVariants() function still accesses them via the original 'props' object!
    const {
      variant,
      intent,
      outlined,
      shape,
      error,
      name,
      required,
      onBlur,
      onChange,
      'aria-label': ariaLabel,
      ...htmlProps
    } = props

    return (
      <select
        id={id}
        name={name}
        required={required}
        onBlur={onBlur}
        onChange={onChange}
        aria-label={ariaLabel}
        aria-invalid={error ? 'true' : undefined}
        aria-required={required ? 'true' : undefined}
        ref={ref}
        className={`${selectVariants(props)} ${className}`
          .replace(/\s+/g, ' ')
          .trim()}
        {...htmlProps}>
        {children}
      </select>
    )
  },
)

Select.displayName = 'Select'
