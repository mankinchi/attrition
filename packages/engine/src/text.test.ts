import { describe, expect, it } from 'vitest'
import { describeBattlefield, describeCard } from './text.ts'

const CARD = { id: 'card-1', name: 'Card', species: 'murmur', group: 'core', value: 1 } as const

describe('describeCard', () => {
	it('returns null for every empty slot', () => {
		expect.hasAssertions()

		expect(describeCard(CARD)).toStrictEqual({ presence: null, surge: null, stance: null, restriction: null })
	})

	it('returns a destroy with its follow-up as one Surge sentence', () => {
		expect.hasAssertions()

		expect(
			describeCard({
				...CARD,
				surge: [
					{
						kind: 'destroy',
						target: { side: 'own', other: true },
						optional: true,
						andThen: [{ kind: 'draw', count: 2 }],
					},
				],
			}).surge,
		).toBe('You may destroy another card of yours. If you do, draw 2.')
	})

	it('returns a conditional timed Stance', () => {
		expect.hasAssertions()

		expect(
			describeCard({
				...CARD,
				stance: [
					{
						kind: 'timed',
						timing: 'endOfTurn',
						condition: { kind: 'handAtMost', count: 2 },
						effects: [{ kind: 'draw', count: 1 }],
					},
				],
			}).stance,
		).toBe('Dusk: if you hold 2 or fewer cards, draw 1.')
	})

	it('returns a value modifier on your own cards with the possessive first', () => {
		expect.hasAssertions()

		expect(
			describeCard({
				...CARD,
				presence: [
					{ kind: 'modifyValue', applies: { side: 'own', lane: 'this', reach: 'uncovered', facing: 'up' }, amount: 1 },
				],
			}).presence,
		).toBe('Your uncovered face-up cards in this lane get +1.')
	})

	it('returns Warded for protection of the card itself', () => {
		expect.hasAssertions()

		expect(describeCard({ ...CARD, presence: [{ kind: 'protect', applies: 'self' }] }).presence).toBe('Warded.')
	})

	it('returns Buried for an effect when the card becomes covered', () => {
		expect.hasAssertions()

		expect(
			describeCard({
				...CARD,
				presence: [{ kind: 'onEvent', event: 'selfCovered', effects: [{ kind: 'draw', count: 1 }] }],
			}).presence,
		).toBe('Buried: draw 1.')
	})

	it('returns Silence for flipping an opposing card face-down', () => {
		expect.hasAssertions()

		expect(
			describeCard({ ...CARD, surge: [{ kind: 'flip', target: { side: 'opposing', facing: 'up' }, to: 'down' }] })
				.surge,
		).toBe('Silence an opposing face-up card.')
	})

	it('returns Smuggle for an optional face-down play from hand', () => {
		expect.hasAssertions()

		expect(describeCard({ ...CARD, surge: [{ kind: 'playFromHand', facing: 'down', optional: true }] }).surge).toBe(
			'Smuggle.',
		)
	})
})

describe('describeBattlefield', () => {
	it('returns the raised threshold for a threshold bonus', () => {
		expect.hasAssertions()

		expect(describeBattlefield({ kind: 'thresholdBonus', amount: 3 })).toBe('You need 13 or more to win this lane.')
	})
})
