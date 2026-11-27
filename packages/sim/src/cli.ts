import { mkdirSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { parseArgs } from 'node:util'
import { Worker } from 'node:worker_threads'
import { BOTS, type BotName } from './bots.ts'
import type { GameRecord, GameSpec } from './game.ts'
import { formatSummary, summarise } from './stats.ts'

const { values } = parseArgs({
	options: {
		games: { type: 'string', default: '2000' },
		bots: { type: 'string', default: 'greedy,greedy' },
		seed: { type: 'string', default: '1' },
		workers: { type: 'string', default: String(Math.max(1, availableParallelism() - 1)) },
	},
})

const games = Number(values.games)
const seed = Number(values.seed)
const workerCount = Math.min(Number(values.workers), games)
const botNames = values.bots.split(',')
const isBotName = (name: string): name is BotName => name in BOTS
if (botNames.length !== 2 || !botNames.every(isBotName)) {
	throw new Error(`--bots needs two of: ${Object.keys(BOTS).join(', ')}`)
}
const bots = botNames as [BotName, BotName]
const specs: GameSpec[] = Array.from({ length: games }, (_, index) => ({ seed: seed + index, bots }))

const startedAt = Date.now()
const records: GameRecord[] = []
await Promise.all(
	Array.from({ length: workerCount }, (_, workerIndex) => {
		const share = specs.filter((_spec, index) => index % workerCount === workerIndex)
		const worker = new Worker(new URL('./worker.ts', import.meta.url), { workerData: share })
		worker.on('message', (record: GameRecord) => {
			records.push(record)
			if (records.length % 250 === 0) process.stderr.write(`${records.length}/${games} games\n`)
		})
		return new Promise<void>((resolve, reject) => {
			worker.on('error', reject)
			worker.on('exit', () => resolve())
		})
	}),
)

const summary = summarise(records)
const seconds = (Date.now() - startedAt) / 1000
console.log(`Bots ${bots.join(' vs ')} | ${seconds.toFixed(1)}s`)
console.log(formatSummary(summary))

const resultsDir = new URL('../results/', import.meta.url)
mkdirSync(resultsDir, { recursive: true })
const stamp = new Date().toISOString().replaceAll(':', '-').slice(0, 19)
writeFileSync(
	new URL(`${stamp}-${bots.join('-')}.json`, resultsDir),
	JSON.stringify({ bots, seed, summary }, null, '\t'),
)
