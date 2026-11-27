import { CARDS } from './data/cards.ts'
import { applyAction, continueGame, createGame } from './engine.ts'
import type { GameState, LaneIndex, Option, PlayerId } from './types.ts'

let nextTestUid = 1

/** Lanes carry Banners indentured|sepsis, murmur|gorrak, tidebound|chronoliths. All zones start empty. */
export const createTestGame = (battlefields: string[]) => {
	const state = createGame({
		seed: 1,
		loadout: {
			battlefields,
			firstPlayer: 0,
			players: [
				{
					species: ['indentured', 'murmur', 'tidebound'],
					subfactions: { indentured: 'syndics', murmur: 'sleepers', tidebound: 'herd' },
					banners: ['indentured', 'murmur', 'tidebound'],
				},
				{
					species: ['sepsis', 'gorrak', 'chronoliths'],
					subfactions: { sepsis: 'pyre', gorrak: 'breakers', chronoliths: 'echo' },
					banners: ['sepsis', 'gorrak', 'chronoliths'],
				},
			],
		},
	})
	for (const player of state.players) {
		player.hand = []
		player.deck = []
		player.scrap = []
	}
	state.pending = null
	state.steps = []
	state.events = []
	return state
}

const createInstance = (state: GameState, owner: PlayerId, defId: string) => {
	const uid = `t${nextTestUid++}`
	state.cards[uid] = { uid, defId, owner }
	return uid
}

export const addToField = (state: GameState, side: PlayerId, lane: LaneIndex, defId: string, faceUp = true) => {
	const uid = createInstance(state, side, defId)
	state.lanes[lane]?.stacks[side].push({ uid, faceUp })
	return uid
}

export const addToHand = (state: GameState, player: PlayerId, defId: string) => {
	const uid = createInstance(state, player, defId)
	state.players[player].hand.push(uid)
	return uid
}

export const addToScrap = (state: GameState, player: PlayerId, defId: string) => {
	const uid = createInstance(state, player, defId)
	state.players[player].scrap.push(uid)
	return uid
}

/** Each call puts the card on top of the deck. */
export const addToDeck = (state: GameState, player: PlayerId, defId: string) => {
	const uid = createInstance(state, player, defId)
	state.players[player].deck.push(uid)
	return uid
}

export const beginTurn = (state: GameState, player: PlayerId) => {
	state.active = player
	state.pending = null
	state.steps = [{ kind: 'laneCheck' }]
	state.events = []
	continueGame(state)
	return state
}

export const choose = (state: GameState, ...matchers: ((option: Option) => boolean)[]) => {
	const pending = state.pending
	if (!pending) throw new Error('No pending choice')
	const picks = matchers.map((matcher) => pending.options.findIndex(matcher))
	if (picks.includes(-1)) throw new Error(`No option matches for ${pending.prompt}`)
	return applyAction(state, { player: pending.player, picks })
}

export const isPlayOf =
	(uid: string, lane: LaneIndex, faceUp = true) =>
	(option: Option) =>
		option.kind === 'play' && option.uid === uid && option.lane === lane && option.faceUp === faceUp

export const isCard = (uid: string) => (option: Option) => option.kind === 'card' && option.uid === uid

export const isLane = (lane: LaneIndex) => (option: Option) => option.kind === 'lane' && option.lane === lane

export const isResupply = (option: Option) => option.kind === 'resupply'

export const getPrintedValue = (defId: string) => {
	const card = CARDS.find((entry) => entry.id === defId)
	if (!card) throw new Error(`Unknown card ${defId}`)
	return card.value
}

/** Face-down cards are worth 2 each unless an effect changes it. */
export const addFaceDownCards = (state: GameState, side: PlayerId, lane: LaneIndex, count: number) => {
	for (let i = 0; i < count; i++) addToField(state, side, lane, 'GOR-C2', false)
}
