import { describe, expect, it } from 'vitest'
import { formatLogEntry } from './events.ts'

const CONTEXT = {
	viewer: 0 as const,
	names: ['player-1', 'player-2'],
	laneNames: ['Trench Line', 'Void Scar', 'Open Ground'],
	known: new Map<string, string>(),
}

describe('formatLogEntry', () => {
	it('returns the card name and lane for an opposing face-up play', () => {
		expect.hasAssertions()

		expect(
			formatLogEntry(
				{ id: 1, kind: 'play', player: 1, data: { lane: 1, faceUp: true, uid: 'c1', defId: 'GOR-C2' } },
				CONTEXT,
			),
		).toBe('player-2 played Clan Brute in Void Scar.')
	})

	it('returns no card name for an opposing face-down play', () => {
		expect.hasAssertions()

		expect(formatLogEntry({ id: 1, kind: 'play', player: 1, data: { lane: 0, faceUp: false } }, CONTEXT)).toBe(
			'player-2 played a card face-down in Trench Line.',
		)
	})

	it('returns the drawn card names from the viewer’s own secret', () => {
		expect.hasAssertions()

		expect(
			formatLogEntry(
				{ id: 1, kind: 'draw', player: 0, data: { count: 1 }, secret: { cards: [{ uid: 'c2', defId: 'IND-C1' }] } },
				CONTEXT,
			),
		).toBe('You drew 1 (Contract Labourer).')
	})

	it('returns the Surge text of a known card that surges', () => {
		expect.hasAssertions()

		expect(
			formatLogEntry(
				{ id: 1, kind: 'surge', player: 0, data: { uid: 'c3' } },
				{ ...CONTEXT, known: new Map([['c3', 'IND-C1']]) },
			),
		).toBe('Contract Labourer surges: Draw 1.')
	})

	it('returns the card name and Dusk text for a Dusk trigger', () => {
		expect.hasAssertions()

		expect(
			formatLogEntry(
				{ id: 1, kind: 'trigger', player: 0, data: { uid: 'c5', slot: 'stance', abilityIndex: 0 } },
				{ ...CONTEXT, known: new Map([['c5', 'IND-C2']]) },
			),
		).toBe('Shift Foreman — Dusk: if you hold 2 or fewer cards, draw 1.')
	})

	it('returns the card name and whenever text for a whenever trigger', () => {
		expect.hasAssertions()

		expect(
			formatLogEntry(
				{ id: 1, kind: 'trigger', player: 1, data: { uid: 'c6', slot: 'presence', abilityIndex: 0 } },
				{ ...CONTEXT, known: new Map([['c6', 'MUR-S3']]) },
			),
		).toBe('The Quiet Congregation — Whenever one of your face-down cards is flipped face-up, draw 1.')
	})

	it('returns a plain activation line for a hidden card', () => {
		expect.hasAssertions()

		expect(
			formatLogEntry(
				{ id: 1, kind: 'trigger', player: 1, data: { uid: 'c9', slot: 'presence', abilityIndex: 0 } },
				CONTEXT,
			),
		).toBe('a hidden card activates.')
	})

	it('returns the battlefield a destroyed card was in', () => {
		expect.hasAssertions()

		expect(
			formatLogEntry(
				{ id: 1, kind: 'destroy', player: 1, data: { lane: 2, card: { uid: 'c4', defId: 'GOR-C2' } } },
				CONTEXT,
			),
		).toBe('Clan Brute is destroyed in Open Ground and goes to the scrap.')
	})

	it('returns where a card shifts from and to', () => {
		expect.hasAssertions()

		expect(formatLogEntry({ id: 1, kind: 'shift', player: 1, data: { from: 0, to: 2, index: 0 } }, CONTEXT)).toBe(
			'A card shifts from Trench Line to Open Ground.',
		)
	})

	it('returns that every card goes to the scrap when a battlefield is cleared', () => {
		expect.hasAssertions()

		expect(formatLogEntry({ id: 1, kind: 'clear', data: { lane: 1 } }, CONTEXT)).toBe(
			'Void Scar is cleared: every card there goes to the scrap.',
		)
	})

	it('returns a plain surge line for a hidden card', () => {
		expect.hasAssertions()

		expect(formatLogEntry({ id: 1, kind: 'surge', player: 1, data: { uid: 'c9' } }, CONTEXT)).toBe(
			'a hidden card surges.',
		)
	})

	it('returns null for an event kind the log does not show', () => {
		expect.hasAssertions()

		expect(formatLogEntry({ id: 1, kind: 'loopGuard' }, CONTEXT)).toBeNull()
	})
})
