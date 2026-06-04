import { redirect } from 'next/navigation'
import { Suspense } from 'react'

import { SignupForm } from '@/app/signup/form'
import { SignupFormSkeleton } from '@/app/signup/form-skeleton'
import { verifyAuth } from '@/dal/session'

const SignupLoader = async () => {
  // Check the session securely on the server
  const session = await verifyAuth()
  if (session !== undefined && session !== null) {
    redirect('/')
  }

  return <SignupForm />
}

const SignupPage = () => {
  return (
    <Suspense fallback={<SignupFormSkeleton />}>
      <SignupLoader />
    </Suspense>
  )
}

export default SignupPage
