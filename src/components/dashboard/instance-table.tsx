'use client'

import { useState } from 'react'

import { InstanceData } from '@/components/dashboard/types'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const CopyCommandButton = ({ command }: { command: string }) => {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    let timeoutId: NodeJS.Timeout | null = null
    try {
      await navigator.clipboard.writeText(command)
      setCopied(true)
      timeoutId = setTimeout(() => setCopied(false), 2000)
    } catch (_) {
      setCopied(false)

      if (timeoutId) {
        clearTimeout(timeoutId)
      }
    }
  }

  return (
    <Button
      variant="glass"
      size="icon"
      shape="rounded"
      onClick={handleCopy}
      aria-label="Copy command"
      className="text-foreground-secondary hover:text-foreground h-8 w-8 shrink-0">
      {copied ? (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round">
          <rect
            x="9"
            y="9"
            width="13"
            height="13"
            rx="2"
            ry="2"></rect>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
        </svg>
      )}
    </Button>
  )
}

export type InstanceTableProps = {
  instances: InstanceData[]
  isGlobalProcessing: boolean
  onStart: (id: string) => void
  onStop: (id: string) => void
  onTerminate: (id: string) => void
}

export const InstanceTable = ({
  instances,
  isGlobalProcessing,
  onStart,
  onStop,
  onTerminate,
}: InstanceTableProps) => {
  return (
    <Card className="glass-prominent overflow-hidden rounded-2xl">
      <div className="w-full overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Instance ID</TableHead>
              <TableHead>Image</TableHead>
              <TableHead>Hardware</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {instances.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-foreground-secondary h-32 text-center text-sm">
                  No instances found. Click &quot;Launch Instance&quot; to get
                  started.
                </TableCell>
              </TableRow>
            ) : (
              instances.map((instance) => {
                const isFullyRunning =
                  instance.state === 'Running' && !instance.isProcessing

                let dotClass = 'bg-info animate-pulse'
                if (isFullyRunning) {
                  dotClass = 'bg-success'
                } else if (instance.state === 'Stopped') {
                  dotClass = 'bg-foreground-secondary'
                } else if (instance.state === 'Stopping') {
                  dotClass = 'bg-warning animate-pulse'
                } else if (instance.state === 'Terminating') {
                  dotClass = 'bg-error animate-pulse'
                }

                // Generates the strict SSH command that ignores known_hosts for ephemeral VMs
                const sshCommand = `ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null ${instance.username}@127.0.0.1 -p ${instance.sshPort}`

                return (
                  <TableRow key={instance.id}>
                    <TableCell className="text-foreground font-medium">
                      {instance.id}
                    </TableCell>
                    <TableCell className="text-foreground-secondary">
                      {instance.os}
                    </TableCell>
                    <TableCell className="text-foreground-secondary whitespace-nowrap">
                      {instance.cpus} vCPU • {instance.ram} MB • {instance.disk}{' '}
                      GiB
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`flex h-2.5 w-2.5 shrink-0 rounded-full ${dotClass}`}
                          />
                          <span className="text-foreground text-sm font-medium">
                            {isFullyRunning ? 'Running' : instance.state}
                          </span>
                        </div>
                        {instance.isProcessing && (
                          <div className="flex flex-col gap-1">
                            <div className="bg-surface-inset h-1.5 w-32 overflow-hidden rounded-full">
                              <div
                                className="bg-info h-full transition-all duration-300"
                                style={{ width: `${instance.progress}%` }}
                              />
                            </div>
                            <span className="text-foreground-secondary text-xs italic">
                              {instance.message}
                            </span>
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-col items-end justify-end gap-2 lg:flex-row lg:items-center">
                        {/* Connect Button */}
                        {isFullyRunning && (
                          <Drawer>
                            <DrawerTrigger asChild>
                              <Button
                                intent="success"
                                className="text-xs"
                                disabled={isGlobalProcessing}>
                                Connect
                              </Button>
                            </DrawerTrigger>
                            <DrawerContent
                              onOpenAutoFocus={(e) => e.preventDefault()}
                              onCloseAutoFocus={(e) => e.preventDefault()}>
                              <DrawerHeader>
                                <DrawerTitle className="text-wrap">
                                  Access Instance: {instance.id}
                                </DrawerTitle>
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
                                Connect to your running virtual machine using
                                the command line interface (CLI).
                              </DrawerDescription>

                              <div className="flex-1 overflow-y-auto px-6 py-4">
                                <div className="flex flex-col gap-4">
                                  <p className="text-foreground text-sm font-medium">
                                    1. Open your native Terminal application.
                                  </p>
                                  <p className="text-foreground text-sm font-medium">
                                    2. Run the following secure shell (SSH)
                                    command:
                                  </p>

                                  {/* FIX: Replaced flex with a rigid 2-column grid to protect the button */}
                                  <div className="bg-surface-inset border-border/50 grid grid-cols-[1fr_auto] items-center gap-4 rounded-xl border py-2.5 pr-2 pl-4">
                                    <div className="min-w-0 overflow-x-auto">
                                      <code className="text-foreground font-mono text-xs whitespace-nowrap select-all sm:text-sm">
                                        {sshCommand}
                                      </code>
                                    </div>
                                    <CopyCommandButton command={sshCommand} />
                                  </div>

                                  <p className="text-foreground-secondary text-xs">
                                    Note: Because this is a headless server
                                    configuration, GUI access is not enabled by
                                    default. You will interact with the machine
                                    entirely through the terminal.
                                  </p>
                                </div>
                              </div>

                              <DrawerFooter>
                                <DrawerClose asChild>
                                  <Button
                                    shape="capsule"
                                    variant="secondary">
                                    Close Guide
                                  </Button>
                                </DrawerClose>
                              </DrawerFooter>
                            </DrawerContent>
                          </Drawer>
                        )}

                        {instance.state === 'Stopped' ? (
                          <Button
                            intent="info"
                            className="text-xs"
                            onClick={() => onStart(instance.id)}
                            disabled={isGlobalProcessing}>
                            Start
                          </Button>
                        ) : (
                          <Button
                            intent="warning"
                            className="text-xs"
                            onClick={() => onStop(instance.id)}
                            disabled={
                              isGlobalProcessing || instance.state !== 'Running'
                            }>
                            Stop
                          </Button>
                        )}
                        <Button
                          intent="error"
                          outlined
                          className="text-xs"
                          onClick={() => onTerminate(instance.id)}
                          disabled={isGlobalProcessing}>
                          Terminate
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
    </Card>
  )
}
