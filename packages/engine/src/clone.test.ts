import { describe, expect, it } from 'vitest'
import { cloneState } from './clone.ts'
import { addToField, addToHand, createTestGame } from './testing.ts'

describe('cloneState', () => {
	it('returns field cards that flip without touching the original', () => {
		expect.hasAssertions()
		const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
		addToField(state, 0, 0, 'GOR-C2')
		const clone = cloneState(state)
		const card = clone.lanes[0]?.stacks[0][0]
		if (card) card.faceUp = false

		expect(state.lanes[0]?.stacks[0][0]?.faceUp).toBe(true)
	})

	it('returns card instances whose owner changes without touching the original', () => {
		expect.hasAssertions()
		const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
		const uid = addToHand(state, 0, 'GOR-C2')
		const instance = cloneState(state).cards[uid]
		if (instance) instance.owner = 1

		expect(state.cards[uid]?.owner).toBe(0)
	})

	it('returns a hand that grows without touching the original', () => {
		expect.hasAssertions()
		const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
		cloneState(state).players[0].hand.push('extra')

		expect(state.players[0].hand).toStrictEqual([])
	})
})
