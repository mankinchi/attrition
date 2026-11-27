import { availableParallelism } from 'node:os'
import { Worker } from 'node:worker_threads'
import type { GameRecord, GameSpec } from './game.ts'

export const DEFAULT_WORKERS = Math.max(1, availableParallelism() - 1)

const PROGRESS_EVERY = 250

/** Returns records in the same order as `specs`. */
export const runGames = async (specs: GameSpec[], workerCount: number, label = 'games') => {
	const records: GameRecord[] = Array.from({ length: specs.length })
	let finished = 0
	const count = Math.max(1, Math.min(workerCount, specs.length))
	await Promise.all(
		Array.from({ length: count }, (_worker, workerIndex) => {
			const share = specs.flatMap((spec, index) => (index % count === workerIndex ? [{ index, spec }] : []))
			const worker = new Worker(new URL('./worker.ts', import.meta.url), { workerData: share })
			worker.on('message', ([index, record]: [number, GameRecord]) => {
				records[index] = record
				finished += 1
				if (finished % PROGRESS_EVERY === 0) process.stderr.write(`${label}: ${finished}/${specs.length}\n`)
			})
			return new Promise<void>((resolve, reject) => {
				worker.on('error', reject)
				worker.on('exit', () => resolve())
			})
		}),
	)
	return records
}
