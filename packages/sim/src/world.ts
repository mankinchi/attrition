import { cloneState, type GameState, getOpponent, type PlayerId } from '@attrition/engine'
import { uniformInt } from 'pure-rand/distribution/uniformInt'
import { xoroshiro128plus } from 'pure-rand/generator/xoroshiro128plus'
import type { RandomGenerator } from 'pure-rand/types/RandomGenerator'
import { shuffle } from './shuffle.ts'

/** A copy of the game where everything the viewer can't see is re-dealt at random. */
export const sampleWorld = (state: GameState, viewer: PlayerId, generator: RandomGenerator) => {
	const world = cloneState(state)
	const opponent = getOpponent(viewer)
	const pending = state.pending
	const revealedUids = new Set(
		pending?.player === viewer && pending.revealsOptions
			? pending.options.flatMap((option) => (option.kind === 'card' || option.kind === 'play' ? [option.uid] : []))
			: [],
	)
	const hiddenUids = [
		...world.players[opponent].hand,
		...world.players[opponent].deck,
		...world.lanes.flatMap((lane) => lane.stacks[opponent].filter((card) => !card.faceUp).map((card) => card.uid)),
	].filter((uid) => !revealedUids.has(uid))
	const defIds = shuffle(
		hiddenUids.map((uid) => world.cards[uid]?.defId ?? ''),
		generator,
	)
	hiddenUids.forEach((uid, index) => {
		const instance = world.cards[uid]
		if (instance) instance.defId = defIds[index] ?? instance.defId
	})
	world.players[viewer].deck = shuffle(world.players[viewer].deck, generator)
	world.rng = [...xoroshiro128plus(uniformInt(generator, 0, 2 ** 31 - 1)).getState()]
	return world
}
