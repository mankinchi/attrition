import { describe, expect, it } from 'vitest'
import { addToField, addToHand, createTestGame } from './testing.ts'
import { getView } from './view.ts'

describe('getView', () => {
	it('returns an enemy face-down card with its uid but not its card', () => {
		expect.hasAssertions()
		const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
		const uid = addToField(state, 1, 0, 'GOR-B1', false)

		expect(getView(state, 0).lanes[0]?.stacks[1]).toStrictEqual([
			{ uid, faceUp: false, covered: false, value: 2, parts: [{ amount: 2, source: 'base' }] },
		])
	})

	it('returns an own face-down card with its identity', () => {
		expect.hasAssertions()
		const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
		const uid = addToField(state, 0, 0, 'GOR-B1', false)

		expect(getView(state, 0).lanes[0]?.stacks[0]).toStrictEqual([
			{ uid, defId: 'GOR-B1', faceUp: false, covered: false, value: 2, parts: [{ amount: 2, source: 'base' }] },
		])
	})

	it('returns each modifier on a card as its own part', () => {
		expect.hasAssertions()
		const state = createTestGame(['BF-08', 'BF-01', 'BF-01'])
		addToField(state, 0, 0, 'GOR-B1', false)
		addToField(state, 0, 1, 'MUR-C3')

		expect(getView(state, 0).lanes[0]?.stacks[0]?.[0]?.parts).toStrictEqual([
			{ amount: 2, source: 'base' },
			{ amount: 1, source: 'battlefield' },
			{ amount: 1, source: 'card', defId: 'MUR-C3', side: 0 },
		])
	})

	it('returns a lane total bonus as a lane part', () => {
		expect.hasAssertions()
		const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
		addToField(state, 0, 0, 'MUR-X2')
		addToField(state, 1, 0, 'GOR-B1', false)

		expect(getView(state, 0).lanes[0]?.laneParts[0]).toStrictEqual([
			{ amount: 1, source: 'card', defId: 'MUR-X2', side: 0 },
		])
	})

	it('returns only the hand count for the opponent', () => {
		expect.hasAssertions()
		const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
		addToHand(state, 1, 'GOR-B1')

		expect(getView(state, 0).players[1]).toMatchObject({ hand: null, handCount: 1 })
	})
})
