import { createGame } from '@attrition/engine'
import { xoroshiro128plus } from 'pure-rand/generator/xoroshiro128plus'
import { describe, expect, it } from 'vitest'
import { createRandomLoadout } from './game.ts'
import { sampleWorld } from './world.ts'

const createDealtGame = () => createGame({ seed: 11, loadout: createRandomLoadout(xoroshiro128plus(11)) })

describe('sampleWorld', () => {
	it('returns the viewer’s hand with the same cards', () => {
		expect.hasAssertions()
		const state = createDealtGame()
		const world = sampleWorld(state, 0, xoroshiro128plus(1))

		expect(world.players[0].hand.map((uid) => world.cards[uid]?.defId)).toStrictEqual(
			state.players[0].hand.map((uid) => state.cards[uid]?.defId),
		)
	})

	it('returns the opponent’s hidden cards as the same set of cards', () => {
		expect.hasAssertions()
		const state = createDealtGame()
		const world = sampleWorld(state, 0, xoroshiro128plus(1))

		expect(
			[...world.players[1].hand, ...world.players[1].deck].map((uid) => world.cards[uid]?.defId).toSorted(),
		).toStrictEqual(
			[...state.players[1].hand, ...state.players[1].deck].map((uid) => state.cards[uid]?.defId).toSorted(),
		)
	})

	it('returns the opponent’s hand re-dealt from their hidden cards', () => {
		expect.hasAssertions()
		const state = createDealtGame()
		const world = sampleWorld(state, 0, xoroshiro128plus(1))

		expect(world.players[1].hand.map((uid) => world.cards[uid]?.defId)).not.toStrictEqual(
			state.players[1].hand.map((uid) => state.cards[uid]?.defId),
		)
	})
})
