import { applyAction, type GameState } from '@attrition/engine'
import { uniformInt } from 'pure-rand/distribution/uniformInt'
import { xoroshiro128plus } from 'pure-rand/generator/xoroshiro128plus'
import type { RandomGenerator } from 'pure-rand/types/RandomGenerator'
import { type Bot, createGreedyBot, getActingPlayer, pickBest, rankActions } from './greedy.ts'
import { evaluateState, type Weights } from './heuristic.ts'
import { sampleWorld } from './world.ts'

const CANDIDATES = 4
const WORLDS = 12
const TURNS = 2

export const createLookaheadBot = (weights: Weights): Bot => {
	const playGreedy = createGreedyBot(weights)
	const rollOut = (world: GameState, generator: RandomGenerator) => {
		let state = world
		const endTurn = state.turn + TURNS
		while (state.phase !== 'over' && state.turn < endTurn) state = applyAction(state, playGreedy(state, generator))
		return state
	}
	return (state, generator) => {
		const player = getActingPlayer(state)
		const rankedActions = rankActions(state, generator, weights)
		if (rankedActions.length <= 1 || state.pending?.prompt !== 'mainAction') return pickBest(rankedActions)
		const worlds = Array.from({ length: WORLDS }, () => ({
			world: sampleWorld(state, player, generator),
			seed: uniformInt(generator, 0, 2 ** 31 - 1),
		}))
		return pickBest(
			rankedActions.slice(0, CANDIDATES).map(({ action }) => ({
				action,
				score:
					worlds.reduce(
						(sum, { world, seed }) =>
							sum + evaluateState(rollOut(applyAction(world, action), xoroshiro128plus(seed)), player, weights),
						0,
					) / worlds.length,
			})),
		)
	}
}
