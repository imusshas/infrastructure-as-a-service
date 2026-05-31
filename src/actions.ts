'use server'

import { exec, spawn } from 'child_process'
import fs from 'fs'
import fsp from 'fs/promises'
import { IncomingMessage } from 'http'
import https from 'https'
import path from 'path'
import util from 'util'

import {
  LIMACTL,
  INSTANCE_NAME,
  BASE_DIR,
  CACHE_DIR,
  CONFIG_FILE,
  STATUS_FILE,
} from '@/constants'
import { getAppStatus } from '@/dal'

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

const updateStatus = async (
  message: string,
  progress: number,
  isProcessing: boolean,
): Promise<void> => {
  await fsp.mkdir(BASE_DIR, { recursive: true })
  await fsp.writeFile(
    STATUS_FILE,
    JSON.stringify({ message, progress, isProcessing }),
  )
}

export const deleteCacheFiles = async (
  filesToDelete: string[],
): Promise<void> => {
  for (const f of filesToDelete) {
    const filePath = path.join(CACHE_DIR, f)
    if (fs.existsSync(filePath)) {
      await fsp.unlink(filePath)
    }
  }
}

export const stopInstance = async (): Promise<void> => {
  await updateStatus('Stopping Instance...', 0, true)
  try {
    await execAsync(`${LIMACTL} stop ${INSTANCE_NAME}`)
  } catch {
    // Ignore stop errors if already stopped
  }
  await updateStatus('Status: Stopped', 0, false)
}

export const terminateInstance = async (): Promise<void> => {
  await updateStatus('Terminating Instance...', 0, true)
  try {
    await execAsync(`${LIMACTL} delete ${INSTANCE_NAME} --force`)
    if (fs.existsSync(CONFIG_FILE)) {
      await fsp.unlink(CONFIG_FILE)
    }
  } catch {
    // Ignore termination errors if instance doesn't exist
  }
  await updateStatus('Ready to Launch.', 0, false)
}

export const launchInstance = async (
  osName: string,
  cpus: number,
  ram: number,
  disk: number,
): Promise<void> => {
  await updateStatus('Checking state...', 0, true)

  try {
    const state = await getAppStatus()
    if (state.vmState === 'Stopped') {
      await updateStatus('Booting existing instance...', 100, true)
      await execAsync(`${LIMACTL} start ${INSTANCE_NAME}`)
      await updateStatus(
        "Status: Running (Use 'limactl shell local-ec2')",
        0,
        false,
      )
      return
    }

    const url = CLOUD_IMAGES[osName]
    const imageFilename = url.split('/').pop()
    const filename: string =
      imageFilename !== undefined &&
      imageFilename !== null &&
      imageFilename !== ''
        ? imageFilename
        : 'image.img'
    const localImagePath = path.join(CACHE_DIR, filename)

    if (!fs.existsSync(localImagePath)) {
      await updateStatus('Connecting to Cloud Provider...', 0, true)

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
              let lastPercent = -1 // Track the last recorded percentage to prevent I/O locks

              const file = fs.createWriteStream(localImagePath)

              response.on('data', (chunk: Buffer) => {
                downloadedSize += chunk.length
                if (totalSize > 0) {
                  const percent = Math.round((downloadedSize / totalSize) * 100)

                  // Only write to disk if the percentage changed AND is a multiple of 5
                  if (percent % 5 === 0 && percent !== lastPercent) {
                    lastPercent = percent
                    updateStatus(
                      `Downloading Cloud Image... ${percent}%`,
                      percent,
                      true,
                    ).catch(() => {
                      // Silently catch write errors to prevent interrupting the stream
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

    await updateStatus('Generating EC2 Launch Template...', 100, true)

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
`
    await fsp.writeFile(CONFIG_FILE, yamlConfig.trim())

    await updateStatus(
      'Provisioning & Booting (First boot takes a moment)...',
      100,
      true,
    )

    await new Promise((resolve, reject) => {
      const process = spawn(LIMACTL, [
        'start',
        '--name',
        INSTANCE_NAME,
        '--tty=false',
        CONFIG_FILE,
      ])
      process.on('close', (code) => {
        if (code === 0) {
          resolve(true)
        } else {
          reject(new Error('Lima failed to start.'))
        }
      })
    })

    await updateStatus(
      "Status: Running (Use 'limactl shell local-ec2')",
      0,
      false,
    )
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    await updateStatus(`Error: ${errorMessage}`, 0, false)
  }
}
