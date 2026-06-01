'use client'

import { useSyncExternalStore, Dispatch, SetStateAction } from 'react'

import { launchInstance, stopInstance, terminateInstance } from '@/actions'
import { CacheManager } from '@/components/dashboard/cache-manager'
import { InstanceTable } from '@/components/dashboard/instance-table'
import { LaunchDrawer } from '@/components/dashboard/launch-drawer'
import { SystemLimits } from '@/components/dashboard/types'

let sseState = {
  vmState: 'not_created',
  message: 'Checking status...',
  progress: 0,
  isProcessing: true,
}

const subscribeToSSE = (callback: () => void) => {
  const eventSource = new EventSource('/api/events')

  eventSource.onmessage = (event) => {
    sseState = JSON.parse(event.data)
    callback()
  }

  eventSource.onerror = () => {
    sseState = {
      ...sseState,
      message: 'Disconnected from orchestrator. Reconnecting...',
    }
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

export const DashboardClient = ({ limits }: { limits: SystemLimits }) => {
  const [os, setOs] = usePersistentState('iaas_os', 'Ubuntu 24.04 LTS')
  const [ram, setRam] = usePersistentState('iaas_ram', 2048)
  const [cpu, setCpu] = usePersistentState('iaas_cpu', 2)
  const [disk, setDisk] = usePersistentState('iaas_disk', limits.DISK_MINIMUM)

  const orchestrator = useSyncExternalStore(
    subscribeToSSE,
    getSSESnapshot,
    getServerSSESnapshot,
  )

  const safeRam = Math.min(Math.max(ram, limits.RAM_MINIMUM), limits.maxRam)
  const safeCpu = Math.min(Math.max(cpu, limits.CPU_MINIMUM), limits.cpus)
  const safeDisk = Math.min(
    Math.max(disk, limits.DISK_MINIMUM),
    limits.diskLimit,
  )

  const handleLaunch = async () => {
    await launchInstance(os, safeCpu, safeRam, safeDisk)
  }

  const handleStop = async () => {
    await stopInstance()
  }

  const handleTerminate = async () => {
    await terminateInstance()
  }

  const isHardwareIncapable = !limits.isHardwareCapable
  const isFullyRunning =
    orchestrator.vmState === 'Running' && !orchestrator.isProcessing

  const instances =
    orchestrator.vmState === 'not_created' && !orchestrator.isProcessing
      ? []
      : [
          {
            id: 'local-ec2',
            os,
            cpus: safeCpu,
            ram: safeRam,
            disk: safeDisk,
            state: orchestrator.vmState,
            message: orchestrator.message,
            progress: orchestrator.progress,
            isProcessing: orchestrator.isProcessing,
          },
        ]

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
          <CacheManager disabled={orchestrator.isProcessing} />
          <LaunchDrawer
            limits={limits}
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
          />
        </div>
      </div>

      <InstanceTable
        instances={instances}
        isFullyRunning={isFullyRunning}
        onStart={handleLaunch}
        onStop={handleStop}
        onTerminate={handleTerminate}
      />
    </section>
  )
}
