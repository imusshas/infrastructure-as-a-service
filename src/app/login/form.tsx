'use client'

import { useRouter } from 'next/navigation'
import { useState, startTransition } from 'react'

import { login } from '@/actions/auth'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Link } from '@/components/ui/link'
import { PasswordInput } from '@/components/ui/password-input'
import { authCredentialsSchema } from '@/schema/auth'

export const LoginForm = () => {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const safeUsername = username ?? ''
  const safePassword = password ?? ''

  const validationResult = authCredentialsSchema.safeParse({
    username: safeUsername,
    password: safePassword,
  })

  const isFormValid = validationResult.success
  const formErrors = validationResult.success
    ? {}
    : validationResult.error.flatten().fieldErrors

  const isSubmitDisabled = isLoading || !isFormValid

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!isFormValid) {
      return
    }

    setError('')
    setIsLoading(true)

    startTransition(async () => {
      const result = await login(safeUsername, safePassword)

      if (result?.error !== undefined && result?.error !== null) {
        setError(result.error)
        setIsLoading(false)
      } else {
        router.push('/')
      }
    })
  }

  return (
    <Card className="glass-prominent mx-auto mt-20 w-full max-w-sm rounded-2xl p-8 shadow-xl">
      <h2 className="font-bitter text-foreground mb-6 text-center text-2xl font-bold">
        Welcome Back
      </h2>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4">
        <div>
          <label className="text-foreground mb-1.5 block text-sm font-medium">
            Username
          </label>
          <Input
            id="username"
            name="username"
            type="text"
            aria-label="Username"
            autoComplete="username"
            error={!!formErrors.username}
            value={safeUsername}
            onChange={(e) => setUsername(e.target.value)}
            onPaste={(e) => setUsername(e.currentTarget.value)}
            onBlur={() => {
              return
            }}
            required={true}
            placeholder="e.g. admin"
            shape="capsule"
            disabled={isLoading}
          />
          {formErrors.username && (
            <p className="text-error mt-1.5 ml-3 text-xs font-medium">
              {formErrors.username[0]}
            </p>
          )}
        </div>
        <div>
          <label className="text-foreground mb-1.5 block text-sm font-medium">
            Password
          </label>
          <PasswordInput
            id="password"
            name="password"
            aria-label="Password"
            autoComplete="current-password"
            error={!!formErrors.password}
            value={safePassword}
            onChange={(e) => setPassword(e.target.value)}
            onPaste={() => {
              return
            }}
            onBlur={() => {
              return
            }}
            required={true}
            placeholder="••••••••"
            shape="capsule"
            disabled={isLoading}
          />
          {formErrors.password && (
            <p className="text-error mt-1.5 ml-3 text-xs font-medium">
              {formErrors.password[0]}
            </p>
          )}
        </div>

        {error && <p className="text-error text-sm font-medium">{error}</p>}

        <Button
          type="submit"
          variant="primary"
          shape="capsule"
          className="mt-4"
          disabled={isSubmitDisabled}>
          {isLoading ? 'Processing...' : 'Log In'}
        </Button>
      </form>

      <p className="text-foreground-secondary mt-6 text-center text-sm">
        Don&apos;t have an account? <Link href="/signup">Sign up</Link>
      </p>
    </Card>
  )
}
