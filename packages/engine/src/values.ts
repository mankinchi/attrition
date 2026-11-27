import {
	type ActiveAbility,
	type FieldLocation,
	findOnField,
	getContextForLocation,
	getDef,
	getOpponent,
	getRuleForLane,
	getStack,
	isProtectedFrom,
	isUncovered,
	LANES,
	listActiveAbilities,
	listFieldCards,
	matchesFilter,
} from './board.ts'
import { FACE_DOWN_VALUE, LANE_THRESHOLD } from './data/rules.ts'
import type { Condition, EffectContext, GameState, LaneIndex, PlayerId } from './types.ts'

const getFaceDownBase = (state: GameState, location: FieldLocation, abilities: ActiveAbility[]) => {
	const rule = getRuleForLane(state, location.lane)
	const candidates = [FACE_DOWN_VALUE]
	if (rule.kind === 'faceDownWorth') candidates.push(rule.value)
	for (const { location: owner, ability } of abilities) {
		if (ability.kind !== 'faceDownWorth' || owner.side !== location.side) continue
		if (ability.lane === 'this' && owner.lane !== location.lane) continue
		candidates.push(ability.value)
	}
	return Math.max(...candidates)
}

export const isConditionMet = (state: GameState, condition: Condition, ctx: EffectContext) => {
	if (condition.kind === 'selfCovered') {
		const owner = ctx.source ? findOnField(state, ctx.source) : null
		return owner !== null && !isUncovered(state, owner)
	}
	if (condition.kind === 'handAtMost') return state.players[ctx.controller].hand.length <= condition.count
	if (ctx.lane === undefined) return false
	return getLaneTotal(state, ctx.lane, ctx.controller) > getLaneTotal(state, ctx.lane, getOpponent(ctx.controller))
}

const getValueWith = (state: GameState, location: FieldLocation, abilities: ActiveAbility[]): number => {
	let value = location.card.faceUp ? getDef(state, location.uid).value : getFaceDownBase(state, location, abilities)
	const rule = getRuleForLane(state, location.lane)
	if (rule.kind === 'uncoveredBonus' && isUncovered(state, location)) value += rule.amount
	for (const { location: owner, ability } of abilities) {
		if (ability.kind !== 'modifyValue') continue
		if (ability.applies === 'self') {
			if (owner.uid !== location.uid) continue
		} else if (
			!matchesFilter(state, ability.applies, location, getContextForLocation(owner), (other) =>
				getValueWith(state, other, abilities),
			) ||
			isProtectedFrom(state, location, owner.side, abilities)
		) {
			continue
		}
		if (ability.condition && !isConditionMet(state, ability.condition, getContextForLocation(owner))) continue
		const { amount } = ability
		if (typeof amount === 'number') value += amount
		else if (amount.per === 'cardsUnderSelf') value += amount.amount * owner.index
		else {
			const ownerState = state.players[owner.side]
			const count = amount.per === 'ownScrap' ? ownerState.scrap.length : ownerState.hand.length
			value += Math.floor(count / amount.every) * amount.amount
		}
	}
	return Math.max(0, value)
}

export const getCardValue = (state: GameState, location: FieldLocation) =>
	getValueWith(state, location, listActiveAbilities(state))

export const getLaneTotal = (
	state: GameState,
	lane: LaneIndex,
	side: PlayerId,
	abilities = listActiveAbilities(state),
) => {
	const stack = getStack(state, lane, side)
	let total = 0
	stack.forEach((card, index) => {
		total += getValueWith(state, { uid: card.uid, side, lane, index, card }, abilities)
	})
	for (const { location: owner, ability } of abilities) {
		if (ability.kind !== 'laneTotal' || owner.side !== side || owner.lane !== lane) continue
		const count =
			ability.count === 'ownStackCards'
				? stack.length
				: listFieldCards(state).filter((other) => other.lane === lane && !other.card.faceUp).length
		total += Math.floor(count / ability.every) * ability.amount
	}
	return Math.max(0, total)
}

export const getThreshold = (state: GameState, lane: LaneIndex) => {
	const rule = getRuleForLane(state, lane)
	return LANE_THRESHOLD + (rule.kind === 'thresholdBonus' ? rule.amount : 0)
}

export const getLaneTotals = (state: GameState) => {
	const abilities = listActiveAbilities(state)
	return LANES.map(
		(lane) => [getLaneTotal(state, lane, 0, abilities), getLaneTotal(state, lane, 1, abilities)] as const,
	)
}

export const isQualifyingLane = (
	state: GameState,
	lane: LaneIndex,
	side: PlayerId,
	totals: ReturnType<typeof getLaneTotals>,
) => {
	const own = totals[lane]?.[side] ?? 0
	const theirs = totals[lane]?.[getOpponent(side)] ?? 0
	return own >= getThreshold(state, lane) && (own > theirs || (own === theirs && side !== state.firstPlayer))
}

export const getQualifyingLanes = (state: GameState, side: PlayerId) => {
	const totals = getLaneTotals(state)
	return LANES.filter((lane) => isQualifyingLane(state, lane, side, totals))
}
