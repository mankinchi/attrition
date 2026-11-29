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
import type { Condition, EffectContext, GameState, LaneIndex, PlayerId, SpeciesId, ValueCount } from './types.ts'

export type ValuePart = { amount: number; source: 'base' | 'battlefield' | FieldLocation }

const countFaceUpOfSpecies = (state: GameState, side: PlayerId, species: SpeciesId) =>
	listFieldCards(state).filter(
		(location) => location.side === side && location.card.faceUp && getDef(state, location.uid).species === species,
	).length

const getCountForValueAmount = (state: GameState, per: ValueCount, owner: FieldLocation) => {
	const ownerState = state.players[owner.side]
	const species = getDef(state, owner.uid).species
	switch (per) {
		case 'ownScrap':
			return ownerState.scrap.length
		case 'ownHand':
			return ownerState.hand.length
		case 'ownMarks':
			return ownerState.marks.filter(Boolean).length
		case 'otherOwnSpeciesFaceUp':
			return countFaceUpOfSpecies(state, owner.side, species) - 1
		case 'faceUpNonSpeciesInStack':
			return getStack(state, owner.lane, owner.side).filter(
				(card) => card.faceUp && getDef(state, card.uid).species !== species,
			).length
		case 'emptyOwnLanes':
			return LANES.filter((lane) => lane !== owner.lane && getStack(state, lane, owner.side).length === 0).length
	}
}

export const isConditionMet = (state: GameState, condition: Condition, ctx: EffectContext) => {
	if (condition.kind === 'selfCovered') {
		const owner = ctx.source ? findOnField(state, ctx.source) : null
		return owner !== null && !isUncovered(state, owner)
	}
	if (condition.kind === 'handAtMost') return state.players[ctx.controller].hand.length <= condition.count
	if (condition.kind === 'fewerMarks') {
		const countMarks = (side: PlayerId) => state.players[side].marks.filter(Boolean).length
		return countMarks(ctx.controller) < countMarks(getOpponent(ctx.controller))
	}
	if (condition.kind === 'speciesFaceUpAtLeast') {
		if (!ctx.source) return false
		return countFaceUpOfSpecies(state, ctx.controller, getDef(state, ctx.source).species) >= condition.count
	}
	if (ctx.lane === undefined) return false
	const ahead =
		getLaneTotal(state, ctx.lane, ctx.controller) > getLaneTotal(state, ctx.lane, getOpponent(ctx.controller))
	return condition.kind === 'aheadInLane' ? ahead : !ahead
}

const getValueWith = (
	state: GameState,
	location: FieldLocation,
	abilities: ActiveAbility[],
	parts?: ValuePart[],
): number => {
	let value = 0
	const add = (amount: number, source: ValuePart['source']) => {
		value += amount
		if (amount !== 0 || source === 'base') parts?.push({ amount, source })
	}
	const rule = getRuleForLane(state, location.lane)
	if (location.card.faceUp) add(getDef(state, location.uid).value, 'base')
	else {
		add(FACE_DOWN_VALUE, 'base')
		if (rule.kind === 'faceDownBonus') add(rule.amount, 'battlefield')
	}
	if (rule.kind === 'uncoveredBonus' && isUncovered(state, location)) add(rule.amount, 'battlefield')
	for (const { location: owner, ability } of abilities) {
		if (ability.kind === 'faceDownBonus') {
			if (location.card.faceUp || owner.side !== location.side) continue
			if (ability.lane === 'this' && owner.lane !== location.lane) continue
			add(ability.amount, owner)
			continue
		}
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
		if (typeof amount === 'number') add(amount, owner)
		else if (amount.per === 'cardsUnderSelf') add(amount.amount * owner.index, owner)
		else if (amount.per === 'opposingUncoveredPrinted') {
			const top = getStack(state, owner.lane, getOpponent(owner.side)).at(-1)
			if (top?.faceUp) add(getDef(state, top.uid).value, owner)
		} else add(Math.floor(getCountForValueAmount(state, amount.per, owner) / amount.every) * amount.amount, owner)
	}
	return Math.max(0, value)
}

export const getCardValue = (
	state: GameState,
	location: FieldLocation,
	abilities = listActiveAbilities(state),
	parts?: ValuePart[],
) => getValueWith(state, location, abilities, parts)

export const getLaneTotal = (
	state: GameState,
	lane: LaneIndex,
	side: PlayerId,
	abilities = listActiveAbilities(state),
	parts?: ValuePart[],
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
				: ability.count === 'ownSpeciesFaceUp'
					? countFaceUpOfSpecies(state, side, getDef(state, owner.uid).species)
					: listFieldCards(state).filter((other) => other.lane === lane && !other.card.faceUp).length
		const amount = Math.floor(count / ability.every) * ability.amount
		total += amount
		if (amount !== 0) parts?.push({ amount, source: owner })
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
	return own >= getThreshold(state, lane) && own > theirs
}

export const getQualifyingLanes = (state: GameState, side: PlayerId) => {
	const totals = getLaneTotals(state)
	return LANES.filter((lane) => isQualifyingLane(state, lane, side, totals))
}
