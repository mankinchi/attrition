import { describe, expect, it } from 'vitest'
import { addToField, addToHand, createTestGame } from './testing.ts'
import { getView } from './view.ts'

describe('getView', () => {
	it('returns an opposing face-down card without its identity', () => {
		expect.hasAssertions()
		const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
		addToField(state, 1, 0, 'GOR-B1', false)

		expect(getView(state, 0).lanes[0]?.stacks[1]).toStrictEqual([{ faceUp: false, covered: false, value: 2 }])
	})

	it('returns an own face-down card with its identity', () => {
		expect.hasAssertions()
		const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
		const uid = addToField(state, 0, 0, 'GOR-B1', false)

		expect(getView(state, 0).lanes[0]?.stacks[0]).toStrictEqual([
			{ uid, defId: 'GOR-B1', faceUp: false, covered: false, value: 2 },
		])
	})

	it('returns only the hand count for the opponent', () => {
		expect.hasAssertions()
		const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
		addToHand(state, 1, 'GOR-B1')

		expect(getView(state, 0).players[1]).toMatchObject({ hand: null, handCount: 1 })
	})
})
