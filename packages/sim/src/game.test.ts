import { xoroshiro128plus } from 'pure-rand/generator/xoroshiro128plus'
import { describe, expect, it } from 'vitest'
import { createRandomLoadout, playGame } from './game.ts'

describe('createRandomLoadout', () => {
	it('returns 3 species for each player', () => {
		expect.hasAssertions()

		expect(createRandomLoadout(xoroshiro128plus(7)).players.map((player) => player.species.length)).toStrictEqual([
			3, 3,
		])
	})

	it('returns 6 different species across both players', () => {
		expect.hasAssertions()

		expect(new Set(createRandomLoadout(xoroshiro128plus(7)).players.flatMap((player) => player.species)).size).toBe(6)
	})
})

describe('playGame', () => {
	it('returns the same record for the same seed', () => {
		expect.hasAssertions()

		expect(playGame({ seed: 3, bots: ['greedy', 'random'] })).toStrictEqual(
			playGame({ seed: 3, bots: ['greedy', 'random'] }),
		)
	})
})
