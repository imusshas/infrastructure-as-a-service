'use client'

import { useSyncExternalStore, Dispatch, SetStateAction } from 'react'

import {
  launchInstance,
  startInstance,
  stopInstance,
  terminateInstance,
} from '@/actions'
import { CacheManager } from '@/components/dashboard/cache-manager'
import { InstanceTable } from '@/components/dashboard/instance-table'
import { LaunchDrawer } from '@/components/dashboard/launch-drawer'
import { SystemLimits, InstanceData } from '@/components/dashboard/types'

type OrchestratorState = {
  instances: InstanceData[]
  limits: SystemLimits | null
}

let sseState: OrchestratorState = { instances: [], limits: null }

const subscribeToSSE = (callback: () => void) => {
  const eventSource = new EventSource('/api/events')

  eventSource.onmessage = (event) => {
    sseState = JSON.parse(event.data)
    callback()
  }

  eventSource.onerror = () => {
    callback()
  }

  return () => eventSource.close()
}

const getSSESnapshot = () => sseState
const getServerSSESnapshot = () => sseState

const usePersistentState = <T,>(
  key: string,
  initialValue: T,
): [T, Dispatch<SetStateAction<T>>] => {
  const subscribe = (callback: () => void) => {
    window.addEventListener('storage', callback)
    window.addEventListener(`local-storage-${key}`, callback)
    return () => {
      window.removeEventListener('storage', callback)
      window.removeEventListener(`local-storage-${key}`, callback)
    }
  }

  const getSnapshot = () =>
    localStorage.getItem(key) ?? JSON.stringify(initialValue)
  const getServerSnapshot = () => JSON.stringify(initialValue)

  const storeValue = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  )

  const setValue = (val: SetStateAction<T>) => {
    const current = JSON.parse(
      localStorage.getItem(key) ?? JSON.stringify(initialValue),
    )
    const newValue =
      typeof val === 'function' ? (val as (prevState: T) => T)(current) : val

    localStorage.setItem(key, JSON.stringify(newValue))
    window.dispatchEvent(new Event(`local-storage-${key}`))
    window.dispatchEvent(new Event('storage'))
  }

  return [JSON.parse(storeValue), setValue]
}

export const DashboardClient = ({
  limits: initialLimits,
}: {
  limits: SystemLimits
}) => {
  const [os, setOs] = usePersistentState('iaas_os', 'Ubuntu 24.04 LTS')
  const [ram, setRam] = usePersistentState('iaas_ram', 2048)
  const [cpu, setCpu] = usePersistentState('iaas_cpu', 2)
  const [disk, setDisk] = usePersistentState(
    'iaas_disk',
    initialLimits.DISK_MINIMUM,
  )

  const { instances, limits: dynamicLimits } = useSyncExternalStore(
    subscribeToSSE,
    getSSESnapshot,
    getServerSSESnapshot,
  )

  const activeLimits = dynamicLimits ?? initialLimits

  const safeRam = Math.min(
    Math.max(ram, activeLimits.RAM_MINIMUM),
    activeLimits.maxRam,
  )
  const safeCpu = Math.min(
    Math.max(cpu, activeLimits.CPU_MINIMUM),
    activeLimits.cpus,
  )
  const safeDisk = Math.min(
    Math.max(disk, activeLimits.DISK_MINIMUM),
    activeLimits.diskLimit,
  )

  const handleLaunch = async () => {
    await launchInstance(os, safeCpu, safeRam, safeDisk)
  }

  const handleStart = async (id: string) => {
    await startInstance(id)
  }

  const handleStop = async (id: string) => {
    await stopInstance(id)
  }

  const handleTerminate = async (id: string) => {
    await terminateInstance(id)
  }

  const isHardwareIncapable = !activeLimits.isHardwareCapable

  // The global mutex lock. If any instance is busy, lock the dashboard UI.
  const isGlobalProcessing = instances.some((inst) => inst.isProcessing)

  return (
    <section
      aria-labelledby="dashboard-title"
      className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <div className="flex w-full flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2
            id="dashboard-title"
            className="font-bitter text-foreground text-2xl font-bold tracking-tight">
            Elastic Compute (EC2)
          </h2>
          <p className="text-foreground-secondary text-sm">
            Manage your local virtual machines.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <CacheManager disabled={isGlobalProcessing} />
          <LaunchDrawer
            limits={activeLimits}
            os={os}
            setOs={setOs}
            safeRam={safeRam}
            setRam={setRam}
            safeCpu={safeCpu}
            setCpu={setCpu}
            safeDisk={safeDisk}
            setDisk={setDisk}
            onLaunch={handleLaunch}
            isHardwareIncapable={isHardwareIncapable}
            isGlobalProcessing={isGlobalProcessing}
          />
        </div>
      </div>

      <InstanceTable
        instances={instances}
        isGlobalProcessing={isGlobalProcessing}
        onStart={handleStart}
        onStop={handleStop}
        onTerminate={handleTerminate}
      />
    </section>
  )
}
