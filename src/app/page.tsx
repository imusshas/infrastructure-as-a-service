import { Suspense } from 'react'

import { DashboardClient } from '@/app/dashboard-client'
import { DashboardSkeleton } from '@/app/dashboard-skeleton'
import { getSystemLimits } from '@/dal'

const DashboardLoader = async () => {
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
