'use client'

import { useState } from 'react'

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
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { Select } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { usePersistentState } from '@/hooks/use-persistent-state'
import { credentialsSchema } from '@/schema/compute'

export type LaunchPayload = {
  os: string
  cpu: number
  ram: number
  disk: number
  username: string
  password: string
}

export type LaunchDrawerProps = {
  limits: SystemLimits
  onLaunch: (payload: LaunchPayload) => void
  isHardwareIncapable: boolean
  isGlobalProcessing: boolean
}

export const LaunchDrawer = ({
  limits,
  onLaunch,
  isHardwareIncapable,
  isGlobalProcessing,
}: LaunchDrawerProps) => {
  const [open, setOpen] = useState(false)

  // Localized State
  const [os, setOs] = usePersistentState('iaas_os', 'Ubuntu 24.04 LTS')
  const [ram, setRam] = usePersistentState('iaas_ram', 2048)
  const [cpu, setCpu] = usePersistentState('iaas_cpu', 2)
  const [disk, setDisk] = usePersistentState('iaas_disk', limits.DISK_MINIMUM)
  const [username, setUsername] = usePersistentState('iaas_username', 'ubuntu')
  const [password, setPassword] = useState('')

  // Safe Value Calculations
  const safeRam = Math.min(Math.max(ram, limits.RAM_MINIMUM), limits.maxRam)
  const safeCpu = Math.min(Math.max(cpu, limits.CPU_MINIMUM), limits.cpus)
  const safeDisk = Math.min(
    Math.max(disk, limits.DISK_MINIMUM),
    limits.diskLimit,
  )

  const safeUsername = username ?? ''
  const safePassword = password ?? ''

  const validationResult = credentialsSchema.safeParse({
    username: safeUsername,
    password: safePassword,
  })

  const isFormValid = validationResult.success
  const formErrors = validationResult.success
    ? {}
    : validationResult.error.flatten().fieldErrors

  const isLaunchDisabled =
    isHardwareIncapable || isGlobalProcessing || !isFormValid

  const executeLaunch = () => {
    setOpen(false)
    onLaunch({
      os,
      cpu: safeCpu,
      ram: safeRam,
      disk: safeDisk,
      username: safeUsername,
      password: safePassword,
    })
    setPassword('') // Reset password locally after launch triggers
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
      <DrawerContent>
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
          Configure the settings and credentials for your new virtual machine.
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
                    • Insufficient disk space (Requires {limits.DISK_MINIMUM}{' '}
                    GB).
                  </span>
                )}
                {!limits.hasEnoughRam && (
                  <span>
                    • Insufficient memory (Requires {limits.RAM_MINIMUM} MB).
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
              <div className="w-full">
                <label
                  htmlFor="username"
                  className="text-foreground mb-1.5 block text-sm font-medium">
                  Username:
                </label>
                <Input
                  id="username"
                  name="username"
                  type="text"
                  required={true}
                  autoComplete="username"
                  error={!!formErrors.username}
                  aria-label="Username"
                  onBlur={() => {
                    return
                  }}
                  onPaste={() => {
                    return
                  }}
                  value={safeUsername}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={isHardwareIncapable || isGlobalProcessing}
                  placeholder="e.g. ubuntu"
                  shape="capsule"
                />
                {formErrors.username && (
                  <p className="text-error mt-1.5 ml-3 text-xs font-medium">
                    {formErrors.username[0]}
                  </p>
                )}
              </div>
              <div className="w-full">
                <label
                  htmlFor="password"
                  className="text-foreground mb-1.5 block text-sm font-medium">
                  Password:
                </label>
                <PasswordInput
                  id="password"
                  name="password"
                  required={true}
                  autoComplete="new-password"
                  error={!!formErrors.password}
                  aria-label="Password"
                  onBlur={() => {
                    return
                  }}
                  onPaste={() => {
                    return
                  }}
                  value={safePassword}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isHardwareIncapable || isGlobalProcessing}
                  placeholder="Secure password"
                  shape="capsule"
                />
                {formErrors.password && (
                  <p className="text-error mt-1.5 ml-3 text-xs font-medium">
                    {formErrors.password[0]}
                  </p>
                )}
              </div>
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
            disabled={isLaunchDisabled}>
            Launch Instance
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
