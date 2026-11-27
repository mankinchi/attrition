import type { GameState } from '@attrition/engine'
import { BOTS, type BotName } from '@attrition/sim/bots'
import { parentPort } from 'node:worker_threads'
import { xoroshiro128plus } from 'pure-rand/generator/xoroshiro128plus'

type BotRequest = { id: number; state: GameState; bot: BotName; seed: number }

parentPort?.on('message', ({ id, state, bot, seed }: BotRequest) => {
	try {
		// oxlint-disable-next-line unicorn/require-post-message-target-origin -- worker_threads port, not window.postMessage
		parentPort?.postMessage({ id, action: BOTS[bot](state, xoroshiro128plus(seed)) })
	} catch (error) {
		// oxlint-disable-next-line unicorn/require-post-message-target-origin -- worker_threads port, not window.postMessage
		parentPort?.postMessage({ id, error: error instanceof Error ? error.message : String(error) })
	}
})
