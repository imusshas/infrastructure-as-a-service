import 'server-only'

import { exec } from 'child_process'
import fs from 'fs'
import fsp from 'fs/promises'
import path from 'path'
import util from 'util'

import si from 'systeminformation'

import { LIMACTL, CACHE_DIR, STATUS_DIR } from '@/constants'

const GiB = 1024 ** 3
const getGiB = (bytes: number): number => Math.floor(bytes / GiB)
const execAsync = util.promisify(exec)

export type SystemLimits = {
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

export type InstanceData = {
  id: string
  os: string
  cpus: number
  ram: number
  disk: number
  state: string
  message: string
  progress: number
  isProcessing: boolean
  sshPort: number
  username: string
}

type LimaInstanceJson = {
  name: string
  status: string
  cpus?: number
  memory?: number | null
  disk?: number | null
  sshLocalPort?: number
}

type CustomStatusJson = {
  message?: string
  progress?: number
  isProcessing?: boolean
  os?: string
  displayState?: string
  cpus?: number
  ram?: number
  disk?: number
  username?: string
}

export const getAppStatus = async (): Promise<InstanceData[]> => {
  try {
    await fsp.mkdir(STATUS_DIR, { recursive: true })
  } catch {
    // Ignore mkdir errors
  }

  const instances: InstanceData[] = []

  if (fs.existsSync(LIMACTL)) {
    try {
      const { stdout } = await execAsync(`${LIMACTL} list --json`)
      const lines = stdout.trim().split('\n')
      for (const line of lines) {
        if (!line) {
          continue
        }
        const data = JSON.parse(line) as LimaInstanceJson

        const id = data.name
        const state = data.status
        const sshPort = data.sshLocalPort ?? 0
        const cpus = data.cpus ?? 0
        const ram =
          data.memory !== undefined && data.memory !== null
            ? Math.floor(data.memory / (1024 * 1024))
            : 0
        const disk =
          data.disk !== undefined && data.disk !== null
            ? Math.floor(data.disk / (1024 * 1024 * 1024))
            : 0

        let message =
          state === 'Running' ? 'Status: Running' : `Status: ${state}`
        let progress = state === 'Running' ? 100 : 0
        let isProcessing = false
        let os = 'Unknown OS'
        let displayState = state
        let username = 'ubuntu'

        const statusFile = path.join(STATUS_DIR, `${id}.json`)
        if (fs.existsSync(statusFile)) {
          try {
            const customStatus = JSON.parse(
              await fsp.readFile(statusFile, 'utf-8'),
            ) as CustomStatusJson

            message = customStatus.message ?? message
            progress = customStatus.progress ?? progress
            isProcessing = customStatus.isProcessing ?? isProcessing
            os = customStatus.os ?? os
            username = customStatus.username ?? username

            if (
              isProcessing &&
              customStatus.displayState !== undefined &&
              customStatus.displayState !== null
            ) {
              displayState = customStatus.displayState
            }
          } catch {
            // Ignore invalid JSON
          }
        }

        instances.push({
          id,
          os,
          cpus,
          ram,
          disk,
          state: displayState,
          message,
          progress,
          isProcessing,
          sshPort,
          username,
        })
      }
    } catch {
      // Ignore exec errors
    }
  }

  try {
    if (fs.existsSync(STATUS_DIR)) {
      const statusFiles = await fsp.readdir(STATUS_DIR)
      for (const file of statusFiles) {
        if (!file.endsWith('.json')) {
          continue
        }

        const id = file.replace('.json', '')

        if (instances.some((inst) => inst.id === id)) {
          continue
        }

        const statusFile = path.join(STATUS_DIR, file)
        try {
          const customStatus = JSON.parse(
            await fsp.readFile(statusFile, 'utf-8'),
          ) as CustomStatusJson

          instances.push({
            id,
            os: customStatus.os ?? 'Unknown OS',
            cpus: customStatus.cpus ?? 0,
            ram: customStatus.ram ?? 0,
            disk: customStatus.disk ?? 0,
            state: customStatus.displayState ?? 'Provisioning',
            message: customStatus.message ?? 'Initializing...',
            progress: customStatus.progress ?? 0,
            isProcessing: customStatus.isProcessing ?? true,
            sshPort: 0,
            username: customStatus.username ?? 'ubuntu',
          })
        } catch {
          // Ignore invalid JSON
        }
      }
    }
  } catch {
    // Ignore read errors
  }

  return instances
}

// ... (keep the rest of dal.ts the same)

export const getSystemLimits = async (): Promise<SystemLimits> => {
  const cpuInfo: si.Systeminformation.CpuData = await si.cpu()
  const totalCpus = cpuInfo.physicalCores

  const mem = await si.mem()
  const hostRamReserve = 2048
  const totalRamMb = Math.floor(mem.total / (1024 * 1024))

  const fsSize = await si.fsSize()
  const mainDrive: si.Systeminformation.FsSizeData | undefined =
    fsSize.find(
      (drive: si.Systeminformation.FsSizeData) => drive.mount === '/',
    ) ?? fsSize[0]

  const freeGib =
    mainDrive !== undefined && mainDrive !== null
      ? getGiB(mainDrive.available)
      : 0

  const activeInstances = await getAppStatus()
  let allocatedRam = 0

  for (const inst of activeInstances) {
    if (
      inst.state === 'Running' ||
      inst.state === 'Provisioning' ||
      inst.state === 'Starting' ||
      inst.isProcessing
    ) {
      allocatedRam += inst.ram
    }
  }

  const availableRamMb = Math.max(0, totalRamMb - hostRamReserve - allocatedRam)

  const DISK_MINIMUM = 20
  const RAM_MINIMUM = 512
  const CPU_MINIMUM = 1

  const safeMaxDisk = Math.max(0, freeGib - 5)
  const diskLimit = Math.min(500, safeMaxDisk)

  const hasEnoughSpace = diskLimit >= DISK_MINIMUM
  const hasEnoughRam = availableRamMb >= RAM_MINIMUM
  const hasEnoughCpu = totalCpus >= CPU_MINIMUM
  const isHardwareCapable = hasEnoughSpace && hasEnoughRam && hasEnoughCpu

  return {
    cpus: totalCpus,
    maxRam: Math.max(RAM_MINIMUM, availableRamMb),
    diskLimit: Math.max(DISK_MINIMUM, diskLimit),
    hasEnoughSpace,
    hasEnoughRam,
    hasEnoughCpu,
    isHardwareCapable,
    DISK_MINIMUM,
    RAM_MINIMUM,
    CPU_MINIMUM,
  }
}

type CacheFile = {
  name: string
  sizeMb: string
}

export const getCacheFiles = async (): Promise<CacheFile[]> => {
  try {
    await fsp.mkdir(CACHE_DIR, { recursive: true })
  } catch {
    // Ignore mkdir errors
  }

  if (!fs.existsSync(CACHE_DIR)) {
    return []
  }

  const files = await fsp.readdir(CACHE_DIR)
  const cacheFiles = []

  for (const f of files) {
    if (f.startsWith('.')) {
      continue
    }
    const stat = await fsp.stat(path.join(CACHE_DIR, f))
    cacheFiles.push({ name: f, sizeMb: (stat.size / (1024 * 1024)).toFixed(1) })
  }

  return cacheFiles
}
