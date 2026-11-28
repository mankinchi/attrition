import { describe, expect, it } from 'vitest'
import { addToDeck, addToField, addToHand, beginTurn, choose, createTestGame, isCard, isPlayOf } from './testing.ts'

describe('applyAction', () => {
	describe('Surge on play', () => {
		it('fires the Surge of a card played face-up', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			const labourer = addToHand(state, 0, 'IND-C1')
			addToDeck(state, 0, 'GOR-C2')
			addToDeck(state, 0, 'GOR-C2')
			beginTurn(state, 0)

			expect(choose(state, isPlayOf(labourer, 0)).players[0].hand).toHaveLength(1)
		})

		it('skips the Surge of a card played face-down', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			const labourer = addToHand(state, 0, 'IND-C1')
			addToDeck(state, 0, 'GOR-C2')
			addToDeck(state, 0, 'GOR-C2')
			beginTurn(state, 0)

			expect(choose(state, isPlayOf(labourer, 0, false)).players[0].hand).toHaveLength(0)
		})

		it('fires the Surge twice in Void Scar', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-03', 'BF-01', 'BF-01'])
			const labourer = addToHand(state, 0, 'IND-C1')
			for (let i = 0; i < 4; i++) addToDeck(state, 0, 'GOR-C2')
			beginTurn(state, 0)

			expect(choose(state, isPlayOf(labourer, 0)).players[0].hand).toHaveLength(2)
		})
	})

	describe('Surge on uncover', () => {
		it('fires the Surge of a face-up card when the card above it is destroyed', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 1, 0, 'IND-C1')
			addToField(state, 1, 0, 'SEP-C1')
			addToDeck(state, 1, 'GOR-C2')
			addToDeck(state, 1, 'GOR-C2')
			const matriarch = addToHand(state, 0, 'IND-A1')
			beginTurn(state, 0)

			expect(choose(state, isPlayOf(matriarch, 0)).players[1].hand).toHaveLength(1)
		})

		it('fires the uncovered card after the Surge that shifted its cover away finishes', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-07', 'BF-07', 'BF-07'])
			state.players[1].banners = ['sepsis', 'gorrak', 'drowned']
			const uncovered = addToField(state, 1, 0, 'IND-C1')
			const cover = addToField(state, 1, 0, 'GOR-C2')
			addToDeck(state, 1, 'GOR-C2')
			addToDeck(state, 1, 'GOR-C2')
			const herald = addToHand(state, 1, 'DRC-H3')
			beginTurn(state, 1)

			const afterPlay = choose(state, isPlayOf(herald, 2))
			const afterShift = choose(afterPlay, isCard(cover))

			expect(
				[...afterPlay.events, ...afterShift.events]
					.filter((event) => event.kind === 'surge' || event.kind === 'shift')
					.map((event) => (event.kind === 'shift' ? 'shift' : event.data?.uid)),
			).toStrictEqual([herald, 'shift', uncovered])
		})

		it("shifts the chosen card into the one lane that is neither Riptide Herald's nor its own", () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-07', 'BF-07', 'BF-07'])
			state.players[1].banners = ['chronoliths', 'drowned', 'gorrak']
			addToField(state, 1, 0, 'CHR-E2')
			const pilgrim = addToField(state, 1, 0, 'DRC-C1')
			const herald = addToHand(state, 1, 'DRC-H3')
			beginTurn(state, 1)

			expect(choose(choose(state, isPlayOf(herald, 1)), isCard(pilgrim)).lanes[2]?.stacks[1]).toStrictEqual([
				{ uid: pilgrim, faceUp: true },
			])
		})
	})

	describe('Surge on flip', () => {
		it('skips the Surge of a covered card flipped face-up', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 1, 'IND-C1', false)
			addToDeck(state, 0, 'GOR-C2')
			addToDeck(state, 0, 'GOR-C2')
			const wake = addToHand(state, 0, 'MUR-S2')
			beginTurn(state, 0)

			expect(choose(state, isPlayOf(wake, 1)).players[0].hand).toHaveLength(0)
		})

		it('turns on the Presence of a covered card flipped face-up', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 1, 'TID-C2', false)
			const wake = addToHand(state, 0, 'MUR-S2')
			beginTurn(state, 0)

			expect(choose(state, isPlayOf(wake, 1)).lanes[1]?.stacks[0][0]?.faceUp).toBe(true)
		})

		it('fires the Surge of an uncovered card flipped face-up', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'IND-C1', false)
			addToDeck(state, 0, 'GOR-C2')
			addToDeck(state, 0, 'GOR-C2')
			const wake = addToHand(state, 0, 'MUR-S2')
			beginTurn(state, 0)

			expect(choose(state, isPlayOf(wake, 1)).players[0].hand).toHaveLength(1)
		})
	})
})
