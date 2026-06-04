import { InstanceData, SystemLimits } from '@/components/dashboard/types'

type OrchestratorState = {
  instances: InstanceData[]
  limits: SystemLimits | null
}

let sseState: OrchestratorState = { instances: [], limits: null }

export const subscribeToSSE = (callback: () => void) => {
  const eventSource = new EventSource('/api/events')

  eventSource.onmessage = (event): void => {
    sseState = JSON.parse(event.data)
    callback()
  }

  eventSource.onerror = (): void => {
    callback()
  }

  return (): void => eventSource.close()
}

export const getSSESnapshot = (): OrchestratorState => sseState
export const getServerSSESnapshot = (): OrchestratorState => sseState
