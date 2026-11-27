import { type Action, applyAction, type GameState, getLegalActions, type PlayerId } from '@attrition/engine'
import { uniformInt } from 'pure-rand/distribution/uniformInt'
import type { RandomGenerator } from 'pure-rand/types/RandomGenerator'
import { evaluateState, type Weights } from './heuristic.ts'
import { sampleWorld } from './world.ts'

export type Bot = (state: GameState, generator: RandomGenerator) => Action

export const getActingPlayer = (state: GameState): PlayerId => {
	if (!state.pending) throw new Error('No pending choice')
	return state.pending.player
}

export const pickBest = (scored: { action: Action; score: number }[]) => {
	const [best] = scored.toSorted((a, b) => b.score - a.score)
	if (!best) throw new Error('No legal actions')
	return best.action
}

const FOLLOW_UP_DEPTH = 3

const scoreFollowUps = (state: GameState, player: PlayerId, weights: Weights, depth: number): number => {
	const pending = state.pending
	if (depth === 0 || !pending || pending.player !== player || pending.prompt === 'mainAction') {
		return evaluateState(state, player, weights)
	}
	return Math.max(
		...getLegalActions(state).map((action) => scoreFollowUps(applyAction(state, action), player, weights, depth - 1)),
	)
}

export const rankActions = (state: GameState, generator: RandomGenerator, weights: Weights) => {
	const player = getActingPlayer(state)
	const world = sampleWorld(state, player, generator)
	const rankedActions = getLegalActions(state).map((action) => ({
		action,
		score:
			scoreFollowUps(applyAction(world, action), player, weights, FOLLOW_UP_DEPTH) +
			uniformInt(generator, 0, 99) / 1000,
	}))
	return rankedActions.toSorted((a, b) => b.score - a.score)
}

export const createGreedyBot =
	(weights: Weights): Bot =>
	(state, generator) =>
		pickBest(rankActions(state, generator, weights))
