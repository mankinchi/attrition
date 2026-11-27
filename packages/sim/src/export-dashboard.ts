import { CARDS, SPECIES } from '@attrition/engine'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { RESULTS_DIR } from './results.ts'
import { isFirstPlayerFavoured, isLaneShareLopsided, isLopsided } from './stats.ts'
import TUNED_WEIGHTS from './tuned-weights.json' with { type: 'json' }

type Rate = { key: string; games: number; winRate: number }
type RunFile = {
	label?: string
	bots: string[]
	summary: {
		games: number
		draws: number
		firstPlayerWinRate: number
		turns: { mean: number }
		species: Rate[]
		subfactions: Rate[]
		speciesDecks?: Rate[]
		speciesMatchups?: Rate[]
		battlefields?: {
			id: string
			name: string
			games: number
			firstPlayerWinRate: number
			laneWinsPerGame: number
			firstPlayerLaneWinShare: number
			laneShares: Rate[]
		}[]
		cards: {
			id: string
			playsPerDeck: number
			faceUpShare: number
			winRateWhenPlayedUp?: number
			winRateWhenNotPlayedUp?: number
		}[]
	}
}
type LadderFile = { tunedWeights?: unknown; results: Rate[] }

const TARGET_LOW = 0.45
const TARGET_HIGH = 0.55
const RATING_STEPS = 2000
const RATING_STEP_SIZE = 0.05
const ELO_PER_LOG_ODDS = 400 / Math.LN10
const PSEUDO_POINTS = 0.5
const PSEUDO_GAMES = 1

const outDir = new URL('../dashboard/', import.meta.url)
mkdirSync(outDir, { recursive: true })

const files = readdirSync(RESULTS_DIR)
	.filter((name) => name.endsWith('.json'))
	.toSorted()
const readJson = <T>(name: string) => JSON.parse(readFileSync(new URL(name, RESULTS_DIR), 'utf8')) as T
const runs = files
	.filter((name) => !name.endsWith('-ladder.json'))
	.map((name) => ({ name, run: readJson<RunFile>(name) }))
const labelledRuns = runs.filter(({ run }) => run.label && run.bots.every((bot) => bot === 'tuned'))
const current = labelledRuns.at(-1)
if (!current) throw new Error('No labelled tuned run in results/')

const getSpeciesName = (id: string) => SPECIES.find((species) => species.id === id)?.name ?? id
const getStatusForWinRate = (winRate: number) => {
	if (winRate > TARGET_HIGH) return 'high'
	if (winRate < TARGET_LOW) return 'low'
	return 'in range'
}

const writeRows = (name: string, rows: unknown[]) => writeFileSync(new URL(name, outDir), JSON.stringify(rows))

writeRows('current.json', [
	{
		round: current.run.label,
		games: current.run.summary.games,
		firstPlayerWinRate: current.run.summary.firstPlayerWinRate,
		meanTurns: current.run.summary.turns.mean,
		subfactionsInRange: current.run.summary.subfactions.filter((row) => getStatusForWinRate(row.winRate) === 'in range')
			.length,
		subfactionCount: current.run.summary.subfactions.length,
	},
])

writeRows(
	'species.json',
	current.run.summary.species.map((row) => ({
		species: getSpeciesName(row.key),
		winRate: row.winRate,
		games: row.games,
		status: getStatusForWinRate(row.winRate),
	})),
)

writeRows(
	'subfactions.json',
	current.run.summary.subfactions.map((row) => {
		const [species = '', subfaction = ''] = row.key.split('/')
		return {
			key: row.key,
			species: getSpeciesName(species),
			subfaction,
			winRate: row.winRate,
			games: row.games,
			status: getStatusForWinRate(row.winRate),
		}
	}),
)

writeRows(
	'history.json',
	labelledRuns.flatMap(({ run }, order) =>
		run.summary.subfactions.map((row) => ({ round: run.label, order: order + 1, key: row.key, winRate: row.winRate })),
	),
)

writeRows(
	'runs.json',
	runs.map(({ name, run }) => ({
		run: name.replace('.json', ''),
		label: run.label ?? '',
		bots: run.bots.join(' vs '),
		games: run.summary.games,
		firstPlayerWinRate: run.summary.firstPlayerWinRate,
		meanTurns: run.summary.turns.mean,
		drawRate: run.summary.draws / run.summary.games,
	})),
)

writeRows(
	'cards.json',
	current.run.summary.cards.map((row) => {
		const card = CARDS.find((entry) => entry.id === row.id)
		return {
			id: row.id,
			name: card?.name ?? row.id,
			species: getSpeciesName(card?.species ?? ''),
			group: card?.group ?? '',
			value: card?.value ?? 0,
			playsPerDeck: row.playsPerDeck,
			faceUpShare: row.faceUpShare,
			winRateWhenPlayedUp: row.winRateWhenPlayedUp ?? null,
			winRateWhenNotPlayedUp: row.winRateWhenNotPlayedUp ?? null,
		}
	}),
)

writeRows(
	'species-matchups.json',
	(current.run.summary.speciesMatchups ?? []).map((row) => {
		const [species = '', opponent = ''] = row.key.split(' vs ')
		return {
			species: getSpeciesName(species),
			opponent: getSpeciesName(opponent),
			winRate: row.winRate,
			games: row.games,
			lopsided: isLopsided(row.winRate),
		}
	}),
)

writeRows(
	'battlefields.json',
	(current.run.summary.battlefields ?? []).flatMap((battlefield) => [
		{
			battlefield: battlefield.name,
			subject: 'First player',
			measure: 'games won',
			winRate: battlefield.firstPlayerWinRate,
			games: battlefield.games,
			laneWinsPerGame: battlefield.laneWinsPerGame,
			firstPlayerLaneWinShare: battlefield.firstPlayerLaneWinShare,
			lanes: null,
			lopsided: isFirstPlayerFavoured(battlefield.firstPlayerWinRate),
		},
		...battlefield.laneShares.map((row) => ({
			battlefield: battlefield.name,
			subject: getSpeciesName(row.key),
			measure: 'contested lanes won',
			winRate: row.winRate,
			games: null,
			lanes: row.games,
			laneWinsPerGame: null,
			firstPlayerLaneWinShare: null,
			lopsided: isLaneShareLopsided(row.winRate),
		})),
	]),
)

writeRows(
	'decks.json',
	(current.run.summary.speciesDecks ?? []).map((row, index, rows) => ({
		deck: row.key
			.split(' + ')
			.map((id) => getSpeciesName(id))
			.join(' + '),
		winRate: row.winRate,
		games: row.games,
		rank: index < 3 ? 'best' : index >= rows.length - 3 ? 'worst' : '',
	})),
)

const pairings = new Map<string, Rate>()
for (const name of files.filter((file) => file.endsWith('-ladder.json'))) {
	const ladder = readJson<LadderFile>(name)
	if (JSON.stringify(ladder.tunedWeights) !== JSON.stringify(TUNED_WEIGHTS)) continue
	for (const row of ladder.results) pairings.set(row.key, row)
}
const matchups = [...pairings.values()].map((row) => {
	const [bot = '', opponent = ''] = row.key.split(' vs ')
	return { bot, opponent, winRate: row.winRate, games: row.games }
})
writeRows('matchups.json', matchups)

const bots = [...new Set(matchups.map((row) => row.bot))]
const ratings = new Map(bots.map((bot) => [bot, 0]))
for (let step = 0; step < RATING_STEPS; step++) {
	for (const row of matchups) {
		const diff = (ratings.get(row.bot) ?? 0) - (ratings.get(row.opponent) ?? 0)
		const expected = 1 / (1 + Math.exp(-diff))
		const shrunkRate = (row.winRate * row.games + PSEUDO_POINTS) / (row.games + PSEUDO_GAMES)
		ratings.set(row.bot, (ratings.get(row.bot) ?? 0) + RATING_STEP_SIZE * (shrunkRate - expected))
	}
}
const randomRating = ratings.get('random') ?? 0
writeRows(
	'bots.json',
	bots
		.map((bot) => ({
			bot,
			rating: Math.round(((ratings.get(bot) ?? 0) - randomRating) * ELO_PER_LOG_ODDS),
			games: matchups.filter((row) => row.bot === bot).reduce((sum, row) => sum + row.games, 0),
		}))
		.toSorted((a, b) => b.rating - a.rating),
)

console.log(`Exported dashboard data from ${current.name} (${current.run.label})`)
