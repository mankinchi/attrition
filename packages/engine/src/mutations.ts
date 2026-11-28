import {
	type FieldLocation,
	findOnField,
	getContextForLocation,
	getDef,
	getOpponent,
	getRuleForLane,
	getStack,
	isExposed,
	isUncovered,
	listActiveAbilities,
	listFieldCards,
} from './board.ts'
import { shuffleInPlace } from './rng.ts'
import type { Effect, EffectContext, GameEventTrigger, GameState, LaneIndex, PlayerId, QueuedTrigger } from './types.ts'

type SortableTrigger = { trigger: QueuedTrigger; side: PlayerId; lane: LaneIndex; index: number }

export const pushEffects = (state: GameState, effects: Effect[], ctx: EffectContext) => {
	state.work.unshift(...effects.map((effect) => ({ effect, ctx: { ...ctx }, stage: 0 })))
}

const enqueueSorted = (state: GameState, triggers: SortableTrigger[]) => {
	const getSideRank = (entry: SortableTrigger) => (entry.side === state.active ? 0 : 1)
	const sorted = triggers.toSorted((a, b) => getSideRank(a) - getSideRank(b) || a.lane - b.lane || a.index - b.index)
	state.queue.push(...sorted.map((entry) => entry.trigger))
}

export const collectListeners = (
	state: GameState,
	event: GameEventTrigger,
	isListening: (owner: FieldLocation) => boolean,
) =>
	listActiveAbilities(state).flatMap(({ ability, location, slot, abilityIndex }): SortableTrigger[] =>
		ability.kind === 'onEvent' && ability.event === event && isListening(location)
			? [
					{
						trigger: {
							kind: 'ability',
							ctx: getContextForLocation(location),
							slot,
							abilityIndex,
						},
						side: location.side,
						lane: location.lane,
						index: location.index,
					},
				]
			: [],
	)

export const queueListeners = (
	state: GameState,
	event: GameEventTrigger,
	isListening: (owner: FieldLocation) => boolean,
) => {
	enqueueSorted(state, collectListeners(state, event, isListening))
}

const snapshotField = (state: GameState) => {
	const exposed = new Set<string>()
	const uncovered = new Set<string>()
	for (const location of listFieldCards(state)) {
		if (isUncovered(state, location)) uncovered.add(location.uid)
		if (isExposed(state, location)) exposed.add(location.uid)
	}
	return { exposed, uncovered }
}

const changeField = (state: GameState, mutate: () => void, preCollected: SortableTrigger[] = []) => {
	const before = snapshotField(state)
	mutate()
	const after = snapshotField(state)
	const triggers = [...preCollected]
	for (const uid of after.exposed) {
		if (before.exposed.has(uid)) continue
		const location = findOnField(state, uid)
		if (!location || !getDef(state, uid).surge) continue
		const times = getRuleForLane(state, location.lane).kind === 'surgeTwice' ? 2 : 1
		for (let i = 0; i < times; i++) {
			triggers.push({
				trigger: { kind: 'surge', uid },
				side: location.side,
				lane: location.lane,
				index: location.index,
			})
		}
	}
	for (const uid of before.uncovered) {
		if (after.uncovered.has(uid)) continue
		triggers.push(...collectListeners(state, 'selfCovered', (owner) => owner.uid === uid))
	}
	enqueueSorted(state, triggers)
}

const refillDeck = (state: GameState, player: PlayerId) => {
	const target = state.players[player]
	if (target.deck.length > 0 || target.scrap.length === 0) return
	target.deck = target.scrap
	target.scrap = []
	shuffleInPlace(state, target.deck)
	state.events.push({ kind: 'reshuffle', player })
}

export const takeTopOfDeck = (state: GameState, player: PlayerId) => {
	refillDeck(state, player)
	return state.players[player].deck.pop() ?? null
}

export const peekDeck = (state: GameState, player: PlayerId, count: number) => {
	refillDeck(state, player)
	return state.players[player].deck.slice(-count).toReversed()
}

export const describeCards = (state: GameState, uids: string[]) =>
	uids.map((uid) => ({ uid, defId: state.cards[uid]?.defId }))

export const drawCards = (state: GameState, player: PlayerId, count: number) => {
	const drawn: string[] = []
	for (let i = 0; i < count; i++) {
		const uid = takeTopOfDeck(state, player)
		if (!uid) break
		state.players[player].hand.push(uid)
		drawn.push(uid)
	}
	if (drawn.length === 0) return
	state.events.push({
		kind: 'draw',
		player,
		data: { count: drawn.length },
		secret: { for: player, data: { cards: describeCards(state, drawn) } },
	})
}

export const discardCards = (state: GameState, player: PlayerId, uids: string[]) => {
	if (uids.length === 0) return
	const target = state.players[player]
	target.hand = target.hand.filter((uid) => !uids.includes(uid))
	target.scrap.push(...uids)
	state.events.push({ kind: 'discard', player, data: { cards: describeCards(state, uids) } })
	queueListeners(state, 'opponentDiscards', (owner) => owner.side === getOpponent(player))
}

export const giveCard = (state: GameState, uid: string, to: PlayerId) => {
	const instance = state.cards[uid]
	if (instance) instance.owner = to
	state.players[to].hand.push(uid)
}

const removeFromField = (state: GameState, location: FieldLocation) => {
	getStack(state, location.lane, location.side).splice(location.index, 1)
}

export const destroyCard = (state: GameState, location: FieldLocation) => {
	const listeners = [
		...collectListeners(state, 'selfDestroyed', (owner) => owner.uid === location.uid),
		...collectListeners(state, 'ownCardDestroyed', (owner) => owner.side === location.side),
	]
	changeField(state, () => removeFromField(state, location), listeners)
	const owner = state.cards[location.uid]?.owner ?? location.side
	state.players[owner].scrap.push(location.uid)
	state.events.push({
		kind: 'destroy',
		player: location.side,
		data: { lane: location.lane, card: describeCards(state, [location.uid])[0] },
	})
}

export const takeFromField = (state: GameState, location: FieldLocation, preCollected: SortableTrigger[] = []) => {
	changeField(state, () => removeFromField(state, location), preCollected)
}

export const flipCards = (state: GameState, locations: FieldLocation[], to?: 'up' | 'down') => {
	const flippedUp = locations.filter((location) => !location.card.faceUp && to !== 'down')
	const listeners = flippedUp.flatMap((flipped) =>
		collectListeners(state, 'ownFaceDownFlippedUp', (owner) => owner.side === flipped.side),
	)
	changeField(
		state,
		() => {
			for (const location of locations) location.card.faceUp = to ? to === 'up' : !location.card.faceUp
		},
		listeners,
	)
	for (const location of locations) {
		state.events.push({
			kind: 'flip',
			player: location.side,
			data: {
				lane: location.lane,
				index: location.index,
				faceUp: location.card.faceUp,
				...(location.card.faceUp ? { card: describeCards(state, [location.uid])[0] } : {}),
			},
		})
	}
}

export const placeOnStack = (
	state: GameState,
	uid: string,
	side: PlayerId,
	lane: LaneIndex,
	faceUp: boolean,
	index?: number,
) => {
	changeField(state, () => {
		const stack = getStack(state, lane, side)
		stack.splice(index ?? stack.length, 0, { uid, faceUp })
	})
}

export const moveOnField = (state: GameState, location: FieldLocation, lane: LaneIndex) => {
	changeField(state, () => {
		removeFromField(state, location)
		getStack(state, lane, location.side).push(location.card)
	})
}

export const collapseStack = (state: GameState, side: PlayerId, from: LaneIndex, to: LaneIndex) => {
	changeField(state, () => {
		const source = getStack(state, from, side)
		getStack(state, to, side).unshift(...source.splice(0))
	})
}

export const swapAcross = (state: GameState, own: FieldLocation, opposing: FieldLocation) => {
	changeField(state, () => {
		removeFromField(state, own)
		removeFromField(state, opposing)
		getStack(state, own.lane, own.side).push(opposing.card)
		getStack(state, opposing.lane, opposing.side).push({ uid: own.uid, faceUp: false })
	})
	const [ownInstance, opposingInstance] = [state.cards[own.uid], state.cards[opposing.uid]]
	if (ownInstance) ownInstance.owner = opposing.side
	if (opposingInstance) opposingInstance.owner = own.side
}

export const clearLane = (state: GameState, lane: LaneIndex) => {
	const ownLaneListeners = collectListeners(state, 'selfCleared', (owner) => owner.lane === lane)
	const anyLaneListeners = collectListeners(state, 'anyLaneCleared', () => true)
	for (const side of [0, 1] as const) {
		for (const card of getStack(state, lane, side)) {
			const owner = state.cards[card.uid]?.owner ?? side
			state.players[owner].scrap.push(card.uid)
		}
		const laneState = state.lanes[lane]
		if (laneState) laneState.stacks[side] = []
	}
	state.events.push({ kind: 'clear', data: { lane } })
	enqueueSorted(state, ownLaneListeners)
	enqueueSorted(state, anyLaneListeners)
}
