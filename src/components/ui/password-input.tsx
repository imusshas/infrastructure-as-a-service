'use client'

import { forwardRef, useState } from 'react'

import {
  Input,
  InputProps,
  BaseInputProps,
  InputVariantProps,
} from '@/components/ui/input'

// 1. Rebuild the type by safely omitting 'type' from the base HTML props,
// and then merging it back with your strict styling union.
export type PasswordInputProps = Omit<BaseInputProps, 'type'> &
  InputVariantProps

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className = '', ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false)

    const toggleVisibility = () => {
      setShowPassword((prev) => !prev)
    }

    return (
      <div className="relative w-full min-w-0">
        <Input
          // 2. Cast the spread props back to InputProps to satisfy the compiler
          {...(props as InputProps)}
          ref={ref}
          type={showPassword ? 'text' : 'password'}
          className={`pr-10 ${className}`}
        />
        <button
          type="button"
          onClick={toggleVisibility}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          className="text-foreground-secondary hover:text-foreground absolute top-1/2 right-3 flex -translate-y-1/2 items-center justify-center focus:outline-none">
          {showPassword ? (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round">
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
              <line
                x1="1"
                y1="1"
                x2="23"
                y2="23"
              />
            </svg>
          ) : (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle
                cx="12"
                cy="12"
                r="3"
              />
            </svg>
          )}
        </button>
      </div>
    )
  },
)

PasswordInput.displayName = 'PasswordInput'
