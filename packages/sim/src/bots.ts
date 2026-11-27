import { type Action, applyAction, type GameState, getLegalActions, type PlayerId } from '@attrition/engine'
import { uniformInt } from 'pure-rand/distribution/uniformInt'
import { xoroshiro128plus } from 'pure-rand/generator/xoroshiro128plus'
import type { RandomGenerator } from 'pure-rand/types/RandomGenerator'
import { evaluateState } from './heuristic.ts'
import { sampleWorld } from './world.ts'

type Bot = (state: GameState, generator: RandomGenerator) => Action

const LOOKAHEAD_CANDIDATES = 4
const LOOKAHEAD_WORLDS = 12
const LOOKAHEAD_TURNS = 2

const getActingPlayer = (state: GameState): PlayerId => {
	if (!state.pending) throw new Error('No pending choice')
	return state.pending.player
}

const rankActions = (state: GameState, generator: RandomGenerator) => {
	const player = getActingPlayer(state)
	const world = sampleWorld(state, player, generator)
	const rankedActions = getLegalActions(state).map((action) => ({
		action,
		score: evaluateState(applyAction(world, action), player) + uniformInt(generator, 0, 99) / 1000,
	}))
	return rankedActions.toSorted((a, b) => b.score - a.score)
}

const pickBest = (scored: { action: Action; score: number }[]) => {
	const [best] = scored.toSorted((a, b) => b.score - a.score)
	if (!best) throw new Error('No legal actions')
	return best.action
}

const playRandom: Bot = (state, generator) => {
	const actions = getLegalActions(state)
	const action = actions[uniformInt(generator, 0, actions.length - 1)]
	if (!action) throw new Error('No legal actions')
	return action
}

const playGreedy: Bot = (state, generator) => pickBest(rankActions(state, generator))

const rollOut = (world: GameState, generator: RandomGenerator) => {
	let state = world
	const endTurn = state.turn + LOOKAHEAD_TURNS
	while (state.phase !== 'over' && state.turn < endTurn) state = applyAction(state, playGreedy(state, generator))
	return state
}

const playLookahead: Bot = (state, generator) => {
	const player = getActingPlayer(state)
	const rankedActions = rankActions(state, generator)
	if (rankedActions.length <= 1 || state.pending?.prompt !== 'mainAction') return pickBest(rankedActions)
	const worlds = Array.from({ length: LOOKAHEAD_WORLDS }, () => ({
		world: sampleWorld(state, player, generator),
		seed: uniformInt(generator, 0, 2 ** 31 - 1),
	}))
	return pickBest(
		rankedActions.slice(0, LOOKAHEAD_CANDIDATES).map(({ action }) => ({
			action,
			score:
				worlds.reduce(
					(sum, { world, seed }) =>
						sum + evaluateState(rollOut(applyAction(world, action), xoroshiro128plus(seed)), player),
					0,
				) / worlds.length,
		})),
	)
}

export const BOTS = { random: playRandom, greedy: playGreedy, lookahead: playLookahead } satisfies Record<string, Bot>

export type BotName = keyof typeof BOTS
