import {
  forwardRef,
  InputHTMLAttributes,
  ChangeEventHandler,
  FocusEventHandler,
  ClipboardEventHandler,
  HTMLInputAutoCompleteAttribute,
} from 'react'

export type SolidVariant = 'primary' | 'secondary' | 'accent'
export type GlassVariant = 'glass' | 'glass-clear' | 'glass-prominent'
export type NakedVariant = 'naked'
export type IntentType =
  | 'success'
  | 'warning'
  | 'error'
  | 'destructive'
  | 'info'

export type GlassIntent = IntentType | SolidVariant

export type InputStyleProps =
  | { variant?: SolidVariant; intent?: never; outlined?: boolean }
  | { variant?: never; intent: IntentType; outlined?: boolean }
  | { variant: GlassVariant; intent?: IntentType; outlined?: never }
  | { variant: GlassVariant; intent?: GlassIntent; outlined?: never }
  | { variant: NakedVariant; intent?: never; outlined?: never }

export type InputShapeProps = {
  shape?: 'default' | 'rounded' | 'capsule'
}

export type InputVariantProps = InputStyleProps &
  InputShapeProps & {
    error?: boolean
  }

export const inputVariants = (props: InputVariantProps = {}) => {
  const { variant, intent, outlined = true, shape = 'default', error } = props

  // FIX: Added min-w-0 to allow shrinking below default browser input size
  if (variant === 'naked') {
    return 'flex min-w-0 w-full bg-transparent text-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-foreground-placeholder focus:outline-none disabled:cursor-not-allowed disabled:opacity-50'
  }

  const activeIntent = error !== undefined && error !== false ? 'error' : intent

  // FIX: Added min-w-0 here as well
  const baseStyles =
    'flex min-w-0 h-10 w-full justify-start text-start font-normal cursor-text px-3 py-2 text-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-foreground-placeholder focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50'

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

export type ValidInputType =
  | 'text'
  | 'email'
  | 'password'
  | 'url'
  | 'tel'
  | 'search'
  | 'number'

export type HTMLInputProps = InputHTMLAttributes<HTMLInputElement>

export type BaseInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  | 'type'
  | 'id'
  | 'name'
  | 'required'
  | 'autoComplete'
  | 'onBlur'
  | 'onPaste'
  | 'onChange'
  | 'aria-label'
> & {
  type: ValidInputType
  name: string
  required: boolean
  autoComplete: HTMLInputAutoCompleteAttribute
  error: boolean
  id: string
  onBlur: FocusEventHandler<HTMLInputElement>
  onPaste: ClipboardEventHandler<HTMLInputElement>
  onChange: ChangeEventHandler<HTMLInputElement>
  'aria-label': string
}

export type InputProps = BaseInputProps & InputVariantProps

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', id, ...props }, ref) => {
    const {
      variant,
      intent,
      outlined,
      shape,
      error,
      type = 'text',
      name,
      required,
      autoComplete,
      onBlur,
      onPaste,
      onChange,
      'aria-label': ariaLabel,
      ...htmlProps
    } = props

    return (
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        onBlur={onBlur}
        onPaste={onPaste}
        onChange={onChange}
        aria-label={ariaLabel}
        aria-invalid={error !== false ? 'true' : undefined}
        aria-required={required !== false ? 'true' : undefined}
        ref={ref}
        className={`${inputVariants(props)} ${className}`
          .replace(/\s+/g, ' ')
          .trim()}
        {...htmlProps}
      />
    )
  },
)

Input.displayName = 'Input'
