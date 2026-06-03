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
  sshPort: number
  username: string
  isProcessing: boolean
}

export type CacheFile = {
  name: string
  sizeMb: string
}
