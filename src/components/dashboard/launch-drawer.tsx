'use client'

import { useState, Dispatch, SetStateAction } from 'react'

import { IncDecControl } from '@/components/dashboard/inc-dec-control'
import { SystemLimits } from '@/components/dashboard/types'
import { Button } from '@/components/ui/button'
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

export type LaunchDrawerProps = {
  limits: SystemLimits
  os: string
  setOs: Dispatch<SetStateAction<string>>
  safeRam: number
  setRam: Dispatch<SetStateAction<number>>
  safeCpu: number
  setCpu: Dispatch<SetStateAction<number>>
  safeDisk: number
  setDisk: Dispatch<SetStateAction<number>>
  onLaunch: () => Promise<void>
  isHardwareIncapable: boolean
  isGlobalProcessing: boolean
}

export const LaunchDrawer = ({
  limits,
  os,
  setOs,
  safeRam,
  setRam,
  safeCpu,
  setCpu,
  safeDisk,
  setDisk,
  onLaunch,
  isHardwareIncapable,
  isGlobalProcessing,
}: LaunchDrawerProps) => {
  const [open, setOpen] = useState(false)

  const executeLaunch = async () => {
    setOpen(false)
    await onLaunch()
  }

  return (
    <Drawer
      open={open}
      onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button
          variant="glass"
          intent="primary"
          shape="capsule"
          disabled={isHardwareIncapable || isGlobalProcessing}>
          Launch Instance
        </Button>
      </DrawerTrigger>
      <DrawerContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => e.preventDefault()}>
        <DrawerHeader>
          <DrawerTitle>Launch New Instance</DrawerTitle>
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

        <DrawerDescription>
          Configure the settings for your new virtual machine.
        </DrawerDescription>

        <div className="flex-1 overflow-y-auto px-1 py-4">
          <div className="flex flex-col gap-8">
            {isHardwareIncapable && (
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
                disabled={isHardwareIncapable || isGlobalProcessing}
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
                isLocked={isHardwareIncapable || isGlobalProcessing}
              />
              <Slider
                min={limits.RAM_MINIMUM}
                max={limits.maxRam}
                step={4}
                value={safeRam}
                onChange={(e) => setRam(Number(e.target.value))}
                disabled={isHardwareIncapable || isGlobalProcessing}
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
                isLocked={isHardwareIncapable || isGlobalProcessing}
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
                isLocked={isHardwareIncapable || isGlobalProcessing}
              />
            </div>
          </div>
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
            variant="glass"
            intent="primary"
            shape="capsule"
            onClick={executeLaunch}
            disabled={isHardwareIncapable || isGlobalProcessing}>
            Launch Instance
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
