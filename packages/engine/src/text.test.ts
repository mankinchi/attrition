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
		).toBe('Your uncovered face-up cards on this battlefield get +1.')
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
		).toBe('Silence an enemy face-up card.')
	})

	it('returns Smuggle for an optional face-down play from hand', () => {
		expect.hasAssertions()

		expect(describeCard({ ...CARD, surge: [{ kind: 'playFromHand', facing: 'down', optional: true }] }).surge).toBe(
			'Smuggle.',
		)
	})

	it('returns Last rites for an effect when the card is destroyed', () => {
		expect.hasAssertions()

		expect(
			describeCard({
				...CARD,
				presence: [
					{
						kind: 'onEvent',
						event: 'selfDestroyed',
						effects: [{ kind: 'destroy', target: { side: 'opposing', lane: 'this' } }],
					},
				],
			}).presence,
		).toBe('Last rites: destroy an enemy card on this battlefield.')
	})

	it('returns Spoils for an effect whenever you win a battlefield', () => {
		expect.hasAssertions()

		expect(
			describeCard({
				...CARD,
				presence: [{ kind: 'onEvent', event: 'youWinLane', effects: [{ kind: 'draw', count: 1 }] }],
			}).presence,
		).toBe('Spoils: draw 1.')
	})

	it('returns Cleared for an effect when the card’s lane is cleared', () => {
		expect.hasAssertions()

		expect(
			describeCard({
				...CARD,
				presence: [{ kind: 'onEvent', event: 'selfCleared', effects: [{ kind: 'recoverSelf' }] }],
			}).presence,
		).toBe('Cleared: put this card into your hand.')
	})

	it('returns a Whenever sentence for an effect when any lane is cleared', () => {
		expect.hasAssertions()

		expect(
			describeCard({
				...CARD,
				presence: [{ kind: 'onEvent', event: 'anyLaneCleared', effects: [{ kind: 'draw', count: 1 }] }],
			}).presence,
		).toBe('Whenever a battlefield is cleared, draw 1.')
	})

	it('returns a keyword effect capitalised after Dawn', () => {
		expect.hasAssertions()

		expect(
			describeCard({
				...CARD,
				presence: [{ kind: 'timed', timing: 'startOfTurn', effects: [{ kind: 'millTopOptional' }] }],
			}).presence,
		).toBe('Dawn: Sift.')
	})

	it('returns Sift for an optional mill of the top card', () => {
		expect.hasAssertions()

		expect(describeCard({ ...CARD, surge: [{ kind: 'millTopOptional' }, { kind: 'draw', count: 1 }] }).surge).toBe(
			'Sift. Draw 1.',
		)
	})

	it('returns Silence capitalised for an optional flip of an opposing card face-down', () => {
		expect.hasAssertions()

		expect(
			describeCard({
				...CARD,
				surge: [{ kind: 'flip', target: { side: 'opposing', facing: 'up' }, to: 'down', optional: true }],
			}).surge,
		).toBe('You may Silence an enemy face-up card.')
	})

	it('returns Realign for swapping two of your Banners', () => {
		expect.hasAssertions()

		expect(describeCard({ ...CARD, surge: [{ kind: 'realign' }] }).surge).toBe('Realign two of your Banners.')
	})

	it('returns doubled Dawn and Dusk effects for doubleTimed', () => {
		expect.hasAssertions()

		expect(describeCard({ ...CARD, presence: [{ kind: 'doubleTimed' }] }).presence).toBe(
			'Your Dawn and Dusk effects on this battlefield happen twice.',
		)
	})

	it('returns a self bonus while you have fewer marks', () => {
		expect.hasAssertions()

		expect(
			describeCard({
				...CARD,
				presence: [{ kind: 'modifyValue', applies: 'self', amount: 2, condition: { kind: 'fewerMarks' } }],
			}).presence,
		).toBe('This card gets +2 while you have fewer marks than your opponent.')
	})

	it('returns a modifier on opposing covered cards for reach covered', () => {
		expect.hasAssertions()

		expect(
			describeCard({
				...CARD,
				presence: [{ kind: 'modifyValue', applies: { side: 'opposing', lane: 'this', reach: 'covered' }, amount: -1 }],
			}).presence,
		).toBe('Enemy covered cards on this battlefield get -1.')
	})

	it('returns a While covered sentence for a modifier on other cards conditioned on this card being covered', () => {
		expect.hasAssertions()

		expect(
			describeCard({
				...CARD,
				presence: [
					{
						kind: 'modifyValue',
						applies: { side: 'opposing', lane: 'this', reach: 'any' },
						amount: -1,
						condition: { kind: 'selfCovered' },
					},
				],
			}).presence,
		).toBe('While this card is covered, enemy cards on this battlefield get -1.')
	})

	it('returns the scaling in a While covered sentence for a scaled modifier', () => {
		expect.hasAssertions()

		expect(
			describeCard({
				...CARD,
				presence: [
					{
						kind: 'modifyValue',
						applies: { side: 'opposing', lane: 'this', reach: 'any' },
						amount: { per: 'ownMarks', every: 1, amount: -1 },
						condition: { kind: 'selfCovered' },
					},
				],
			}).presence,
		).toBe('While this card is covered, enemy cards on this battlefield get -1 for each battlefield you have marked.')
	})

	it('returns Kin for a self bonus per other face-up card of the species', () => {
		expect.hasAssertions()

		expect(
			describeCard({
				...CARD,
				presence: [
					{ kind: 'modifyValue', applies: 'self', amount: { per: 'otherOwnSpeciesFaceUp', every: 1, amount: 1 } },
				],
			}).presence,
		).toBe('Kin +1.')
	})

	it('returns a full sentence instead of Kin when the bonus has a condition', () => {
		expect.hasAssertions()

		expect(
			describeCard({
				...CARD,
				presence: [
					{
						kind: 'modifyValue',
						applies: 'self',
						amount: { per: 'otherOwnSpeciesFaceUp', every: 1, amount: 1 },
						condition: { kind: 'fewerMarks' },
					},
				],
			}).presence,
		).toBe(
			'This card gets +1 for each of your other face-up cards of this species while you have fewer marks than your opponent.',
		)
	})

	it('returns a full sentence instead of Kin when the amount is negative', () => {
		expect.hasAssertions()

		expect(
			describeCard({
				...CARD,
				presence: [
					{ kind: 'modifyValue', applies: 'self', amount: { per: 'otherOwnSpeciesFaceUp', every: 1, amount: -1 } },
				],
			}).presence,
		).toBe('This card gets -1 for each of your other face-up cards of this species.')
	})
})

describe('describeBattlefield', () => {
	it('returns the raised threshold for a threshold bonus', () => {
		expect.hasAssertions()

		expect(describeBattlefield({ kind: 'thresholdBonus', amount: 3 })).toBe(
			'You need 13 or more to win this battlefield.',
		)
	})
})
