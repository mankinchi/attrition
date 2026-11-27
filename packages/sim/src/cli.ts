import { parseArgs } from 'node:util'
import { BOTS, type BotName, isBotName } from './bots.ts'
import type { GameSpec } from './game.ts'
import { DEFAULT_WORKERS, runGames } from './pool.ts'
import { saveResult } from './results.ts'
import { formatSummary, summarise } from './stats.ts'

const { values } = parseArgs({
	options: {
		games: { type: 'string', default: '2000' },
		bots: { type: 'string', default: 'tuned,tuned' },
		seed: { type: 'string', default: '1' },
		workers: { type: 'string', default: String(DEFAULT_WORKERS) },
		label: { type: 'string' },
	},
})

const botNames = values.bots.split(',')
if (botNames.length !== 2 || !botNames.every(isBotName)) {
	throw new Error(`--bots needs two of: ${Object.keys(BOTS).join(', ')}`)
}
const bots = botNames as [BotName, BotName]
const seed = Number(values.seed)
const specs: GameSpec[] = Array.from({ length: Number(values.games) }, (_spec, index) => ({ seed: seed + index, bots }))

const startedAt = Date.now()
const summary = summarise(await runGames(specs, Number(values.workers)))
console.log(`Bots ${bots.join(' vs ')} | ${((Date.now() - startedAt) / 1000).toFixed(1)}s`)
console.log(formatSummary(summary))
saveResult(bots.join('-'), { label: values.label, bots, seed, summary })
