import {
	applyAction,
	BATTLEFIELDS,
	createGame,
	getLaneTotal,
	getOpponent,
	type LaneIndex,
	LANES,
	type Loadout,
	type PlayerId,
	SPECIES,
	type SpeciesId,
} from '@attrition/engine'
import { uniformInt } from 'pure-rand/distribution/uniformInt'
import { xoroshiro128plus } from 'pure-rand/generator/xoroshiro128plus'
import type { RandomGenerator } from 'pure-rand/types/RandomGenerator'
import { type BotSpec, resolveBot } from './bots.ts'
import { shuffle } from './shuffle.ts'

export type GameSpec = { seed: number; bots: [BotSpec, BotSpec] }

export type GameRecord = {
	winner: PlayerId | 'draw'
	turns: number
	firstPlayer: PlayerId
	battlefields: string[]
	decks: { species: SpeciesId[]; subfactions: Partial<Record<SpeciesId, string>> }[]
	plays: { player: PlayerId; defId: string; faceUp: boolean }[]
	laneWins: {
		species: SpeciesId
		opposingSpecies: SpeciesId
		player: PlayerId
		lane: LaneIndex
		kind: 'claim' | 'breach'
		turnsSinceClear: number
	}[]
	swings: number
	loopGuards: number
}

export const createRandomLoadout = (generator: RandomGenerator): Loadout => {
	const species = shuffle(
		SPECIES.map((entry) => entry.id),
		generator,
	)
	const buildPlayer = (picked: SpeciesId[]) => ({
		species: picked,
		subfactions: Object.fromEntries(
			picked.map((id) => [id, SPECIES.find((entry) => entry.id === id)?.subfactions[uniformInt(generator, 0, 1)]]),
		),
		banners: shuffle(picked, generator),
	})
	return {
		battlefields: shuffle(
			BATTLEFIELDS.map((battlefield) => battlefield.id),
			generator,
		).slice(0, LANES.length),
		players: [buildPlayer(species.slice(0, 3)), buildPlayer(species.slice(3, 6))],
		firstPlayer: uniformInt(generator, 0, 1) as PlayerId,
	}
}

export const playGame = ({ seed, bots }: GameSpec): GameRecord => {
	const generator = xoroshiro128plus(seed)
	const loadout = createRandomLoadout(generator)
	const seats = [resolveBot(bots[0]), resolveBot(bots[1])] as const
	let state = createGame({ seed: uniformInt(generator, 0, 2 ** 31 - 1), loadout })
	let currentTurn = state.turn
	const lastClearTurns = [currentTurn, currentTurn, currentTurn]
	const leaders = [0, 0, 0]
	const record: GameRecord = {
		winner: 'draw',
		turns: 0,
		firstPlayer: loadout.firstPlayer,
		battlefields: loadout.battlefields,
		decks: loadout.players.map((player) => ({ species: player.species, subfactions: player.subfactions })),
		plays: [],
		laneWins: [],
		swings: 0,
		loopGuards: 0,
	}
	while (state.phase !== 'over') {
		const pending = state.pending
		if (!pending) throw new Error('Game stalled without a pending choice')
		if (pending.prompt === 'mainAction') {
			for (const lane of LANES) {
				const leader = Math.sign(getLaneTotal(state, lane, 0) - getLaneTotal(state, lane, 1))
				if (leader !== 0 && leaders[lane] !== 0 && leader !== leaders[lane]) record.swings += 1
				if (leader !== 0) leaders[lane] = leader
			}
		}
		state = applyAction(state, seats[pending.player](state, generator))
		for (const event of state.events) {
			const lane = event.data?.lane as LaneIndex
			if (event.kind === 'turnStart') currentTurn = event.data?.turn as number
			if (event.kind === 'play' && event.player !== undefined && event.data?.from === 'hand') {
				const uid = event.secret?.data.uid as string
				record.plays.push({
					player: event.player,
					defId: state.cards[uid]?.defId ?? '',
					faceUp: event.data.faceUp === true,
				})
			}
			if ((event.kind === 'claim' || event.kind === 'breach') && event.player !== undefined) {
				const species = state.players[event.player].banners[lane]
				const opposingSpecies = state.players[getOpponent(event.player)].banners[lane]
				if (!species || !opposingSpecies) throw new Error(`No Banner in lane ${lane}`)
				record.laneWins.push({
					species,
					opposingSpecies,
					player: event.player,
					lane,
					kind: event.kind,
					turnsSinceClear: currentTurn - (lastClearTurns[lane] ?? 0),
				})
			}
			if (event.kind === 'clear') {
				lastClearTurns[lane] = currentTurn
				leaders[lane] = 0
			}
			if (event.kind === 'loopGuard') record.loopGuards += 1
		}
	}
	record.winner = state.winner ?? 'draw'
	record.turns = state.turn
	return record
}
