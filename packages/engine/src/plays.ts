import { getDef, getRuleForLane, getStack, LANES, listActiveAbilities } from './board.ts'
import { placeOnStack } from './mutations.ts'
import type { GameState, LaneIndex, Option, PlayerId } from './types.ts'

const canPlayFaceUp = (state: GameState, player: PlayerId, uid: string, lane: LaneIndex) => {
	const def = getDef(state, uid)
	const banners = [state.players[0].banners[lane], state.players[1].banners[lane]]
	if (!banners.includes(def.species)) return false
	return getStack(state, lane, player).length >= (def.restriction?.minOwnStack ?? 0)
}

const listFaceDownLanes = (state: GameState, player: PlayerId) => {
	const abilities = listActiveAbilities(state)
	return LANES.filter(
		(lane) =>
			getRuleForLane(state, lane).kind !== 'noFaceDown' &&
			!abilities.some(
				({ location, ability }) =>
					ability.kind === 'forbidOpposingFaceDown' && location.side !== player && location.lane === lane,
			),
	)
}

export const listPlays = (
	state: GameState,
	player: PlayerId,
	uids: string[],
	facings: { faceUp: boolean; faceDown: boolean },
) => {
	const options: Option[] = []
	const faceDownLanes = facings.faceDown ? listFaceDownLanes(state, player) : []
	for (const uid of uids) {
		for (const lane of LANES) {
			if (facings.faceUp && canPlayFaceUp(state, player, uid, lane)) {
				options.push({ kind: 'play', uid, lane, faceUp: true })
			}
			if (faceDownLanes.includes(lane)) {
				options.push({ kind: 'play', uid, lane, faceUp: false })
			}
		}
	}
	return options
}

export const playCard = (
	state: GameState,
	player: PlayerId,
	play: { uid: string; lane: LaneIndex; faceUp: boolean },
	from: 'hand' | 'scrap' | 'deck',
) => {
	const zone = state.players[player][from]
	zone.splice(zone.indexOf(play.uid), 1)
	state.events.push({
		kind: 'play',
		player,
		data: {
			lane: play.lane,
			faceUp: play.faceUp,
			from,
			...(play.faceUp ? { uid: play.uid, defId: state.cards[play.uid]?.defId } : {}),
		},
		secret: { for: player, data: { uid: play.uid } },
	})
	placeOnStack(state, play.uid, player, play.lane, play.faceUp)
}
