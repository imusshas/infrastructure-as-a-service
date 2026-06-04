import { headers } from 'next/headers'

import { getAppStatus, getSystemLimits } from '@/dal/compute'
import { appEmitter } from '@/emitter'

export const GET = async (request: Request): Promise<Response> => {
  await headers()

  let isClosed = false

  const stream = new ReadableStream({
    async start(controller): Promise<void> {
      const pushState = async (): Promise<void> => {
        if (isClosed) {
          return
        }

        try {
          const instances = await getAppStatus()
          const limits = await getSystemLimits()

          if (isClosed) {
            return
          }

          controller.enqueue(
            new TextEncoder().encode(
              `data: ${JSON.stringify({ instances, limits })}\n\n`,
            ),
          )
        } catch (_) {}
      }

      // Send the initial state immediately when the page loads
      await pushState()

      // INSTANT UPDATES: Listen for the backend shouting that a file changed
      appEmitter.on('status-updated', pushState)

      // Clean up the listener if the user closes the browser tab
      request.signal.addEventListener('abort', (): void => {
        isClosed = true
        appEmitter.off('status-updated', pushState)
      })
    },
    cancel(): void {
      isClosed = true
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  })
}
