import { parentPort, workerData } from 'node:worker_threads'
import { type GameSpec, playGame } from './game.ts'

const share = workerData as { index: number; spec: GameSpec }[]
for (const { index, spec } of share) {
	// oxlint-disable-next-line unicorn/require-post-message-target-origin -- worker_threads port, not window.postMessage
	parentPort?.postMessage([index, playGame(spec)])
}
