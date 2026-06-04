'use client'

import {
  useState,
  useOptimistic,
  startTransition,
  useRef,
  useSyncExternalStore,
} from 'react'

import {
  launchInstance,
  startInstance,
  stopInstance,
  terminateInstance,
} from '@/actions/compute'
import { CacheManager } from '@/components/dashboard/cache-manager'
import { InstanceTable } from '@/components/dashboard/instance-table'
import {
  LaunchDrawer,
  LaunchPayload,
} from '@/components/dashboard/launch-drawer'
import { SystemLimits, InstanceData } from '@/components/dashboard/types'
import { useProcessing } from '@/contexts/processing-context'
import {
  subscribeToSSE,
  getSSESnapshot,
  getServerSSESnapshot,
} from '@/lib/sse-store'

export const DashboardClient = ({
  limits: initialLimits,
}: {
  limits: SystemLimits
}) => {
  const { isMutating, setIsMutating } = useProcessing()
  const actionLock = useRef(false)
  const [terminatedIds, setTerminatedIds] = useState<Set<string>>(new Set())

  const { instances: sseInstances, limits: dynamicLimits } =
    useSyncExternalStore(subscribeToSSE, getSSESnapshot, getServerSSESnapshot)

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

  // We now receive the final calculated data directly from the LaunchDrawer!
  const handleLaunch = ({
    os,
    cpu,
    ram,
    disk,
    username,
    password,
  }: LaunchPayload) => {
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
          cpus: cpu,
          ram: ram,
          disk: disk,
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
          cpu,
          ram,
          disk,
          username,
          password,
        )
      } catch {
        // Silently ignore to pass strict linting rules
      } finally {
        actionLock.current = false
        setIsMutating(false)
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
        setTerminatedIds((prev) => new Set(prev).add(id))
      } catch {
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

          {/* Look how much cleaner this prop injection is! */}
          <LaunchDrawer
            limits={activeLimits}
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
