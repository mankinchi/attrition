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

	it('returns null for an event kind the log does not show', () => {
		expect.hasAssertions()

		expect(formatLogEntry({ id: 1, kind: 'loopGuard' }, CONTEXT)).toBeNull()
	})
})
