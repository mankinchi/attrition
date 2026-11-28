import { BATTLEFIELDS } from './data/battlefields.ts'
import { CARDS } from './data/cards.ts'
import type {
	Ability,
	AbilitySlot,
	BattlefieldRule,
	CardDef,
	CardFilter,
	EffectContext,
	FieldCard,
	GameState,
	LaneIndex,
	PlayerId,
} from './types.ts'

const CARD_BY_ID = new Map(CARDS.map((card) => [card.id, card]))
const BATTLEFIELD_BY_ID = new Map(BATTLEFIELDS.map((battlefield) => [battlefield.id, battlefield]))

export const LANES: LaneIndex[] = [0, 1, 2]

export type FieldLocation = { uid: string; side: PlayerId; lane: LaneIndex; index: number; card: FieldCard }

export type ActiveAbility = { location: FieldLocation; ability: Ability; slot: AbilitySlot; abilityIndex: number }

export const getOpponent = (player: PlayerId): PlayerId => (player === 0 ? 1 : 0)

export const getDef = (state: GameState, uid: string): CardDef => {
	const def = CARD_BY_ID.get(state.cards[uid]?.defId ?? '')
	if (!def) throw new Error(`Unknown card instance ${uid}`)
	return def
}

export const getRuleForLane = (state: GameState, lane: LaneIndex): BattlefieldRule => {
	const battlefield = BATTLEFIELD_BY_ID.get(state.lanes[lane]?.battlefield ?? '')
	if (!battlefield) throw new Error(`Unknown battlefield in lane ${lane}`)
	return battlefield.rule
}

export const getStack = (state: GameState, lane: LaneIndex, side: PlayerId) => {
	const stack = state.lanes[lane]?.stacks[side]
	if (!stack) throw new Error(`No stack for lane ${lane}`)
	return stack
}

export const listFieldCards = (state: GameState) => {
	const locations: FieldLocation[] = []
	state.lanes.forEach((laneState, lane) => {
		for (const side of [0, 1] as const) {
			laneState.stacks[side].forEach((card, index) => {
				locations.push({ uid: card.uid, side, lane: lane as LaneIndex, index, card })
			})
		}
	})
	return locations
}

export const findOnField = (state: GameState, uid: string) =>
	listFieldCards(state).find((location) => location.uid === uid) ?? null

export const isUncovered = (state: GameState, location: FieldLocation) =>
	location.index === getStack(state, location.lane, location.side).length - 1

export const isExposed = (state: GameState, location: FieldLocation) =>
	location.card.faceUp && isUncovered(state, location)

export const isSlotActive = (state: GameState, location: FieldLocation, slot: AbilitySlot) => {
	if (!location.card.faceUp) return false
	const rule = getRuleForLane(state, location.lane)
	if (slot === 'presence') return rule.kind !== 'noPresence'
	return rule.kind !== 'noStance' && isUncovered(state, location)
}

export const listActiveAbilities = (state: GameState) => {
	const active: ActiveAbility[] = []
	for (const location of listFieldCards(state)) {
		const def = getDef(state, location.uid)
		for (const slot of ['presence', 'stance'] as const) {
			const abilities = def[slot]
			if (!abilities || !isSlotActive(state, location, slot)) continue
			for (const [abilityIndex, ability] of abilities.entries()) active.push({ location, ability, slot, abilityIndex })
		}
	}
	return active
}

export const getContextForLocation = (location: FieldLocation): EffectContext & { source: string } => ({
	controller: location.side,
	source: location.uid,
	lane: location.lane,
})

export const isProtectedFrom = (
	state: GameState,
	target: FieldLocation,
	controller: PlayerId,
	abilities = listActiveAbilities(state),
) => {
	if (target.side === controller) return false
	return abilities.some(({ location, ability }) => {
		if (ability.kind !== 'protect') return false
		if (ability.applies === 'self') return location.uid === target.uid
		return location.side === target.side && location.lane === target.lane && !isUncovered(state, target)
	})
}

export const matchesFilter = (
	state: GameState,
	filter: CardFilter,
	target: FieldLocation,
	ctx: EffectContext,
	getValue: (location: FieldLocation) => number,
) => {
	const side = filter.side ?? 'any'
	if (side === 'own' && target.side !== ctx.controller) return false
	if (side === 'opposing' && target.side === ctx.controller) return false
	if (filter.lane === 'this' && target.lane !== ctx.lane) return false
	if ((filter.reach ?? 'uncovered') === 'uncovered' && !isUncovered(state, target)) return false
	if (filter.reach === 'covered' && isUncovered(state, target)) return false
	if (filter.facing === 'up' && !target.card.faceUp) return false
	if (filter.facing === 'down' && target.card.faceUp) return false
	if (filter.other && target.uid === ctx.source) return false
	if (filter.species) {
		if (!target.card.faceUp || !ctx.source) return false
		const isSame = getDef(state, target.uid).species === getDef(state, ctx.source).species
		if (isSame !== (filter.species === 'same')) return false
	}
	if (filter.printedMax !== undefined) {
		if (!target.card.faceUp || getDef(state, target.uid).value > filter.printedMax) return false
	}
	if (filter.maxValue !== undefined) {
		const max = filter.maxValue === 'lastValue' ? (ctx.lastValue ?? -1) : filter.maxValue
		if (getValue(target) > max) return false
	}
	return true
}
