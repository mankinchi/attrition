import { CARDS, getOpponent, type PlayerId } from '@attrition/engine'
import type { GameRecord } from './game.ts'

export type Tally = { games: number; points: number }

export const addResult = (tallies: Map<string, Tally>, key: string, points: number) => {
	const tally = tallies.get(key) ?? { games: 0, points: 0 }
	tally.games += 1
	tally.points += points
	tallies.set(key, tally)
}

export const getPointsFor = (record: GameRecord, player: PlayerId) => {
	if (record.winner === 'draw') return 0.5
	return record.winner === player ? 1 : 0
}

const getPercentile = (sorted: number[], fraction: number) => sorted[Math.floor((sorted.length - 1) * fraction)] ?? 0

const getRateFor = (tally: Tally | undefined) => (tally ? tally.points / tally.games : undefined)

export const toRates = (tallies: Map<string, Tally>) =>
	[...tallies.entries()]
		.map(([key, { games, points }]) => ({ key, games, winRate: points / games }))
		.toSorted((a, b) => b.winRate - a.winRate)

export const summarise = (records: GameRecord[]) => {
	const species = new Map<string, Tally>()
	const subfactions = new Map<string, Tally>()
	const decks = new Map<string, Tally>()
	const speciesMatchups = new Map<string, Tally>()
	const firstPlayer: Tally = { games: 0, points: 0 }
	const cardPlays = new Map<string, { faceUp: number; faceDown: number; decks: number }>()
	const playedFaceUp = new Map<string, Tally>()
	const notPlayedFaceUp = new Map<string, Tally>()
	const laneWins = new Map<string, { claims: number; breaches: number; turns: number }>()
	const turns = records.map((record) => record.turns).toSorted((a, b) => a - b)

	for (const record of records) {
		firstPlayer.games += 1
		firstPlayer.points += getPointsFor(record, record.firstPlayer)
		record.decks.forEach((deck, index) => {
			const player = index as PlayerId
			const points = getPointsFor(record, player)
			const labels = deck.species.map((id) => `${id}/${deck.subfactions[id]}`)
			for (const id of deck.species) addResult(species, id, points)
			for (const label of labels) addResult(subfactions, label, points)
			addResult(decks, labels.toSorted().join(' + '), points)
			for (const own of deck.species) {
				for (const other of record.decks[getOpponent(player)]?.species ?? []) {
					addResult(speciesMatchups, `${own} vs ${other}`, points)
				}
			}
			for (const card of CARDS) {
				if (!deck.species.includes(card.species)) continue
				if (card.group !== 'core' && card.group !== deck.subfactions[card.species]) continue
				const entry = cardPlays.get(card.id) ?? { faceUp: 0, faceDown: 0, decks: 0 }
				entry.decks += 1
				cardPlays.set(card.id, entry)
				const played = record.plays.some((play) => play.player === player && play.defId === card.id && play.faceUp)
				addResult(played ? playedFaceUp : notPlayedFaceUp, card.id, points)
			}
		})
		for (const play of record.plays) {
			const entry = cardPlays.get(play.defId)
			if (!entry) continue
			if (play.faceUp) entry.faceUp += 1
			else entry.faceDown += 1
		}
		for (const win of record.laneWins) {
			const entry = laneWins.get(win.species) ?? { claims: 0, breaches: 0, turns: 0 }
			if (win.kind === 'claim') entry.claims += 1
			else entry.breaches += 1
			entry.turns += win.turnsSinceClear
			laneWins.set(win.species, entry)
		}
	}

	return {
		games: records.length,
		draws: records.filter((record) => record.winner === 'draw').length,
		loopGuards: records.reduce((sum, record) => sum + record.loopGuards, 0),
		firstPlayerWinRate: firstPlayer.points / Math.max(1, firstPlayer.games),
		turns: {
			mean: turns.reduce((sum, value) => sum + value, 0) / Math.max(1, turns.length),
			p10: getPercentile(turns, 0.1),
			median: getPercentile(turns, 0.5),
			p90: getPercentile(turns, 0.9),
		},
		swingsPerGame: records.reduce((sum, record) => sum + record.swings, 0) / Math.max(1, records.length),
		species: toRates(species),
		subfactions: toRates(subfactions),
		decks: toRates(decks),
		speciesMatchups: toRates(speciesMatchups),
		cards: [...cardPlays.entries()]
			.map(([id, entry]) => ({
				id,
				name: CARDS.find((card) => card.id === id)?.name ?? id,
				playsPerDeck: (entry.faceUp + entry.faceDown) / Math.max(1, entry.decks),
				faceUpShare: entry.faceUp / Math.max(1, entry.faceUp + entry.faceDown),
				winRateWhenPlayedUp: getRateFor(playedFaceUp.get(id)),
				winRateWhenNotPlayedUp: getRateFor(notPlayedFaceUp.get(id)),
			}))
			.toSorted((a, b) => a.id.localeCompare(b.id)),
		laneWinsBySpecies: [...laneWins.entries()]
			.map(([id, entry]) => ({
				species: id,
				winsPerGame: (entry.claims + entry.breaches) / Math.max(1, records.length),
				breachShare: entry.breaches / Math.max(1, entry.claims + entry.breaches),
				turnsPerWin: entry.turns / Math.max(1, entry.claims + entry.breaches),
			}))
			.toSorted((a, b) => b.winsPerGame - a.winsPerGame),
	}
}

type Summary = ReturnType<typeof summarise>

const formatPercent = (value: number | undefined) => (value === undefined ? '-' : `${(value * 100).toFixed(1)}%`)

export const formatSummary = (summary: Summary) => {
	const lines: string[] = []
	const pushSection = (title: string) => lines.push('', `== ${title} ==`)
	lines.push(
		`Games ${summary.games} | draws ${formatPercent(summary.draws / Math.max(1, summary.games))} | loop guards ${summary.loopGuards}`,
		`First player win rate ${formatPercent(summary.firstPlayerWinRate)}`,
		`Turns mean ${summary.turns.mean.toFixed(1)} | p10 ${summary.turns.p10} | median ${summary.turns.median} | p90 ${summary.turns.p90}`,
		`Lane lead swings per game ${summary.swingsPerGame.toFixed(2)}`,
	)
	pushSection('Species')
	for (const row of summary.species)
		lines.push(`${row.key.padEnd(14)} ${formatPercent(row.winRate).padStart(6)}  (${row.games})`)
	pushSection('Sub-factions (target 45%–55%)')
	for (const row of summary.subfactions) {
		const flag = row.winRate < 0.45 || row.winRate > 0.55 ? ' ⚠' : ''
		lines.push(`${row.key.padEnd(24)} ${formatPercent(row.winRate).padStart(6)}  (${row.games})${flag}`)
	}
	pushSection('Lane wins by Banner species')
	for (const row of summary.laneWinsBySpecies) {
		lines.push(
			`${row.species.padEnd(14)} ${row.winsPerGame.toFixed(2)}/game  breaches ${formatPercent(row.breachShare).padStart(6)}  turns since clear ${row.turnsPerWin.toFixed(1)}`,
		)
	}
	pushSection('Best and worst decks (min 20 games)')
	const decks = summary.decks.filter((row) => row.games >= 20)
	for (const row of decks.length > 10 ? [...decks.slice(0, 5), ...decks.slice(-5)] : decks) {
		lines.push(`${formatPercent(row.winRate).padStart(6)}  ${row.key}  (${row.games})`)
	}
	pushSection('Cards: plays per deck, face-up share, win rate when played face-up / not')
	for (const row of summary.cards) {
		lines.push(
			`${row.id} ${row.name.padEnd(24)} ${row.playsPerDeck.toFixed(2).padStart(5)}  up ${formatPercent(row.faceUpShare).padStart(6)}  win ${formatPercent(row.winRateWhenPlayedUp).padStart(6)} / ${formatPercent(row.winRateWhenNotPlayedUp).padStart(6)}`,
		)
	}
	return lines.join('\n')
}
