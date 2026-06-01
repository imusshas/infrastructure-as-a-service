'use client'

import { InstanceData } from '@/components/dashboard/types'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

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

                // Determine the correct color class for the status dot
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
