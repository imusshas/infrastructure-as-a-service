import { EventEmitter } from 'events'

const globalEmitter = global as unknown as { appEmitter: EventEmitter }

if (
  globalEmitter.appEmitter === undefined ||
  globalEmitter.appEmitter === null
) {
  globalEmitter.appEmitter = new EventEmitter()
}

export const appEmitter = globalEmitter.appEmitter
