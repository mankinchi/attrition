import { describe, expect, it } from 'vitest'
import type { GameRecord } from './game.ts'
import { summarise } from './stats.ts'

const RECORD: GameRecord = {
	winner: 'draw',
	turns: 40,
	firstPlayer: 0,
	battlefields: [],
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

	it('returns the win rate of each species against each opposing species', () => {
		expect.hasAssertions()

		expect(
			summarise([
				{
					...RECORD,
					winner: 0,
					decks: [
						{ species: ['sepsis'], subfactions: { sepsis: 'pyre' } },
						{ species: ['gorrak'], subfactions: { gorrak: 'breakers' } },
					],
				},
			]).speciesMatchups,
		).toStrictEqual([
			{ key: 'sepsis vs gorrak', games: 1, winRate: 1 },
			{ key: 'gorrak vs sepsis', games: 1, winRate: 0 },
		])
	})

	it('returns the win rate of each 3-species deck regardless of sub-factions', () => {
		expect.hasAssertions()
		const opposingDeck: GameRecord['decks'][number] = {
			species: ['indentured', 'tidebound', 'chronoliths'],
			subfactions: { indentured: 'syndics', tidebound: 'herd', chronoliths: 'echo' },
		}

		expect(
			summarise([
				{
					...RECORD,
					winner: 0,
					decks: [
						{
							species: ['murmur', 'gorrak', 'sepsis'],
							subfactions: { murmur: 'sleepers', gorrak: 'breakers', sepsis: 'pyre' },
						},
						opposingDeck,
					],
				},
				{
					...RECORD,
					winner: 1,
					decks: [
						{
							species: ['murmur', 'gorrak', 'sepsis'],
							subfactions: { murmur: 'contagion', gorrak: 'reavers', sepsis: 'synod' },
						},
						opposingDeck,
					],
				},
			]).speciesDecks,
		).toStrictEqual([
			{ key: 'gorrak + murmur + sepsis', games: 2, winRate: 0.5 },
			{ key: 'chronoliths + indentured + tidebound', games: 2, winRate: 0.5 },
		])
	})

	it('returns the first player win rate in games holding each battlefield', () => {
		expect.hasAssertions()

		expect(
			summarise([
				{ ...RECORD, firstPlayer: 0, winner: 0, battlefields: ['BF-01', 'BF-02', 'BF-03'] },
				{ ...RECORD, firstPlayer: 0, winner: 1, battlefields: ['BF-01', 'BF-04', 'BF-05'] },
			]).battlefields.find((row) => row.id === 'BF-01'),
		).toMatchObject({ games: 2, firstPlayerWinRate: 0.5 })
	})

	it('returns the share of contested lanes each Banner species won on the battlefield', () => {
		expect.hasAssertions()

		expect(
			summarise([
				{
					...RECORD,
					battlefields: ['BF-01', 'BF-02', 'BF-03'],
					laneWins: [
						{ species: 'murmur', opposingSpecies: 'gorrak', player: 0, lane: 1, kind: 'claim', turnsSinceClear: 9 },
						{ species: 'murmur', opposingSpecies: 'gorrak', player: 0, lane: 1, kind: 'claim', turnsSinceClear: 9 },
						{ species: 'gorrak', opposingSpecies: 'murmur', player: 1, lane: 1, kind: 'claim', turnsSinceClear: 9 },
					],
				},
			]).battlefields.find((row) => row.id === 'BF-02')?.laneShares,
		).toStrictEqual([
			{ key: 'murmur', games: 3, winRate: 2 / 3 },
			{ key: 'gorrak', games: 3, winRate: 1 / 3 },
		])
	})

	it('returns lane wins per game on each battlefield', () => {
		expect.hasAssertions()

		expect(
			summarise([
				{
					...RECORD,
					battlefields: ['BF-01', 'BF-02', 'BF-03'],
					laneWins: [
						{ species: 'gorrak', opposingSpecies: 'sepsis', player: 1, lane: 2, kind: 'claim', turnsSinceClear: 9 },
						{ species: 'sepsis', opposingSpecies: 'gorrak', player: 0, lane: 2, kind: 'claim', turnsSinceClear: 9 },
					],
				},
			]).battlefields.find((row) => row.id === 'BF-03')?.laneWinsPerGame,
		).toBe(2)
	})

	it('returns the first player share of lane wins on each battlefield', () => {
		expect.hasAssertions()

		expect(
			summarise([
				{
					...RECORD,
					firstPlayer: 1,
					battlefields: ['BF-01', 'BF-02', 'BF-03'],
					laneWins: [
						{ species: 'gorrak', opposingSpecies: 'sepsis', player: 1, lane: 2, kind: 'claim', turnsSinceClear: 9 },
						{ species: 'sepsis', opposingSpecies: 'gorrak', player: 0, lane: 2, kind: 'claim', turnsSinceClear: 9 },
						{ species: 'gorrak', opposingSpecies: 'sepsis', player: 1, lane: 2, kind: 'claim', turnsSinceClear: 9 },
					],
				},
			]).battlefields.find((row) => row.id === 'BF-03')?.firstPlayerLaneWinShare,
		).toBe(2 / 3)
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
			summarise([
				{
					...RECORD,
					laneWins: [
						{
							species: 'tidebound',
							opposingSpecies: 'murmur',
							player: 0,
							lane: 0,
							kind: 'breach',
							turnsSinceClear: 12,
						},
					],
				},
			]).laneWinsBySpecies,
		).toStrictEqual([{ species: 'tidebound', winsPerGame: 1, breachShare: 1, turnsPerWin: 12 }])
	})
})
