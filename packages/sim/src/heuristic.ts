import {
	applyAction,
	type GameState,
	FACE_DOWN_VALUE,
	getDef,
	getLaneTotals,
	getOpponent,
	getThreshold,
	HAND_SIZE,
	isQualifyingLane,
	type LaneIndex,
	LANES,
	listActiveAbilities,
	type PlayerId,
} from '@attrition/engine'

export type Weights = {
	mark: number
	qualifying: number
	breachLane: number
	progress: number
	lead: number
	handCard: number
	handQuality: number
	activeAbility: number
	faceDown: number
	focus: number
	spread: number
}

const WIN_SCORE = 10_000

export const BASE_WEIGHTS: Weights = {
	mark: 120,
	qualifying: 45,
	breachLane: 0.35,
	progress: 4,
	lead: 1.5,
	handCard: 2.5,
	handQuality: 0,
	activeAbility: 0,
	faceDown: 0,
	focus: 0,
	spread: 0,
}

export const CARD_AWARE_WEIGHTS: Weights = { ...BASE_WEIGHTS, handCard: 1, handQuality: 0.8, activeAbility: 2 }

const scoreLaneFor = (
	state: GameState,
	lane: LaneIndex,
	side: PlayerId,
	totals: ReturnType<typeof getLaneTotals>,
	weights: Weights,
) => {
	const own = totals[lane]?.[side] ?? 0
	const theirs = totals[lane]?.[getOpponent(side)] ?? 0
	const threshold = getThreshold(state, lane)
	let score =
		Math.min(own, threshold) * weights.progress + Math.max(-threshold, Math.min(threshold, own - theirs)) * weights.lead
	if (isQualifyingLane(state, lane, side, totals)) score += weights.qualifying
	return state.players[side].marks[lane] ? score * weights.breachLane : score
}

const getHandQualityFor = (state: GameState, player: PlayerId) =>
	state.players[player].hand.reduce((sum, uid) => {
		const def = getDef(state, uid)
		const playableFaceUp = LANES.some((lane) =>
			[state.players[0].banners[lane], state.players[1].banners[lane]].includes(def.species),
		)
		return sum + Math.max(FACE_DOWN_VALUE, playableFaceUp ? def.value : 0)
	}, 0)

export const evaluateState = (state: GameState, player: PlayerId, weights: Weights): number => {
	if (state.winner === player) return WIN_SCORE
	if (state.winner !== null && state.winner !== 'draw') return -WIN_SCORE
	if (state.phase !== 'play') return 0
	const pending = state.pending
	if (pending?.prompt === 'winLane') {
		const outcomes = pending.options.map((_option, index) =>
			evaluateState(applyAction(state, { player: pending.player, picks: [index] }), player, weights),
		)
		return pending.player === player ? Math.max(...outcomes) : Math.min(...outcomes)
	}
	const totals = getLaneTotals(state)
	const abilities = weights.activeAbility === 0 ? [] : listActiveAbilities(state)
	let score = weights.handQuality * getHandQualityFor(state, player)
	for (const side of [player, getOpponent(player)]) {
		const sign = side === player ? 1 : -1
		const sideState = state.players[side]
		const progress = LANES.map((lane) => Math.min(totals[lane]?.[side] ?? 0, getThreshold(state, lane)))
		score += sign * sideState.marks.filter(Boolean).length * weights.mark
		score += sign * Math.min(sideState.hand.length, HAND_SIZE) * weights.handCard
		score += sign * abilities.filter(({ location }) => location.side === side).length * weights.activeAbility
		score += sign * weights.focus * Math.max(...progress)
		score += sign * weights.spread * Math.min(...progress)
		for (const lane of LANES) score += sign * scoreLaneFor(state, lane, side, totals, weights)
	}
	const ownFaceDown = state.lanes.flatMap((lane) => lane.stacks[player]).filter((card) => !card.faceUp).length
	return score + ownFaceDown * weights.faceDown
}
