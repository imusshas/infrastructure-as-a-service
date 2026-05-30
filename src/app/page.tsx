import { Suspense } from 'react'

import { getAppStatus, getCacheFiles, getSystemLimits } from '@/dal'

const System = async () => {
  const limits = await getSystemLimits()
  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-bitter text-2xl font-medium">System Information</h1>
      <p>CPU(s): {limits.cpus}</p>
      <p>Max RAM: {limits.maxRam} MB</p>
      <p>Disk Limit: {limits.diskLimit} GB</p>
      <p>DISK_MINIMUM: {limits.DISK_MINIMUM} GB</p>
      <p>RAM_MINIMUM: {limits.RAM_MINIMUM} MB</p>
      <p>CPU_MINIMUM: {limits.CPU_MINIMUM}</p>
      <p>Has Enough Space: {limits.hasEnoughSpace ? 'Yes' : 'No'}</p>
      <p>Has Enough RAM: {limits.hasEnoughRam ? 'Yes' : 'No'}</p>
      <p>Has Enough CPU: {limits.hasEnoughCpu ? 'Yes' : 'No'}</p>
      <p>
        Hardware Capable: {limits.isHardwareCapable ? 'Yes' : 'No'}&nbsp;
        (Requires at least {limits.DISK_MINIMUM} GB disk space,&nbsp;
        {limits.RAM_MINIMUM} MB RAM, and {limits.CPU_MINIMUM} CPU core(s))
      </p>
    </div>
  )
}

const AppStatus = async () => {
  const { vmState, message, progress, isProcessing } = await getAppStatus()
  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-bitter text-2xl font-medium">App Status</h1>
      <p>VM State: {vmState}</p>
      <p>Message: {message}</p>
      <p>Progress: {progress}%</p>
      <p>Is Processing: {isProcessing ? 'Yes' : 'No'}</p>
    </div>
  )
}

const CacheFiles = async () => {
  const files = await getCacheFiles()

  if (files.length === 0) {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="font-bitter text-2xl font-medium">Cache Files</h1>
        <p className="text-accent text-center">No cache file found.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-bitter text-2xl font-medium">Cache Files</h1>
      <ul>
        {files.map((file) => (
          <li key={file.name}>
            {file.name} - {file.sizeMb} MB
          </li>
        ))}
      </ul>
    </div>
  )
}

const Home = () => {
  return (
    <section className="flex flex-col gap-12">
      <h1 className="text-info">Infrastructure as a Service (IaaS)</h1>
      <section className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
        <article className="border-border rounded-lg border p-6 shadow-md">
          <Suspense fallback={<div>Loading system information...</div>}>
            <System />
          </Suspense>
        </article>

        <article className="border-border rounded-lg border p-6 shadow-md">
          <Suspense fallback={<div>Loading app status...</div>}>
            <AppStatus />
          </Suspense>
        </article>

        <article className="border-border rounded-lg border p-6 shadow-md">
          <Suspense fallback={<div>Loading cache files...</div>}>
            <CacheFiles />
          </Suspense>
        </article>
      </section>
    </section>
  )
}

export default Home
