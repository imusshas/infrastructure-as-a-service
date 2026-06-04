import { redirect } from 'next/navigation'
import { Suspense } from 'react'

import { LoginForm } from '@/app/login/form'
import { LoginFormSkeleton } from '@/app/login/form-skeleton'
import { verifyAuth } from '@/dal/session'

const LoginLoader = async () => {
  // Check the session securely on the server
  const session = await verifyAuth()
  if (session !== undefined && session !== null) {
    redirect('/')
  }

  return <LoginForm />
}

const LoginPage = () => {
  return (
    <Suspense fallback={<LoginFormSkeleton />}>
      <LoginLoader />
    </Suspense>
  )
}

export default LoginPage
