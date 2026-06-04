'use server'

import { exec, spawn } from 'child_process'
import fs from 'fs'
import fsp from 'fs/promises'
import { IncomingMessage } from 'http'
import https from 'https'
import path from 'path'
import util from 'util'

import { revalidatePath } from 'next/cache'

import { LIMACTL, CACHE_DIR, CONFIG_DIR, STATUS_DIR } from '@/constants'
import { protectAction } from '@/dal/session'
import { appEmitter } from '@/emitter'
import { credentialsSchema } from '@/schema/compute'

const execAsync = util.promisify(exec)

const CLOUD_IMAGES: Record<string, string> = {
  'Ubuntu 24.04 LTS':
    'https://cloud-images.ubuntu.com/releases/24.04/release/ubuntu-24.04-server-cloudimg-arm64.img',
  'Ubuntu 22.04 LTS':
    'https://cloud-images.ubuntu.com/releases/22.04/release/ubuntu-22.04-server-cloudimg-arm64.img',
  'Debian 12':
    'https://cloud.debian.org/images/cloud/bookworm/latest/debian-12-generic-arm64.qcow2',
  'AlmaLinux 9':
    'https://repo.almalinux.org/almalinux/9/cloud/aarch64/images/AlmaLinux-9-GenericCloud-latest.aarch64.qcow2',
}

async function updateStatus(
  id: string,
  payload: {
    os?: string
    cpus?: number
    ram?: number
    disk?: number
    username?: string
    message: string
    progress: number
    isProcessing: boolean
    displayState?: string
  },
): Promise<void> {
  await fsp.mkdir(STATUS_DIR, { recursive: true }).catch(() => {
    return
  })

  const statusFile = path.join(STATUS_DIR, `${id}.json`)

  let existingData = {}
  try {
    if (fs.existsSync(statusFile)) {
      existingData = JSON.parse(await fsp.readFile(statusFile, 'utf-8'))
    }
  } catch {
    // Ignore read errors to allow creation of a new file
  }

  const mergedData = { ...existingData, ...payload }

  await fsp.writeFile(statusFile, JSON.stringify(mergedData)).catch(() => {
    return
  })

  appEmitter.emit('status-updated')
}

export async function deleteCacheFiles(filesToDelete: string[]): Promise<void> {
  for (const f of filesToDelete) {
    const filePath = path.join(CACHE_DIR, f)
    if (fs.existsSync(filePath)) {
      await fsp.unlink(filePath).catch(() => {
        return
      })
    }
  }
}

export async function startInstance(id: string): Promise<void> {
  await protectAction()
  await updateStatus(id, {
    message: 'Booting instance...',
    progress: 100,
    isProcessing: true,
    displayState: 'Starting',
  })

  try {
    await execAsync(`${LIMACTL} start ${id}`)

    await updateStatus(id, {
      message: `Status: Running`,
      progress: 0,
      isProcessing: false,
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    await updateStatus(id, {
      message: `Start Error: ${errorMessage}`,
      progress: 0,
      isProcessing: false,
    })
    throw error
  }

  revalidatePath('/')
}

export async function stopInstance(id: string): Promise<void> {
  await protectAction()
  await updateStatus(id, {
    message: 'Stopping Instance...',
    progress: 100,
    isProcessing: true,
    displayState: 'Stopping',
  })

  try {
    await execAsync(`${LIMACTL} stop ${id}`)

    await updateStatus(id, {
      message: 'Status: Stopped',
      progress: 0,
      isProcessing: false,
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    await updateStatus(id, {
      message: `Stop Error: ${errorMessage}`,
      progress: 0,
      isProcessing: false,
    })
    throw error
  }

  revalidatePath('/')
}

export async function terminateInstance(id: string): Promise<void> {
  await protectAction()
  await updateStatus(id, {
    message: 'Terminating Instance...',
    progress: 100,
    isProcessing: true,
    displayState: 'Terminating',
  })

  try {
    await execAsync(`${LIMACTL} delete ${id} --force`)

    // Only cleanup files and emit if the deletion ACTUALLY succeeded
    const configFile = path.join(CONFIG_DIR, `${id}.yaml`)
    if (fs.existsSync(configFile)) {
      await fsp.unlink(configFile).catch(() => {
        return
      })
    }

    const statusFile = path.join(STATUS_DIR, `${id}.json`)
    if (fs.existsSync(statusFile)) {
      await fsp.unlink(statusFile).catch(() => {
        return
      })
    }

    appEmitter.emit('status-updated')
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    await updateStatus(id, {
      message: `Terminate Error: ${errorMessage}`,
      progress: 0,
      isProcessing: false,
    })
    throw error
  }

  revalidatePath('/')
}

export async function launchInstance(
  id: string,
  osName: string,
  cpus: number,
  ram: number,
  disk: number,
  username: string,
  password: string,
): Promise<void> {
  await protectAction()
  const parsedCredentials = credentialsSchema.safeParse({ username, password })
  if (!parsedCredentials.success) {
    await updateStatus(id, {
      message: `Security Error: ${parsedCredentials.error.message}`,
      progress: 0,
      isProcessing: false,
    })
    throw new Error('Validation failed')
  }

  const safeUsername = parsedCredentials.data.username
  const safePassword = parsedCredentials.data.password

  await updateStatus(id, {
    os: osName,
    cpus,
    ram,
    disk,
    username: safeUsername,
    message: 'Initializing...',
    progress: 0,
    isProcessing: true,
    displayState: 'Provisioning',
  })

  try {
    const url = CLOUD_IMAGES[osName]
    const imageFilename = url.split('/').pop()
    const filename: string =
      imageFilename !== undefined &&
      imageFilename !== null &&
      imageFilename !== ''
        ? imageFilename
        : 'image.img'

    const localImagePath = path.join(CACHE_DIR, filename)

    await fsp.mkdir(CACHE_DIR, { recursive: true }).catch(() => {
      return
    })

    if (!fs.existsSync(localImagePath)) {
      await updateStatus(id, {
        message: 'Connecting to Cloud Provider...',
        progress: 0,
        isProcessing: true,
        displayState: 'Provisioning',
      })

      await new Promise((resolve, reject) => {
        https
          .get(url, (res) => {
            if (res.statusCode === 301 || res.statusCode === 302) {
              https
                .get(res.headers.location!, downloadStream)
                .on('error', reject)
            } else {
              downloadStream(res)
            }

            function downloadStream(response: IncomingMessage): void {
              const contentLength = response.headers['content-length']
              const totalSize = parseInt(
                contentLength !== undefined && contentLength !== null
                  ? contentLength
                  : '0',
                10,
              )

              let downloadedSize = 0
              let lastPercent = -1

              const file = fs.createWriteStream(localImagePath)

              response.on('data', (chunk: Buffer) => {
                downloadedSize += chunk.length
                if (totalSize > 0) {
                  const percent = Math.round((downloadedSize / totalSize) * 100)

                  if (percent % 5 === 0 && percent !== lastPercent) {
                    lastPercent = percent
                    updateStatus(id, {
                      message: `Downloading Cloud Image... ${percent}%`,
                      progress: percent,
                      isProcessing: true,
                      displayState: 'Provisioning',
                    }).catch(() => {
                      return
                    })
                  }
                }
              })

              response.pipe(file)
              file.on('finish', () => {
                file.close()
                resolve(true)
              })
              file.on('error', reject)
            }
          })
          .on('error', reject)
      })
    }

    await updateStatus(id, {
      message: 'Generating EC2 Launch Template...',
      progress: 100,
      isProcessing: true,
      displayState: 'Provisioning',
    })

    await fsp.mkdir(CONFIG_DIR, { recursive: true }).catch(() => {
      return
    })

    const configFile = path.join(CONFIG_DIR, `${id}.yaml`)

    const yamlConfig = `
vmType: "vz"
vmOpts:
  vz:
    rosetta:
      enabled: true
      binfmt: true
images:
- location: "${localImagePath}"
  arch: "aarch64"
cpus: ${cpus}
memory: "${ram}MiB"
disk: "${disk}GiB"
user:
  name: "${safeUsername}"
mounts: []
ssh:
  loadDotSSHPubKeys: false
provision:
- mode: system
  script: |
    #!/bin/bash
    cat << 'EOF_PASS' | chpasswd
    ${safeUsername}:${safePassword}
    EOF_PASS
    
    rm -f /etc/ssh/sshd_config.d/50-cloud-init.conf
    
    mkdir -p /etc/ssh/sshd_config.d
    cat <<EOF > /etc/ssh/sshd_config.d/00-allow-pass.conf
    PasswordAuthentication yes
    KbdInteractiveAuthentication yes
    EOF
    
    systemctl restart sshd || systemctl restart ssh
`
    await fsp.writeFile(configFile, yamlConfig.trim())

    await updateStatus(id, {
      message: 'Provisioning & Booting (First boot takes a moment)...',
      progress: 100,
      isProcessing: true,
      displayState: 'Starting',
    })

    await new Promise((resolve, reject) => {
      const process = spawn(LIMACTL, [
        'start',
        '--name',
        id,
        '--tty=false',
        configFile,
      ])
      process.on('close', (code) => {
        if (code === 0) {
          resolve(true)
        } else {
          reject(new Error('Lima failed to start.'))
        }
      })
    })

    await updateStatus(id, {
      message: `Status: Running`,
      progress: 0,
      isProcessing: false,
    })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    await updateStatus(id, {
      message: `Launch Error: ${errorMessage}`,
      progress: 0,
      isProcessing: false,
    })
    throw error
  }

  revalidatePath('/')
}
