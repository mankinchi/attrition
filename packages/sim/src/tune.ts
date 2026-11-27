import { writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { uniformInt } from 'pure-rand/distribution/uniformInt'
import { xoroshiro128plus } from 'pure-rand/generator/xoroshiro128plus'
import type { RandomGenerator } from 'pure-rand/types/RandomGenerator'
import type { GameRecord, GameSpec } from './game.ts'
import type { Weights } from './heuristic.ts'
import { DEFAULT_WORKERS, runGames } from './pool.ts'
import TUNED_WEIGHTS from './tuned-weights.json' with { type: 'json' }

const { values } = parseArgs({
	options: {
		generations: { type: 'string', default: '20' },
		mutants: { type: 'string', default: '8' },
		games: { type: 'string', default: '300' },
		seed: { type: 'string', default: '1' },
		workers: { type: 'string', default: String(DEFAULT_WORKERS) },
	},
})

/* oxlint-disable eslint(no-magic-numbers) -- search settings */
const MUTATION_RATE = 0.5
const MUTATION_SPREAD = 0.35
const ZERO_WEIGHT_STEP = 1
const ADOPT_RATE = 0.54
const CONFIRM_RATE = 0.52
const CONFIRM_GAMES_FACTOR = 2
/* oxlint-enable eslint(no-magic-numbers) */

const generator = xoroshiro128plus(Number(values.seed))
const gamesPerSide = Math.ceil(Number(values.games) / 2)
let seedCursor = Number(values.seed) * 1_000_000

const sampleNormal = (random: RandomGenerator) => {
	const u = (uniformInt(random, 1, 2 ** 30) / 2 ** 30) * 2 * Math.PI
	const v = uniformInt(random, 1, 2 ** 30) / 2 ** 30
	return Math.sqrt(-2 * Math.log(v)) * Math.cos(u)
}

const mutate = (weights: Weights): Weights => {
	const mutant = { ...weights }
	for (const key of Object.keys(mutant) as (keyof Weights)[]) {
		if (uniformInt(generator, 0, 999) / 1000 > MUTATION_RATE) continue
		mutant[key] =
			mutant[key] === 0
				? sampleNormal(generator) * ZERO_WEIGHT_STEP
				: mutant[key] * Math.exp(sampleNormal(generator) * MUTATION_SPREAD)
	}
	return mutant
}

const buildMatchSpecs = (challenger: Weights, champion: Weights, firstSeed: number, pairs: number): GameSpec[] =>
	Array.from({ length: pairs }, (_pair, index): GameSpec[] => [
		{ seed: firstSeed + index, bots: [challenger, champion] },
		{ seed: firstSeed + index, bots: [champion, challenger] },
	]).flat()

const getChallengerRate = (records: GameRecord[], offset: number, games: number) => {
	let points = 0
	for (let index = 0; index < games; index++) {
		const record = records[offset + index]
		const challengerSide = index % 2 === 0 ? 0 : 1
		if (!record) continue
		points += record.winner === 'draw' ? 0.5 : record.winner === challengerSide ? 1 : 0
	}
	return points / games
}

let champion: Weights = TUNED_WEIGHTS
for (let generation = 1; generation <= Number(values.generations); generation++) {
	const mutants = Array.from({ length: Number(values.mutants) }, () => mutate(champion))
	const generationSeed = seedCursor
	seedCursor += gamesPerSide
	const records = await runGames(
		mutants.flatMap((mutant) => buildMatchSpecs(mutant, champion, generationSeed, gamesPerSide)),
		Number(values.workers),
		`generation ${generation}`,
	)
	const rates = mutants.map((mutant, index) => ({
		mutant,
		rate: getChallengerRate(records, index * gamesPerSide * 2, gamesPerSide * 2),
	}))
	const [best] = rates.toSorted((a, b) => b.rate - a.rate)
	if (!best) break
	let verdict = 'kept champion'
	if (best.rate >= ADOPT_RATE) {
		const confirmPairs = gamesPerSide * CONFIRM_GAMES_FACTOR
		const confirmRecords = await runGames(
			buildMatchSpecs(best.mutant, champion, seedCursor, confirmPairs),
			Number(values.workers),
			'confirm',
		)
		seedCursor += confirmPairs
		const confirmRate = getChallengerRate(confirmRecords, 0, confirmPairs * 2)
		if (confirmRate >= CONFIRM_RATE) {
			champion = best.mutant
			verdict = `adopted (confirm ${(confirmRate * 100).toFixed(1)}%)`
		}
	}
	console.log(`gen ${generation}: best mutant ${(best.rate * 100).toFixed(1)}% -> ${verdict}`)
}

writeFileSync(new URL('./tuned-weights.json', import.meta.url), `${JSON.stringify(champion, null, '\t')}\n`)
console.log(JSON.stringify(champion, null, 2))
