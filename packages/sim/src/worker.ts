import { parentPort, workerData } from 'node:worker_threads'
import { type GameSpec, playGame } from './game.ts'

const specs = workerData as GameSpec[]
// oxlint-disable-next-line eslint-plugin-unicorn(require-post-message-target-origin) -- worker_threads port, not window.postMessage
for (const spec of specs) parentPort?.postMessage(playGame(spec))
