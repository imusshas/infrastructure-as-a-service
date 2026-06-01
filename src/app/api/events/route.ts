import { headers } from 'next/headers'

import { getAppStatus, getSystemLimits } from '@/dal'

export const GET = async (request: Request): Promise<Response> => {
  await headers()

  let intervalId: NodeJS.Timeout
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

          // Stream an object containing BOTH the fleet state and the dynamic hardware limits
          controller.enqueue(
            new TextEncoder().encode(
              `data: ${JSON.stringify({ instances, limits })}\n\n`,
            ),
          )
        } catch (_) {}
      }

      await pushState()

      if (!isClosed) {
        intervalId = setInterval(pushState, 1500)
      }
    },
    cancel(): void {
      isClosed = true
      clearInterval(intervalId)
    },
  })

  request.signal.addEventListener('abort', (): void => {
    isClosed = true
    clearInterval(intervalId)
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  })
}
