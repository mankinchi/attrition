import { type ActiveAbility, getDef, getRuleForLane, getStack, LANES, listActiveAbilities } from './board.ts'
import { placeOnStack } from './mutations.ts'
import type { GameState, LaneIndex, Option, PlayerId } from './types.ts'

const canPlayFaceUp = (
	state: GameState,
	player: PlayerId,
	uid: string,
	lane: LaneIndex,
	abilities: ActiveAbility[],
) => {
	const def = getDef(state, uid)
	const banners = [state.players[0].banners[lane], state.players[1].banners[lane]]
	const isHosted = abilities.some(
		({ location, ability }) =>
			ability.kind === 'allowFaceUpOthers' &&
			location.side === player &&
			location.lane === lane &&
			getDef(state, location.uid).species !== def.species,
	)
	if (!banners.includes(def.species) && !isHosted) return false
	return getStack(state, lane, player).length >= (def.restriction?.minOwnStack ?? 0)
}

const listFaceDownLanes = (state: GameState, player: PlayerId, abilities: ActiveAbility[]) =>
	LANES.filter(
		(lane) =>
			getRuleForLane(state, lane).kind !== 'noFaceDown' &&
			!abilities.some(
				({ location, ability }) =>
					ability.kind === 'forbidOpposingFaceDown' && location.side !== player && location.lane === lane,
			),
	)

export const listPlays = (
	state: GameState,
	player: PlayerId,
	uids: string[],
	facings: { faceUp: boolean; faceDown: boolean },
) => {
	const options: Option[] = []
	const abilities = listActiveAbilities(state)
	const faceDownLanes = facings.faceDown ? listFaceDownLanes(state, player, abilities) : []
	for (const uid of uids) {
		for (const lane of LANES) {
			if (facings.faceUp && canPlayFaceUp(state, player, uid, lane, abilities)) {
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
