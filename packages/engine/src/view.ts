import {
	findOnField,
	getDef,
	getOpponent,
	isSlotActive,
	isUncovered,
	LANES,
	listActiveAbilities,
	listFieldCards,
} from './board.ts'
import type { GameEvent, GameState, Option, PlayerId } from './types.ts'
import { getCardValue, getLaneTotal, getThreshold, type ValuePart } from './values.ts'

const isVisibleTo = (state: GameState, uid: string, viewer: PlayerId) => {
	const owner = state.cards[uid]?.owner
	const location = findOnField(state, uid)
	if (location) return location.card.faceUp || location.side === viewer
	if (state.players.some((player) => player.scrap.includes(uid))) return true
	return owner === viewer && state.players[viewer].hand.includes(uid)
}

const describeOption = (state: GameState, option: Option, viewer: PlayerId, revealed: boolean) => {
	if (option.kind !== 'card' && option.kind !== 'play') return option
	if (revealed || isVisibleTo(state, option.uid, viewer)) {
		return { ...option, defId: state.cards[option.uid]?.defId }
	}
	const location = findOnField(state, option.uid)
	return { kind: 'hiddenCard' as const, lane: location?.lane, side: location?.side, index: location?.index }
}

const canSeeTopOfDeck = (state: GameState, viewer: PlayerId) =>
	listFieldCards(state).some(
		(location) =>
			location.side === viewer &&
			isSlotActive(state, location, 'presence') &&
			getDef(state, location.uid).presence?.some((ability) => ability.kind === 'seeTopOfDeck'),
	)

const describePart = (state: GameState, { amount, source }: ValuePart) =>
	typeof source === 'string'
		? { amount, source }
		: { amount, source: 'card' as const, defId: state.cards[source.uid]?.defId ?? '', side: source.side }

export const getView = (state: GameState, viewer: PlayerId) => {
	const opponent = getOpponent(viewer)
	const abilities = listActiveAbilities(state)
	const hideSubfactions = state.phase === 'draft' || state.phase === 'subfactions'
	const hideBanners = hideSubfactions || state.phase === 'banners'
	const pending = state.pending
	const forViewer = pending?.player === viewer
	return {
		phase: state.phase,
		turn: state.turn,
		active: state.active,
		firstPlayer: state.firstPlayer,
		viewer,
		winner: state.winner,
		players: state.players.map((player, index) => {
			const isViewer = index === viewer
			return {
				species: player.species,
				subfactions: isViewer || !hideSubfactions ? player.subfactions : {},
				banners: isViewer || !hideBanners ? player.banners : [],
				hand: isViewer ? player.hand.map((uid) => ({ uid, defId: state.cards[uid]?.defId })) : null,
				handCount: player.hand.length,
				deckCount: player.deck.length,
				scrap: player.scrap.map((uid) => ({ uid, defId: state.cards[uid]?.defId })),
				marks: player.marks,
			}
		}),
		lanes: LANES.filter((lane) => state.lanes[lane]).map((lane) => {
			const laneParts: [ValuePart[], ValuePart[]] = [[], []]
			return {
				battlefield: state.lanes[lane]?.battlefield,
				threshold: getThreshold(state, lane),
				totals: [
					getLaneTotal(state, lane, 0, abilities, laneParts[0]),
					getLaneTotal(state, lane, 1, abilities, laneParts[1]),
				],
				laneParts: laneParts.map((parts) => parts.map((part) => describePart(state, part))),
				stacks: ([0, 1] as const).map((side) =>
					(state.lanes[lane]?.stacks[side] ?? []).map((card, index) => {
						const location = { uid: card.uid, side, lane, index, card }
						const visible = card.faceUp || side === viewer
						const parts: ValuePart[] = []
						return {
							uid: card.uid,
							...(visible ? { defId: state.cards[card.uid]?.defId } : {}),
							faceUp: card.faceUp,
							covered: !isUncovered(state, location),
							value: getCardValue(state, location, abilities, parts),
							parts: parts.map((part) => describePart(state, part)),
						}
					}),
				),
			}
		}),
		topOfDeck:
			canSeeTopOfDeck(state, viewer) && state.players[viewer].deck.length > 0
				? state.cards[state.players[viewer].deck.at(-1) ?? '']?.defId
				: null,
		pending: pending && {
			forViewer,
			player: pending.player,
			prompt: pending.prompt,
			min: pending.min,
			max: pending.max,
			ordered: pending.ordered,
			options: forViewer
				? pending.options.map((option) => describeOption(state, option, viewer, pending.revealsOptions))
				: [],
		},
		opponent,
	}
}

type ViewerEvent = Omit<GameEvent, 'secret'> & { secret?: Record<string, unknown> }

export const getEventsForViewer = (events: GameEvent[], viewer: PlayerId): ViewerEvent[] =>
	events.map(({ secret, ...event }) => (secret?.for === viewer ? { ...event, secret: secret.data } : event))
