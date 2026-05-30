import { Suspense } from 'react'

import { DashboardClient } from '@/app/dashboard-client'
import { getSystemLimits } from '@/dal'

const DashboardLoader = async () => {
  const limits = await getSystemLimits()
  return <DashboardClient limits={limits} />
}

const Home = () => {
  return (
    <Suspense fallback={<div>Loading IaaS Dashboard...</div>}>
      <DashboardLoader />
    </Suspense>
  )
}

export default Home
