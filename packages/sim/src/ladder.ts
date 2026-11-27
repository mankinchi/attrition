import { getOpponent, SPECIES } from '@attrition/engine'
import { parseArgs } from 'node:util'
import { BOTS, isBotName } from './bots.ts'
import type { GameSpec } from './game.ts'
import { DEFAULT_WORKERS, runGames } from './pool.ts'
import { saveResult } from './results.ts'
import { addResult, getPointsFor, type Tally, toRates } from './stats.ts'
import TUNED_WEIGHTS from './tuned-weights.json' with { type: 'json' }

const { values } = parseArgs({
	options: {
		bots: { type: 'string', default: 'random,greedy,cardAware,tuned,rusher,spreader,bluffer,hoarder' },
		games: { type: 'string', default: '400' },
		seed: { type: 'string', default: '50000' },
		workers: { type: 'string', default: String(DEFAULT_WORKERS) },
	},
})

const bots = values.bots.split(',')
if (!bots.every(isBotName)) throw new Error(`--bots takes names from: ${Object.keys(BOTS).join(', ')}`)
const pairs = bots.flatMap((first, index) => bots.slice(index + 1).map((second) => [first, second] as const))
const gamesPerSide = Math.ceil(Number(values.games) / 2)

const specs: GameSpec[] = pairs.flatMap(([first, second]) =>
	Array.from({ length: gamesPerSide }, (_game, index): GameSpec[] => [
		{ seed: Number(values.seed) + index, bots: [first, second] },
		{ seed: Number(values.seed) + index, bots: [second, first] },
	]).flat(),
)

const startedAt = Date.now()
const records = await runGames(specs, Number(values.workers), 'ladder')
const results = new Map<string, Tally>()
const bySpecies = new Map<string, Tally>()
specs.forEach((spec, index) => {
	const record = records[index]
	if (!record) return
	for (const side of [0, 1] as const) {
		const key = `${spec.bots[side]} vs ${spec.bots[getOpponent(side)]}`
		const points = getPointsFor(record, side)
		addResult(results, key, points)
		for (const species of record.decks[side]?.species ?? []) addResult(bySpecies, `${key}|${species}`, points)
	}
})

const formatRate = (tally: Tally | undefined) => (tally ? `${((tally.points / tally.games) * 100).toFixed(0)}%` : '-')
const width = Math.max(...bots.map((bot) => bot.length)) + 2

console.log(`Ladder | ${gamesPerSide * 2} games per pairing | ${((Date.now() - startedAt) / 1000).toFixed(1)}s`)
console.log('\nRow bot win rate against column bot')
console.log(''.padEnd(width) + bots.map((bot) => bot.padStart(width)).join(''))
for (const row of bots) {
	console.log(
		row.padEnd(width) +
			bots
				.map((column) => (row === column ? '' : formatRate(results.get(`${row} vs ${column}`))).padStart(width))
				.join(''),
	)
}
console.log('\nWin rate of the row bot by the species it plays, against the previous bot in the list')
console.log(''.padEnd(28) + SPECIES.map((species) => species.id.padStart(13)).join(''))
for (const [first, second] of pairs.filter(([a, b]) => bots.indexOf(b) === bots.indexOf(a) + 1)) {
	const key = `${second} vs ${first}`
	console.log(
		key.padEnd(28) + SPECIES.map((species) => formatRate(bySpecies.get(`${key}|${species.id}`)).padStart(13)).join(''),
	)
}

saveResult('ladder', {
	bots,
	tunedWeights: TUNED_WEIGHTS,
	gamesPerPairing: gamesPerSide * 2,
	results: toRates(results),
	bySpecies: toRates(bySpecies),
})
