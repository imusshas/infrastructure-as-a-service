import 'server-only'
import path from 'path'

import si from 'systeminformation'

// Shared Configuration
export const LIMACTL = '/usr/local/bin/limactl'
export const INSTANCE_NAME = 'local-ec2'

export const BASE_DIR = path.join(process.cwd(), '.local_iaas')
export const CACHE_DIR = path.join(BASE_DIR, 'ami_cache')
export const CONFIG_FILE = path.join(BASE_DIR, 'ec2-launch-template.yaml')
export const STATUS_FILE = path.join(BASE_DIR, 'status.json')

// Utility Functions
const GiB = 1024 ** 3
const getGiB = (bytes: number): number => Math.floor(bytes / GiB)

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

export const getSystemLimits = async (): Promise<SystemLimits> => {
  const cpuInfo: si.Systeminformation.CpuData = await si.cpu()
  const cpus = cpuInfo.physicalCores

  const mem = await si.mem()
  // Leave an absolute minimum of 2GB (2048MB) for the host OS to prevent kernel panics
  const hostRamReserve = 2048
  const totalRamMb = Math.floor(mem.total / (1024 * 1024))
  const safeMaxRam = Math.max(0, totalRamMb - hostRamReserve)

  const fsSize = await si.fsSize()

  const mainDrive: si.Systeminformation.FsSizeData | undefined =
    fsSize.find(
      (drive: si.Systeminformation.FsSizeData) => drive.mount === '/',
    ) ?? fsSize[0]

  const freeGib =
    mainDrive !== undefined || mainDrive !== null
      ? getGiB(mainDrive.available)
      : 0

  // Absolute minimums required to boot a basic Linux AMI
  const DISK_MINIMUM = 20
  const RAM_MINIMUM = 512
  const CPU_MINIMUM = 1

  // Leave 5GB absolute minimum free for host OS swap/operations
  const safeMaxDisk = Math.max(0, freeGib - 5)
  const diskLimit = Math.min(500, safeMaxDisk)

  // Strict Capability Flags
  const hasEnoughSpace = diskLimit >= DISK_MINIMUM
  const hasEnoughRam = safeMaxRam >= RAM_MINIMUM
  const hasEnoughCpu = cpus >= CPU_MINIMUM
  const isHardwareCapable = hasEnoughSpace && hasEnoughRam && hasEnoughCpu

  return {
    cpus,
    // If the host is starving, fallback to the minimum so the UI math doesn't crash,
    // but the capability flags will block the execution.
    maxRam: Math.max(RAM_MINIMUM, safeMaxRam),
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
