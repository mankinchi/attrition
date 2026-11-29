import {
	type Action,
	applyAction,
	BATTLEFIELDS,
	createGame,
	type GameState,
	getDef,
	getLegalActions,
	type PlayerId,
	SPECIES,
} from '@attrition/engine'
import { BOTS } from '@attrition/sim/bots'
import { evaluateState } from '@attrition/sim/heuristic'
import TUNED_WEIGHTS from '@attrition/sim/tuned-weights' with { type: 'json' }
import { sampleWorld } from '@attrition/sim/world'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { xoroshiro128plus } from 'pure-rand/generator/xoroshiro128plus'
import { DATA_VERSION } from './data-version.ts'
import type { GameLog } from './rooms.ts'

const { values } = parseArgs({ options: { file: { type: 'string' }, worlds: { type: 'string', default: '12' } } })

/* oxlint-disable eslint(no-magic-numbers) -- report sizes */
const TOP_MISTAKES = 5
const MISTAKE_THRESHOLD = 15
/* oxlint-enable eslint(no-magic-numbers) */

const worldCount = Number(values.worlds)
if (!Number.isInteger(worldCount) || worldCount < 1) throw new Error('--worlds needs a whole number of at least 1')

const gamesDir = new URL('../data/games/', import.meta.url)
const latestFileName = (existsSync(gamesDir) ? readdirSync(gamesDir) : [])
	.filter((name) => name.endsWith('.json'))
	.toSorted()
	.at(-1)
const path = values.file ?? (latestFileName ? new URL(latestFileName, gamesDir) : null)
if (!path) throw new Error('No saved games in packages/server/data/games/')
const log = JSON.parse(readFileSync(path, 'utf8')) as GameLog
if (log.dataVersion !== DATA_VERSION) {
	throw new Error(`This game was played with different card data (${log.dataVersion}); it can't be replayed now.`)
}
const generator = xoroshiro128plus(log.seed)

const describeAction = (state: GameState, action: Action) => {
	const option = state.pending?.options[action.picks[0] ?? -1]
	if (!option) return 'skipped'
	if (option.kind === 'resupply') return 'Resupply'
	if (option.kind === 'play') {
		const battlefield = BATTLEFIELDS.find((entry) => entry.id === state.lanes[option.lane]?.battlefield)?.name
		return `${getDef(state, option.uid).name} face-${option.faceUp ? 'up' : 'down'} in ${battlefield}`
	}
	return option.kind
}

const settleMoverChoices = (start: GameState, mover: PlayerId) => {
	let state = start
	while (state.pending && state.pending.player === mover && state.pending.prompt !== 'mainAction') {
		state = applyAction(state, BOTS.tuned(state, generator))
	}
	return state
}

const scoreActions = (state: GameState, mover: PlayerId) => {
	const worlds = Array.from({ length: worldCount }, () => sampleWorld(state, mover, generator))
	return getLegalActions(state).map((action) => ({
		action,
		score:
			worlds.reduce(
				(sum, world) =>
					sum + evaluateState(settleMoverChoices(applyAction(world, action), mover), mover, TUNED_WEIGHTS),
				0,
			) / worlds.length,
	}))
}

type Decision = { turn: number; player: PlayerId; chosen: string; best: string; botAgrees: boolean; regret: number }

let state = createGame({ seed: log.seed, setup: log.setup, alwaysAsk: log.alwaysAsk })
const decisions: Decision[] = []
for (const move of log.moves) {
	const isHumanMain =
		state.pending?.prompt === 'mainAction' && log.seats[move.player]?.bot === null && getLegalActions(state).length > 1
	if (isHumanMain) {
		const scored = scoreActions(state, move.player)
		const best = scored.reduce((top, entry) => (entry.score > top.score ? entry : top))
		const chosen = scored.find((entry) => entry.action.picks.join() === move.picks.join())
		const botAction = BOTS.ismcts(state, generator)
		decisions.push({
			turn: state.turn,
			player: move.player,
			chosen: describeAction(state, move),
			best: describeAction(state, best.action),
			botAgrees: botAction.picks.join() === move.picks.join(),
			regret: best.score - (chosen?.score ?? best.score),
		})
	}
	state = applyAction(state, move)
}

const getSpeciesName = (id: string) => SPECIES.find((entry) => entry.id === id)?.name ?? id
console.log(`# Game ${log.code} · ${log.startedAt.slice(0, 16).replace('T', ' ')}`)
console.log(
	`Result: ${log.winner === null ? 'unfinished' : log.winner === 'draw' ? 'draw' : `${log.seats[log.winner]?.name} won`} after ${state.turn} turns`,
)
console.log(
	`Battlefields: ${state.lanes.map((lane) => BATTLEFIELDS.find((entry) => entry.id === lane.battlefield)?.name).join(', ')}`,
)
for (const seat of [0, 1] as const) {
	const player = state.players[seat]
	const decks = player.species.map((id) => `${getSpeciesName(id)} (${player.subfactions[id]})`).join(', ')
	const bot = log.seats[seat]?.bot
	console.log(
		`- ${log.seats[seat]?.name}${bot ? ` [bot: ${bot}]` : ''}: ${decks}; marks ${player.marks.filter(Boolean).length}/3`,
	)
}

for (const seat of [0, 1] as const) {
	const seatDecisions = decisions.filter((decision) => decision.player === seat)
	if (seatDecisions.length === 0) continue
	const agreement = seatDecisions.filter((decision) => decision.botAgrees).length / seatDecisions.length
	console.log(`\n## ${log.seats[seat]?.name}: ${seatDecisions.length} main moves`)
	console.log(`Matched the search bot on ${(agreement * 100).toFixed(0)}% of moves.`)
	console.log(
		`Face-down plays: ${seatDecisions.filter((decision) => decision.chosen.includes('face-down')).length}, Resupplies: ${seatDecisions.filter((decision) => decision.chosen === 'Resupply').length}`,
	)
	const mistakes = seatDecisions
		.filter((decision) => decision.regret >= MISTAKE_THRESHOLD)
		.toSorted((a, b) => b.regret - a.regret)
		.slice(0, TOP_MISTAKES)
	console.log(
		mistakes.length === 0
			? 'No big swings: every move scored close to the best option.'
			: 'Biggest swings (board-score points lost against the best move):',
	)
	for (const mistake of mistakes) {
		console.log(
			`- Turn ${mistake.turn}: played ${mistake.chosen}; stronger was ${mistake.best} (−${mistake.regret.toFixed(0)})`,
		)
	}
}
