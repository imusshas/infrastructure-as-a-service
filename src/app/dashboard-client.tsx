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

// Custom hook to synchronize state with localStorage across multiple tabs
function usePersistentState<T>(
  key: string,
  initialValue: T,
): [T, Dispatch<SetStateAction<T>>] {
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

// Reusable component for increment/decrement controls with a center display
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
      // Snap to multiples of 4 for specific hardware allocations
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
        <div className="bg-surface-raised text-foreground border-border flex h-10 flex-1 items-center justify-center rounded-full border text-sm font-semibold sm:w-24">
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

export const DashboardClient = ({ limits }: { limits: SystemLimits }) => {
  // Hardware allocation state synced to localStorage
  const [os, setOs] = usePersistentState('iaas_os', 'Ubuntu 24.04 LTS')
  const [ram, setRam] = usePersistentState('iaas_ram', 2048)
  const [cpu, setCpu] = usePersistentState('iaas_cpu', 2)
  const [disk, setDisk] = usePersistentState('iaas_disk', limits.DISK_MINIMUM)

  // Cache manager UI state
  const [showCache, setShowCache] = useState(false)
  const [selectedCache, setSelectedCache] = useState<Set<string>>(new Set())
  const [cacheFiles, setCacheFiles] = useState([
    { name: 'ubuntu-24.04-server-cloudimg-arm64.img', sizeMb: '2205.4' },
    { name: 'debian-12-generic-arm64.qcow2', sizeMb: '1542.1' },
  ])

  // Simulated orchestrator state for UI testing
  const [vmState, setVmState] = useState('not_created')
  const [message, setMessage] = useState('Ready to Launch.')
  const [progress, setProgress] = useState(0)
  const [isProcessing, setIsProcessing] = useState(false)

  // Simulated actions to test UI transitions and disabled states
  const handleLaunch = () => {
    setIsProcessing(true)
    setMessage('Provisioning instance...')
    setProgress(45)

    setTimeout(() => {
      setVmState('Running')
      setMessage('Status: Running')
      setProgress(100)
      setIsProcessing(false)
    }, 1500)
  }

  const handleStop = () => {
    setIsProcessing(true)
    setMessage('Stopping instance...')

    setTimeout(() => {
      setVmState('Stopped')
      setMessage('Status: Stopped')
      setProgress(0)
      setIsProcessing(false)
    }, 1500)
  }

  const handleTerminate = () => {
    setIsProcessing(true)
    setMessage('Terminating instance...')

    setTimeout(() => {
      setVmState('not_created')
      setMessage('Ready to Launch.')
      setProgress(0)
      setIsProcessing(false)
    }, 1500)
  }

  const executeDeleteCache = () => {
    setCacheFiles((prev) => prev.filter((f) => !selectedCache.has(f.name)))
    setSelectedCache(new Set())
    setShowCache(false)
  }

  // Dynamic clamping ensures values never exceed current machine limits
  const safeRam = Math.min(Math.max(ram, limits.RAM_MINIMUM), limits.maxRam)
  const safeCpu = Math.min(Math.max(cpu, limits.CPU_MINIMUM), limits.cpus)
  const safeDisk = Math.min(
    Math.max(disk, limits.DISK_MINIMUM),
    limits.diskLimit,
  )

  // Prevent interactions when hardware is incapable or operations are pending
  const isLocked =
    isProcessing || vmState !== 'not_created' || !limits.isHardwareCapable

  return (
    <main className="flex min-h-screen w-full items-center justify-center p-6">
      <Card className="glass-prominent relative mx-auto w-full max-w-xl gap-6 py-6">
        <Card.Header>
          <Card.Title className="text-foreground">VM Configuration</Card.Title>
          <Card.Description>
            Create and manage your virtual machines.
          </Card.Description>
        </Card.Header>

        <Card.Content className="flex flex-col gap-12">
          <div className="flex w-full flex-col gap-6">
            {/* Hardware Limitations Banner */}
            {!limits.isHardwareCapable && (
              <div className="bg-destructive-muted text-destructive border-destructive/30 flex flex-col gap-1.5 rounded-xl border p-4 text-sm">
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

            {/* AMI Selection */}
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

            {/* Memory Allocation */}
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

            {/* CPU Allocation */}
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

            {/* Storage Allocation */}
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

          {/* Core Action Buttons */}
          <div className="flex flex-col gap-3 md:flex-row">
            <Button
              intent={
                ['Stopped', 'Running'].includes(vmState) ? 'success' : 'info'
              }
              className="flex-1"
              shape="capsule"
              onClick={handleLaunch}
              disabled={isLocked}>
              {vmState === 'Running' ? 'Instance Running' : 'Launch Instance'}
            </Button>

            <Button
              intent="warning"
              className="flex-1"
              shape="capsule"
              onClick={handleStop}
              disabled={isProcessing || vmState !== 'Running'}>
              Stop
            </Button>

            <Button
              intent="error"
              className="flex-1"
              shape="capsule"
              onClick={handleTerminate}
              disabled={isProcessing || vmState === 'not_created'}>
              Terminate
            </Button>
          </div>

          {/* Drawer integrated natively without triggering network requests */}
          <Drawer
            open={showCache}
            onOpenChange={setShowCache}>
            <DrawerTrigger asChild>
              <Button
                variant="glass-prominent"
                className="w-full"
                shape="capsule"
                floating
                disabled={isProcessing}>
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
                      <polyline points="15 18 9 12 15 6"></polyline>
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
              className={`h-full transition-all duration-300 ${vmState === 'Running' ? 'bg-success' : 'bg-info'}`}
              style={{
                width: vmState === 'Running' ? '100%' : `${progress}%`,
              }}
            />
          </div>

          <p
            className={`text-center text-xs italic ${vmState === 'Running' ? 'text-success' : 'text-foreground-secondary'}`}>
            {message}
          </p>
        </Card.Footer>
      </Card>
    </main>
  )
}
