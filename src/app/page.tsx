import { redirect } from 'next/navigation'
import { Suspense } from 'react'

import { DashboardClient } from '@/app/dashboard-client'
import { DashboardSkeleton } from '@/app/dashboard-skeleton'
import { getSystemLimits } from '@/dal/compute'
import { verifyAuth } from '@/dal/session'

const DashboardLoader = async () => {
  const session = await verifyAuth()
  if (!session) {
    redirect('/login')
  }

  const limits = await getSystemLimits()
  return <DashboardClient limits={limits} />
}

const Home = () => {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardLoader />
    </Suspense>
  )
}

export default Home
