import path from 'path'

export const LIMACTL = '/usr/local/bin/limactl'

// Core Directories
export const BASE_DIR = path.join(process.cwd(), '.local_iaas')
export const CACHE_DIR = path.join(BASE_DIR, 'ami_cache')

// Multi-Instance Directories
export const CONFIG_DIR = path.join(BASE_DIR, 'configs')
export const STATUS_DIR = path.join(BASE_DIR, 'statuses')
