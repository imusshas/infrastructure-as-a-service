import path from 'path'

export const LIMACTL = '/usr/local/bin/limactl'
export const INSTANCE_NAME = 'local-ec2'

export const BASE_DIR = path.join(process.cwd(), '.local_iaas')
export const CACHE_DIR = path.join(BASE_DIR, 'ami_cache')
export const CONFIG_FILE = path.join(BASE_DIR, 'ec2-launch-template.yaml')
export const STATUS_FILE = path.join(BASE_DIR, 'status.json')
