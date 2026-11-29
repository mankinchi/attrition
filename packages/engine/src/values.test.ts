import { describe, expect, it } from 'vitest'
import { addToField, addToHand, addToScrap, createTestGame, getPrintedValue } from './testing.ts'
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

		it('returns 4 for a face-down card in Smog Warrens while Hollow-Eyed Host is face-up', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-08', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-B1', false)
			addToField(state, 0, 1, 'MUR-C3')

			expect(getLaneTotal(state, 0, 0)).toBe(4)
		})

		it('returns 4 for an uncovered face-down card in Crashed Dropship', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-06', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-B1', false)

			expect(getLaneTotal(state, 0, 0)).toBe(4)
		})
	})

	describe('Presence', () => {
		it("returns Barnacle Priest's value plus 4 when a face-down card covers it", () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'TID-C2')
			addToField(state, 0, 0, 'GOR-B1', false)

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('TID-C2') + 4)
		})

		it("returns Barnacle Priest's value plus 2 when a face-down card covers it in Reliquary Vault", () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-05', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'TID-C2')
			addToField(state, 0, 0, 'GOR-B1', false)

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('TID-C2') + 2)
		})

		it("returns Choir of the Open Sky's value plus 2 while its owner holds 2 cards", () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'IND-A3')
			addToHand(state, 0, 'GOR-C2')
			addToHand(state, 0, 'GOR-C2')

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('IND-A3') + 2)
		})

		it("returns Choir of the Open Sky's value while its owner holds 3 cards", () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'IND-A3')
			addToHand(state, 0, 'GOR-C2')
			addToHand(state, 0, 'GOR-C2')
			addToHand(state, 0, 'GOR-C2')

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('IND-A3'))
		})

		it("returns Calf of the Deep's value plus 7 under three face-down cards", () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'TID-L1')
			addToField(state, 0, 0, 'GOR-B1', false)
			addToField(state, 0, 0, 'GOR-B1', false)
			addToField(state, 0, 0, 'GOR-B1', false)

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('TID-L1') + 7)
		})

		it("returns Rot of Reason's value plus 4 with a face-down card on each side", () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'MUR-X2')
			addToField(state, 0, 0, 'GOR-B1', false)
			addToField(state, 1, 0, 'GOR-B1', false)

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('MUR-X2') + 4)
		})

		it("returns Contract Labourer's value plus 2 while its owner holds 5 cards", () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'IND-C1')
			for (let i = 0; i < 5; i++) addToHand(state, 0, 'GOR-C2')

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('IND-C1') + 2)
		})

		it("returns Contract Labourer's value with 5 cards in the opposing hand", () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'IND-C1')
			for (let i = 0; i < 5; i++) addToHand(state, 1, 'GOR-C2')

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('IND-C1'))
		})

		it("returns Grave-Picker's value plus 2 with 7 cards in its owner's scrap", () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 1, 0, 'SEP-S1')
			for (let i = 0; i < 7; i++) addToScrap(state, 1, 'GOR-C2')

			expect(getLaneTotal(state, 0, 1)).toBe(getPrintedValue('SEP-S1') + 2)
		})

		it("returns Grave-Picker's value with 7 cards in the opposing scrap", () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 1, 0, 'SEP-S1')
			for (let i = 0; i < 7; i++) addToScrap(state, 0, 'GOR-C2')

			expect(getLaneTotal(state, 0, 1)).toBe(getPrintedValue('SEP-S1'))
		})

		it("returns Spoils-Hound's value plus 2 with 2 lanes marked by its owner", () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-C1')
			state.players[0].marks = [true, true, false]

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('GOR-C1') + 2)
		})

		it("returns Spoils-Hound's value with 2 lanes marked by the opponent", () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-C1')
			state.players[1].marks = [true, true, false]

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('GOR-C1'))
		})

		it('returns Swarm Node’s value plus 2 with two other face-up Unbound cards in other lanes', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-07', 'BF-07', 'BF-07'])
			addToField(state, 0, 0, 'UNB-S1')
			addToField(state, 0, 1, 'UNB-C2')
			addToField(state, 0, 2, 'UNB-C3')

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('UNB-S1') + 2)
		})

		it('returns Swarm Node’s printed value when the other Unbound card is face-down', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-07', 'BF-07', 'BF-07'])
			addToField(state, 0, 0, 'UNB-S1')
			addToField(state, 0, 1, 'UNB-C2', false)

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('UNB-S1'))
		})

		it('returns Distributed Mind’s value plus 1 with two face-up Unbound cards', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-07', 'BF-07', 'BF-07'])
			addToField(state, 0, 0, 'UNB-M2')
			addToField(state, 0, 1, 'UNB-C2')

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('UNB-M2') + 1)
		})

		it('returns Infall Choir’s value plus 4 when your other two lanes are empty', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-07', 'BF-07', 'BF-07'])
			addToField(state, 0, 0, 'DRC-G2')

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('DRC-G2') + 4)
		})

		it('returns Infall Choir’s value plus 2 when one other lane holds a card', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-07', 'BF-07', 'BF-07'])
			addToField(state, 0, 0, 'DRC-G2')
			addToField(state, 0, 1, 'GOR-C2', false)

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('DRC-G2') + 2)
		})

		it('returns Borrowed Face’s value plus 1 on top of one face-up and one face-down card of other species', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-07', 'BF-07', 'BF-07'])
			addToField(state, 0, 0, 'GOR-C2', false)
			addToField(state, 0, 0, 'GOR-C2')
			addToField(state, 0, 0, 'WEA-C1')

			expect(getLaneTotal(state, 0, 0)).toBe(2 + getPrintedValue('GOR-C2') + getPrintedValue('WEA-C1') + 1)
		})

		it('returns +1 for each face-up card of another species in the lane with Many-Faced', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-07', 'BF-07', 'BF-07'])
			addToField(state, 0, 0, 'GOR-C2', false)
			addToField(state, 0, 0, 'GOR-C2')
			addToField(state, 0, 0, 'WEA-T2')

			expect(getLaneTotal(state, 0, 0)).toBe(2 + getPrintedValue('GOR-C2') + 1 + getPrintedValue('WEA-T2'))
		})

		it('returns the opposing total less 1 per opposing card with The Black Sun', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-07', 'BF-07', 'BF-07'])
			addToField(state, 0, 0, 'DRC-G3')
			addToField(state, 1, 0, 'GOR-C2')
			addToField(state, 1, 0, 'GOR-C2', false)

			expect(getLaneTotal(state, 0, 1)).toBe(getPrintedValue('GOR-C2') - 1 + 2 - 1)
		})

		it('returns Mirror Flesh’s value plus the printed value of the opposing uncovered face-up card', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-07', 'BF-07', 'BF-07'])
			addToField(state, 0, 0, 'WEA-F2')
			addToField(state, 1, 0, 'GOR-B2')

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('WEA-F2') + getPrintedValue('GOR-B2'))
		})

		it('returns Mirror Flesh’s printed value facing a face-down card', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-07', 'BF-07', 'BF-07'])
			addToField(state, 0, 0, 'WEA-F2')
			addToField(state, 1, 0, 'GOR-B2', false)

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('WEA-F2'))
		})

		it('returns the opposing total with only covered cards lowered by Corrosion Vat', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'RUS-C3')
			addToField(state, 1, 0, 'GOR-C2')
			addToField(state, 1, 0, 'GOR-C2')

			expect(getLaneTotal(state, 0, 1)).toBe(getPrintedValue('GOR-C2') * 2 - 1)
		})

		it('returns Scarred Veteran’s value plus 2 while you have fewer marks', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			state.players[1].marks = [true, false, false]
			addToField(state, 0, 0, 'REM-C2')

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('REM-C2') + 2)
		})

		it('returns Scarred Veteran’s printed value with equal marks', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'REM-C2')

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('REM-C2'))
		})
	})

	describe('Stance', () => {
		it('returns an opposing card 1 below its value facing an uncovered Bloodprice Chief', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-C3')
			addToField(state, 1, 0, 'TID-L2')

			expect(getLaneTotal(state, 0, 1)).toBe(getPrintedValue('TID-L2') - 1)
		})

		it('returns an opposing card at its value facing a covered Bloodprice Chief', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-C3')
			addToField(state, 0, 0, 'GOR-B1', false)
			addToField(state, 1, 0, 'TID-L2')

			expect(getLaneTotal(state, 0, 1)).toBe(getPrintedValue('TID-L2'))
		})

		it("returns Hull-Grown Drone's value plus 2 for its face-down card in Cinder Flats", () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-04', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-B1', false)
			addToField(state, 0, 0, 'TID-C1')

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('TID-C1') + 2)
		})

		it("returns Hull-Grown Drone's value plus 3 on one face-down card", () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-B1', false)
			addToField(state, 0, 0, 'TID-C1')

			expect(getLaneTotal(state, 0, 0)).toBe(getPrintedValue('TID-C1') + 3)
		})

		it("returns Breaker Champion's value facing an uncovered Bloodprice Chief", () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-C3')
			addToField(state, 1, 0, 'GOR-B2')

			expect(getLaneTotal(state, 0, 1)).toBe(getPrintedValue('GOR-B2'))
		})

		it('returns 0 for a face-up card of value 1 facing an uncovered Bloodprice Chief', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-C3')
			addToField(state, 1, 0, 'MUR-X1')

			expect(getLaneTotal(state, 0, 1)).toBe(0)
		})
	})
})
