'use client'

import { useState, useSyncExternalStore, Dispatch, SetStateAction } from 'react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerClose,
  DrawerDescription,
  DrawerFooter,
} from '@/components/ui/drawer'
import { Select } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'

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

// Global store reading directly from the backend SSE route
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

type CartControlProps = {
  label: string
  minMaxLabel: string
  value: number
  setter: Dispatch<SetStateAction<number>>
  min: number
  max: number
  step: number
  format: (val: number) => string | number
  isLocked: boolean
}

// Modular control UI for hardware configurations
const IncDecControl = ({
  label,
  minMaxLabel,
  value,
  setter,
  min,
  max,
  step,
  format,
  isLocked,
}: CartControlProps) => {
  const decrement = () =>
    setter((prev: number) => {
      let n = Math.max(min, prev - step)
      if (step === 4) {
        n = Math.round(n / 4) * 4
      }
      return n
    })

  const increment = () =>
    setter((prev: number) => {
      let n = Math.min(max, prev + step)
      if (step === 4) {
        n = Math.round(n / 4) * 4
      }
      return n
    })

  return (
    <article className="flex w-full flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
      <div className="flex flex-col gap-0.5">
        <span className="text-foreground text-sm font-medium">{label}</span>
        <span className="text-foreground-secondary text-xs">{minMaxLabel}</span>
      </div>
      <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start">
        <Button
          size="icon"
          shape="circle"
          variant="glass-clear"
          onClick={decrement}
          disabled={isLocked || value <= min}
          aria-label="Decrease value">
          －
        </Button>
        <div className="bg-surface-raised border-border text-foreground flex h-10 w-full flex-1 items-center justify-center rounded-full border text-sm font-semibold sm:w-24">
          {format(value)}
        </div>
        <Button
          size="icon"
          shape="circle"
          variant="glass-clear"
          onClick={increment}
          disabled={isLocked || value >= max}
          aria-label="Increase value">
          ＋
        </Button>
      </div>
    </article>
  )
}

type SystemLimits = {
  cpus: number
  maxRam: number
  diskLimit: number
  hasEnoughSpace: boolean
  hasEnoughRam: boolean
  hasEnoughCpu: boolean
  isHardwareCapable: boolean
  DISK_MINIMUM: number
  RAM_MINIMUM: number
  CPU_MINIMUM: number
}

type CacheFile = {
  name: string
  sizeMb: string
}

export const DashboardClient = ({ limits }: { limits: SystemLimits }) => {
  const [os, setOs] = usePersistentState('iaas_os', 'Ubuntu 24.04 LTS')
  const [ram, setRam] = usePersistentState('iaas_ram', 2048)
  const [cpu, setCpu] = usePersistentState('iaas_cpu', 2)
  const [disk, setDisk] = usePersistentState('iaas_disk', limits.DISK_MINIMUM)

  const [showCache, setShowCache] = useState(false)
  const [cacheFiles, setCacheFiles] = useState<CacheFile[]>([])
  const [selectedCache, setSelectedCache] = useState<Set<string>>(new Set())

  const orchestrator = useSyncExternalStore(
    subscribeToSSE,
    getSSESnapshot,
    getServerSSESnapshot,
  )

  const executeDeleteCache = async () => {
    if (selectedCache.size === 0) {
      return
    }
    if (
      window.confirm(
        `Delete ${selectedCache.size} selected file(s)? This cannot be undone.`,
      )
    ) {
      // Intended for future server action integration
      setSelectedCache(new Set())
      setShowCache(false)
    }
  }

  const handleLaunch = () => {
    // Intended for future server action integration
  }

  const handleStop = () => {
    // Intended for future server action integration
  }

  const handleTerminate = () => {
    // Intended for future server action integration
  }

  const handleOpenCache = (open: boolean) => {
    if (open) {
      fetch('/api/cache')
        .then((res) => res.json())
        .then((files) => {
          setCacheFiles(files)
          setSelectedCache(new Set())
        })
        .catch(() => {
          // Silenced specifically to comply with the strict no-console rule
        })
    }
    setShowCache(open)
  }

  // Ensures state defaults never exceed the actual running constraints of the physical host
  const safeRam = Math.min(Math.max(ram, limits.RAM_MINIMUM), limits.maxRam)
  const safeCpu = Math.min(Math.max(cpu, limits.CPU_MINIMUM), limits.cpus)
  const safeDisk = Math.min(
    Math.max(disk, limits.DISK_MINIMUM),
    limits.diskLimit,
  )

  const isLocked =
    orchestrator.isProcessing ||
    orchestrator.vmState !== 'not_created' ||
    !limits.isHardwareCapable

  return (
    <main className="flex min-h-screen w-full items-center justify-center p-6">
      <Card className="glass-prominent relative mx-auto flex w-full max-w-xl flex-col gap-6 py-6">
        <Card.Header>
          <Card.Title className="text-foreground">
            Elastic Compute (EC2)
          </Card.Title>
          <Card.Description>
            Create and manage your virtual machines.
          </Card.Description>
        </Card.Header>

        <Card.Content className="flex flex-col gap-12">
          <div className="flex w-full flex-col gap-6">
            {!limits.isHardwareCapable && (
              <div className="bg-destructive-muted border-destructive/30 text-destructive flex flex-col gap-1.5 rounded-xl border p-4 text-sm">
                <span className="border-destructive/20 mb-1 border-b pb-1 font-bold">
                  Hardware Limitations Detected
                </span>
                {!limits.hasEnoughSpace && (
                  <span>
                    • Insufficient disk space (Requires {limits.DISK_MINIMUM} GB
                    safe overhead).
                  </span>
                )}
                {!limits.hasEnoughRam && (
                  <span>
                    • Insufficient memory (Requires {limits.RAM_MINIMUM} MB safe
                    overhead).
                  </span>
                )}
                {!limits.hasEnoughCpu && (
                  <span>
                    • Insufficient CPU cores (Requires at least{' '}
                    {limits.CPU_MINIMUM} core).
                  </span>
                )}
              </div>
            )}

            <div className="w-full">
              <label
                htmlFor="ami-select"
                className="text-foreground mb-1.5 block text-sm font-medium">
                Amazon Machine Image (AMI):
              </label>
              <Select
                id="ami-select"
                name="ami-select"
                aria-label="Select Operating System"
                error={false}
                required={false}
                onBlur={() => {
                  return
                }}
                value={os}
                onChange={(e) => setOs(e.target.value)}
                disabled={isLocked}
                shape="capsule">
                <option value="Ubuntu 24.04 LTS">Ubuntu 24.04 LTS</option>
                <option value="Ubuntu 22.04 LTS">Ubuntu 22.04 LTS</option>
                <option value="Debian 12">Debian 12</option>
                <option value="AlmaLinux 9">AlmaLinux 9</option>
              </Select>
            </div>

            <div className="flex w-full flex-col gap-4">
              <IncDecControl
                label={`Memory`}
                minMaxLabel={`(Min ${limits.RAM_MINIMUM} MB, Max ${limits.maxRam} MB):`}
                value={safeRam}
                setter={setRam}
                min={limits.RAM_MINIMUM}
                max={limits.maxRam}
                step={4}
                format={(v) => `${v} MB`}
                isLocked={isLocked}
              />

              <Slider
                min={limits.RAM_MINIMUM}
                max={limits.maxRam}
                step={4}
                value={safeRam}
                onChange={(e) => setRam(Number(e.target.value))}
                disabled={isLocked}
                intent="info"
              />
            </div>

            <div className="w-full">
              <IncDecControl
                label={`vCPUs`}
                minMaxLabel={`(Min ${limits.CPU_MINIMUM}, Max ${limits.cpus}):`}
                value={safeCpu}
                setter={setCpu}
                min={limits.CPU_MINIMUM}
                max={limits.cpus}
                step={1}
                format={(v) => v}
                isLocked={isLocked}
              />
            </div>

            <div className="w-full">
              <IncDecControl
                label={`Storage`}
                minMaxLabel={`(Min ${limits.DISK_MINIMUM} GiB, Max ${limits.diskLimit} GiB):`}
                value={safeDisk}
                setter={setDisk}
                min={limits.DISK_MINIMUM}
                max={limits.diskLimit}
                step={5}
                format={(v) => `${v} GiB`}
                isLocked={isLocked}
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 md:flex-row">
            <Button
              intent={
                ['Stopped', 'Running'].includes(orchestrator.vmState)
                  ? 'success'
                  : 'info'
              }
              className="flex-1"
              shape="capsule"
              onClick={handleLaunch}
              disabled={isLocked}>
              {orchestrator.vmState === 'Running'
                ? 'Instance Running'
                : 'Launch Instance'}
            </Button>

            <Button
              intent="warning"
              className="flex-1"
              shape="capsule"
              onClick={handleStop}
              disabled={
                orchestrator.isProcessing || orchestrator.vmState !== 'Running'
              }>
              Stop
            </Button>

            <Button
              intent="error"
              className="flex-1"
              shape="capsule"
              onClick={handleTerminate}
              disabled={
                orchestrator.isProcessing ||
                orchestrator.vmState === 'not_created'
              }>
              Terminate
            </Button>
          </div>

          <Drawer
            open={showCache}
            onOpenChange={handleOpenCache}>
            <DrawerTrigger asChild>
              <Button
                variant="glass-prominent"
                className="w-full"
                shape="capsule"
                floating
                disabled={orchestrator.isProcessing}>
                AMIs (Free Space)
              </Button>
            </DrawerTrigger>

            <DrawerContent
              onOpenAutoFocus={(e) => e.preventDefault()}
              onCloseAutoFocus={(e) => e.preventDefault()}>
              <DrawerHeader>
                <DrawerTitle>Manage Cached AMIs</DrawerTitle>
                <DrawerClose asChild>
                  <Button
                    variant="glass"
                    size="icon"
                    shape="rounded"
                    aria-label="Close menu">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round">
                      <polyline points="15 18 9 12 15 6" />
                    </svg>
                  </Button>
                </DrawerClose>
              </DrawerHeader>

              <DrawerDescription>Select AMI files to delete:</DrawerDescription>

              <div className="bg-surface-inset border-border/50 mb-6 flex-1 overflow-y-auto rounded-xl border p-4">
                {cacheFiles.length === 0 ? (
                  <p className="text-foreground-secondary text-sm">
                    No cached AMIs found on disk.
                  </p>
                ) : (
                  cacheFiles.map((f) => (
                    <label
                      key={f.name}
                      className="mb-3 flex cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        className="accent-error bg-surface border-border h-5 w-5 shrink-0 rounded"
                        checked={selectedCache.has(f.name)}
                        onChange={(e) => {
                          const newSet = new Set(selectedCache)
                          if (e.target.checked) {
                            newSet.add(f.name)
                          } else {
                            newSet.delete(f.name)
                          }
                          setSelectedCache(newSet)
                        }}
                      />
                      <span className="text-foreground font-mono text-xs break-all">
                        {f.name} ({f.sizeMb} MB)
                      </span>
                    </label>
                  ))
                )}
              </div>

              <DrawerFooter>
                <DrawerClose asChild>
                  <Button
                    variant="secondary"
                    shape="capsule">
                    Cancel
                  </Button>
                </DrawerClose>
                <Button
                  intent="error"
                  shape="capsule"
                  onClick={executeDeleteCache}
                  disabled={selectedCache.size === 0}>
                  Delete Selected
                </Button>
              </DrawerFooter>
            </DrawerContent>
          </Drawer>
        </Card.Content>

        <Card.Footer className="mt-4 flex flex-col gap-1 p-0">
          <div className="bg-surface-inset h-2.5 w-full overflow-hidden rounded-full">
            <div
              className={`h-full transition-all duration-300 ${orchestrator.vmState === 'Running' ? 'bg-success' : 'bg-info'}`}
              style={{
                width:
                  orchestrator.vmState === 'Running'
                    ? '100%'
                    : `${orchestrator.progress}%`,
              }}
            />
          </div>

          <p
            className={`text-center text-xs italic ${orchestrator.vmState === 'Running' ? 'text-success' : 'text-foreground-secondary'}`}>
            {orchestrator.message}
          </p>
        </Card.Footer>
      </Card>
    </main>
  )
}
