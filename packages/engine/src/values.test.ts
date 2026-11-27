import { describe, expect, it } from 'vitest'
import { addToField, addToHand, createTestGame } from './testing.ts'
import { getLaneTotal } from './values.ts'

describe('getLaneTotal', () => {
	describe('face-down cards', () => {
		it('returns 2 for a face-down card', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-B1', false)

			expect(getLaneTotal(state, 0, 0)).toBe(2)
		})

		it('returns 3 for a face-down card while Hollow-Eyed Host is face-up in another lane', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-B1', false)
			addToField(state, 0, 1, 'MUR-C3')

			expect(getLaneTotal(state, 0, 0)).toBe(3)
		})

		it('returns 3 for a face-down card in Smog Warrens', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-08', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-B1', false)

			expect(getLaneTotal(state, 0, 0)).toBe(3)
		})

		it('returns 4 for an uncovered face-down card in Crashed Dropship', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-06', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-B1', false)

			expect(getLaneTotal(state, 0, 0)).toBe(4)
		})
	})

	describe('Presence', () => {
		it('returns 9 for Barnacle Priest covered by a 4', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'TID-C2')
			addToField(state, 0, 0, 'GOR-C2')

			expect(getLaneTotal(state, 0, 0)).toBe(9)
		})

		it('returns 7 for Barnacle Priest covered by a 4 in Reliquary Vault', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-05', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'TID-C2')
			addToField(state, 0, 0, 'GOR-C2')

			expect(getLaneTotal(state, 0, 0)).toBe(7)
		})

		it('returns 6 for Choir of the Open Sky while its owner holds 2 cards', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'IND-A3')
			addToHand(state, 0, 'GOR-C2')
			addToHand(state, 0, 'GOR-C2')

			expect(getLaneTotal(state, 0, 0)).toBe(6)
		})

		it('returns 12 for Calf of the Deep under three face-down cards', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'TID-L1')
			addToField(state, 0, 0, 'GOR-B1', false)
			addToField(state, 0, 0, 'GOR-B1', false)
			addToField(state, 0, 0, 'GOR-B1', false)

			expect(getLaneTotal(state, 0, 0)).toBe(12)
		})

		it('returns 6 for Rot of Reason and a face-down card with one opposing face-down card', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'MUR-X2')
			addToField(state, 0, 0, 'GOR-B1', false)
			addToField(state, 1, 0, 'GOR-B1', false)

			expect(getLaneTotal(state, 0, 0)).toBe(6)
		})
	})

	describe('Stance', () => {
		it('returns 3 for an opposing 4 facing an uncovered Bloodprice Chief', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-C3')
			addToField(state, 1, 0, 'GOR-C2')

			expect(getLaneTotal(state, 0, 1)).toBe(3)
		})

		it('returns 4 for an opposing 4 facing a covered Bloodprice Chief', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-C3')
			addToField(state, 0, 0, 'GOR-B1', false)
			addToField(state, 1, 0, 'GOR-C2')

			expect(getLaneTotal(state, 0, 1)).toBe(4)
		})

		it('returns 4 for Hull-Grown Drone on one card in Ash Wastes', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-04', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-B1', false)
			addToField(state, 0, 0, 'TID-C1')

			expect(getLaneTotal(state, 0, 0)).toBe(4)
		})

		it('returns 5 for Hull-Grown Drone on one card', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-B1', false)
			addToField(state, 0, 0, 'TID-C1')

			expect(getLaneTotal(state, 0, 0)).toBe(5)
		})

		it('returns 5 for Breaker Champion facing an uncovered Bloodprice Chief', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-C3')
			addToField(state, 1, 0, 'GOR-B2')

			expect(getLaneTotal(state, 0, 1)).toBe(5)
		})

		it('returns 0 for a 0 facing an uncovered Bloodprice Chief', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-C3')
			addToField(state, 1, 0, 'IND-C1')

			expect(getLaneTotal(state, 0, 1)).toBe(0)
		})
	})
})
