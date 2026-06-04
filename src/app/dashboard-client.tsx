'use client'

import {
  useState,
  useSyncExternalStore,
  useOptimistic,
  startTransition,
  Dispatch,
  SetStateAction,
  useRef,
} from 'react'

import {
  launchInstance,
  startInstance,
  stopInstance,
  terminateInstance,
} from '@/actions/compute'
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

  const [username, setUsername] = usePersistentState('iaas_username', 'ubuntu')
  const [password, setPassword] = useState('')

  const [isMutating, setIsMutating] = useState(false)
  const actionLock = useRef(false)

  // Blacklist to permanently hide deleted instances before SSE catches up
  const [terminatedIds, setTerminatedIds] = useState<Set<string>>(new Set())

  const { instances: sseInstances, limits: dynamicLimits } =
    useSyncExternalStore(subscribeToSSE, getSSESnapshot, getServerSSESnapshot)

  // Inline filter: The React Compiler handles memoization automatically
  const activeInstances = sseInstances.filter(
    (inst) => !terminatedIds.has(inst.id),
  )

  const [optimisticInstances, addOptimisticUpdate] = useOptimistic(
    activeInstances,
    (
      state: InstanceData[],
      update: {
        action: 'start' | 'stop' | 'terminate' | 'launch'
        id: string
        payload?: InstanceData
      },
    ) => {
      switch (update.action) {
        case 'launch':
          if (update.payload) {
            const alreadyExists = state.some((inst) => inst.id === update.id)
            if (alreadyExists) {
              return state
            }
            return [...state, update.payload]
          }
          return state
        case 'terminate':
          return state.map((inst) =>
            inst.id === update.id
              ? {
                  ...inst,
                  state: 'Terminating',
                  isProcessing: true,
                  message: 'Terminating Instance...',
                }
              : inst,
          )
        case 'start':
          return state.map((inst) =>
            inst.id === update.id
              ? {
                  ...inst,
                  state: 'Starting',
                  isProcessing: true,
                  message: 'Booting instance...',
                }
              : inst,
          )
        case 'stop':
          return state.map((inst) =>
            inst.id === update.id
              ? {
                  ...inst,
                  state: 'Stopping',
                  isProcessing: true,
                  message: 'Stopping Instance...',
                }
              : inst,
          )
        default:
          return state
      }
    },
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

  const handleLaunch = () => {
    if (actionLock.current) {
      return
    }
    actionLock.current = true
    setIsMutating(true)

    const generatedId = `ec2-${Math.random().toString(36).substring(2, 10)}`

    startTransition(async () => {
      addOptimisticUpdate({
        action: 'launch',
        id: generatedId,
        payload: {
          id: generatedId,
          os,
          cpus: safeCpu,
          ram: safeRam,
          disk: safeDisk,
          state: 'Provisioning',
          message: 'Initializing...',
          progress: 0,
          isProcessing: true,
          sshPort: 0,
          username: username,
        },
      })

      try {
        await launchInstance(
          generatedId,
          os,
          safeCpu,
          safeRam,
          safeDisk,
          username,
          password,
        )
      } catch {
        // Silently ignore to pass strict linting rules
      } finally {
        actionLock.current = false
        setIsMutating(false)
        setPassword('')
      }
    })
  }

  const handleStart = (id: string) => {
    if (actionLock.current) {
      return
    }
    actionLock.current = true
    setIsMutating(true)

    startTransition(async () => {
      addOptimisticUpdate({ action: 'start', id })
      try {
        await startInstance(id)
      } catch {
        // Silently ignore to pass strict linting rules
      } finally {
        actionLock.current = false
        setIsMutating(false)
      }
    })
  }

  const handleStop = (id: string) => {
    if (actionLock.current) {
      return
    }
    actionLock.current = true
    setIsMutating(true)

    startTransition(async () => {
      addOptimisticUpdate({ action: 'stop', id })
      try {
        await stopInstance(id)
      } catch {
        // Silently ignore to pass strict linting rules
      } finally {
        actionLock.current = false
        setIsMutating(false)
      }
    })
  }

  const handleTerminate = (id: string) => {
    if (actionLock.current) {
      return
    }
    actionLock.current = true
    setIsMutating(true)

    startTransition(async () => {
      addOptimisticUpdate({ action: 'terminate', id })
      try {
        await terminateInstance(id)

        // Add to blacklist only when the backend confirms successful deletion.
        // This ensures the ghost UI is instantly hidden.
        setTerminatedIds((prev) => new Set(prev).add(id))
      } catch {
        // Silently ignore. Optimistic UI drops, revealing the true state.
      } finally {
        actionLock.current = false
        setIsMutating(false)
      }
    })
  }

  const isHardwareIncapable = !activeLimits.isHardwareCapable

  const isGlobalProcessing =
    isMutating || optimisticInstances.some((inst) => inst.isProcessing)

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
        <div className="flex flex-wrap items-center gap-3">
          <CacheManager disabled={isGlobalProcessing} />
          <LaunchDrawer
            limits={activeLimits}
            os={os}
            setOs={setOs}
            username={username}
            setUsername={setUsername}
            password={password}
            setPassword={setPassword}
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
        instances={optimisticInstances}
        isGlobalProcessing={isGlobalProcessing}
        onStart={handleStart}
        onStop={handleStop}
        onTerminate={handleTerminate}
      />
    </section>
  )
}
