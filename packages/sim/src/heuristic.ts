import {
	type GameState,
	getLaneTotals,
	getOpponent,
	getThreshold,
	HAND_SIZE,
	type LaneIndex,
	LANES,
	type PlayerId,
} from '@attrition/engine'

export type Weights = {
	mark: number
	qualifying: number
	breachLane: number
	progress: number
	lead: number
	handCard: number
}

const WIN_SCORE = 10_000

export const DEFAULT_WEIGHTS: Weights = {
	mark: 120,
	qualifying: 45,
	breachLane: 0.35,
	progress: 4,
	lead: 1.5,
	handCard: 2.5,
}

const scoreLaneFor = (
	state: GameState,
	lane: LaneIndex,
	side: PlayerId,
	totals: readonly (readonly [number, number])[],
	weights: Weights,
) => {
	const own = totals[lane]?.[side] ?? 0
	const theirs = totals[lane]?.[getOpponent(side)] ?? 0
	const threshold = getThreshold(state, lane)
	let score =
		Math.min(own, threshold) * weights.progress + Math.max(-threshold, Math.min(threshold, own - theirs)) * weights.lead
	if (own >= threshold && own > theirs) score += weights.qualifying
	return state.players[side].marks[lane] ? score * weights.breachLane : score
}

export const evaluateState = (state: GameState, player: PlayerId, weights = DEFAULT_WEIGHTS) => {
	if (state.winner === player) return WIN_SCORE
	if (state.winner !== null && state.winner !== 'draw') return -WIN_SCORE
	const totals = getLaneTotals(state)
	let score = 0
	for (const side of [player, getOpponent(player)]) {
		const sign = side === player ? 1 : -1
		const sideState = state.players[side]
		score += sign * sideState.marks.filter(Boolean).length * weights.mark
		score += sign * Math.min(sideState.hand.length, HAND_SIZE) * weights.handCard
		for (const lane of LANES) score += sign * scoreLaneFor(state, lane, side, totals, weights)
	}
	return score
}
