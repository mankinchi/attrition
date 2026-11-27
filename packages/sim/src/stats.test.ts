import { describe, expect, it } from 'vitest'
import type { GameRecord } from './game.ts'
import { summarise } from './stats.ts'

const RECORD: GameRecord = {
	winner: 'draw',
	turns: 40,
	firstPlayer: 0,
	decks: [
		{ species: [], subfactions: {} },
		{ species: [], subfactions: {} },
	],
	plays: [],
	laneWins: [],
	swings: 0,
	loopGuards: 0,
}

describe('summarise', () => {
	it('returns the share of games the first player won', () => {
		expect.hasAssertions()

		expect(
			summarise([
				{ ...RECORD, firstPlayer: 0, winner: 0 },
				{ ...RECORD, firstPlayer: 1, winner: 0 },
			]).firstPlayerWinRate,
		).toBe(0.5)
	})

	it('returns half a win per draw for each sub-faction', () => {
		expect.hasAssertions()

		expect(
			summarise([
				{
					...RECORD,
					winner: 'draw',
					decks: [
						{ species: ['sepsis'], subfactions: { sepsis: 'pyre' } },
						{ species: [], subfactions: {} },
					],
				},
			]).subfactions,
		).toStrictEqual([{ key: 'sepsis/pyre', games: 1, winRate: 0.5 }])
	})

	it('returns the face-up share of plays per card in a deck holding it', () => {
		expect.hasAssertions()

		expect(
			summarise([
				{
					...RECORD,
					decks: [
						{ species: ['indentured'], subfactions: { indentured: 'syndics' } },
						{ species: [], subfactions: {} },
					],
					plays: [
						{ player: 0, defId: 'IND-C1', faceUp: true },
						{ player: 0, defId: 'IND-C1', faceUp: false },
					],
				},
			]).cards.find((row) => row.id === 'IND-C1'),
		).toMatchObject({ playsPerDeck: 2, faceUpShare: 0.5 })
	})

	it('returns the win rate of decks that played the card face-up, ignoring face-down and opposing plays', () => {
		expect.hasAssertions()
		const decks: GameRecord['decks'] = [
			{ species: ['indentured'], subfactions: { indentured: 'syndics' } },
			{ species: ['indentured'], subfactions: { indentured: 'syndics' } },
		]

		expect(
			summarise([
				{ ...RECORD, winner: 0, decks, plays: [{ player: 0, defId: 'IND-C1', faceUp: true }] },
				{ ...RECORD, winner: 0, decks, plays: [{ player: 0, defId: 'IND-C1', faceUp: false }] },
				{ ...RECORD, winner: 0, decks, plays: [{ player: 1, defId: 'IND-C1', faceUp: true }] },
			]).cards.find((row) => row.id === 'IND-C1'),
		).toMatchObject({ winRateWhenPlayedUp: 0.5, winRateWhenNotPlayedUp: 0.5 })
	})

	it('returns lane wins, breach share and turns since clear by Banner species', () => {
		expect.hasAssertions()

		expect(
			summarise([{ ...RECORD, laneWins: [{ species: 'tidebound', kind: 'breach', turnsSinceClear: 12 }] }])
				.laneWinsBySpecies,
		).toStrictEqual([{ species: 'tidebound', winsPerGame: 1, breachShare: 1, turnsPerWin: 12 }])
	})
})
