import {
	findOnField,
	getContextForLocation,
	getDef,
	getOpponent,
	getRuleForLane,
	isExposed,
	isSlotActive,
	LANES,
	listActiveAbilities,
	listFieldCards,
} from './board.ts'
import { BATTLEFIELDS } from './data/battlefields.ts'
import { CARDS } from './data/cards.ts'
import { DRAFT_ORDER, HAND_SIZE, RESOLUTION_LIMIT, STARTING_HAND, TURN_CAP } from './data/rules.ts'
import { SPECIES } from './data/species.ts'
import { cloneState } from './clone.ts'
import { askQuestion, runEffect } from './effects.ts'
import {
	clearLane,
	discardCards,
	drawCards,
	giveCard,
	describeCards,
	pushEffects,
	queueListeners,
	takeTopOfDeck,
} from './mutations.ts'
import { listPlays, playCard } from './plays.ts'
import { randomInt, seedRng, shuffleInPlace } from './rng.ts'
import type { Action, GameState, Loadout, Option, PlayerId, PlayerState, SpeciesId, Step } from './types.ts'
import { getLaneTotal, getQualifyingLanes, isConditionMet } from './values.ts'

const createPlayer = (): PlayerState => ({
	species: [],
	subfactions: {},
	banners: [],
	hand: [],
	deck: [],
	scrap: [],
	marks: [false, false, false],
})

const listPermutations = <T>(items: T[]): T[][] =>
	items.length <= 1
		? [items]
		: items.flatMap((item, index) =>
				listPermutations([...items.slice(0, index), ...items.slice(index + 1)]).map((rest) => [item, ...rest]),
			)

const listSubfactionCombos = (species: SpeciesId[]) =>
	species.reduce<string[][]>(
		(combos, id) => {
			const options = SPECIES.find((entry) => entry.id === id)?.subfactions ?? []
			return combos.flatMap((combo) => options.map((option) => [...combo, option]))
		},
		[[]],
	)

const getTimedSteps = (state: GameState, timing: 'startOfTurn' | 'endOfTurn') => {
	const steps: Step[] = []
	if (timing === 'startOfTurn') {
		for (const lane of LANES) steps.push({ kind: 'battlefieldTimed', lane })
	}
	for (const location of listFieldCards(state)) {
		if (location.side !== state.active) continue
		const def = getDef(state, location.uid)
		for (const slot of ['presence', 'stance'] as const) {
			def[slot]?.forEach((ability, abilityIndex) => {
				if (ability.kind !== 'timed' || ability.timing !== timing) return
				steps.push({ kind: 'timed', source: location.uid, abilityIndex, slot })
			})
		}
	}
	return steps
}

const buildDecks = (state: GameState) => {
	const all: { defId: string; owner: PlayerId }[] = []
	for (const owner of [0, 1] as const) {
		const player = state.players[owner]
		for (const species of player.species) {
			const subfaction = player.subfactions[species]
			for (const card of CARDS) {
				if (card.species === species && (card.group === 'core' || card.group === subfaction)) {
					all.push({ defId: card.id, owner })
				}
			}
		}
	}
	shuffleInPlace(state, all)
	all.forEach(({ defId, owner }, index) => {
		const uid = `c${index + 1}`
		state.cards[uid] = { uid, defId, owner }
		state.players[owner].deck.push(uid)
	})
	for (const owner of [0, 1] as const) {
		shuffleInPlace(state, state.players[owner].deck)
		drawCards(state, owner, STARTING_HAND)
	}
}

const runStep = (state: GameState, step: Step): 'done' | 'waiting' => {
	const ask = (question: Parameters<typeof askQuestion>[2]) => step.chosen ?? askQuestion(state, null, question)
	const active = state.active

	switch (step.kind) {
		case 'draftPick': {
			const picker =
				DRAFT_ORDER[state.draft.pickIndex] === 0 ? state.draft.firstDrafter : getOpponent(state.draft.firstDrafter)
			const taken = [...state.players[0].species, ...state.players[1].species]
			const chosen = ask({
				player: picker,
				prompt: 'draftSpecies',
				options: SPECIES.filter((entry) => !taken.includes(entry.id)).map((entry) => ({
					kind: 'species',
					species: entry.id,
				})),
				min: 1,
				max: 1,
				revealsOptions: true,
			})
			if (!chosen) return 'waiting'
			const [pick] = chosen
			if (pick?.kind !== 'species') return 'done'
			state.players[picker].species.push(pick.species)
			state.events.push({ kind: 'draftPick', player: picker, data: { species: pick.species } })
			state.draft.pickIndex += 1
			if (state.draft.pickIndex < DRAFT_ORDER.length) state.steps.unshift({ kind: 'draftPick' })
			return 'done'
		}
		case 'chooseSubfactions': {
			state.phase = 'subfactions'
			const species = state.players[step.player].species
			const chosen = ask({
				player: step.player,
				prompt: 'chooseSubfactions',
				options: listSubfactionCombos(species).map((picks) => ({ kind: 'subfactions', picks })),
				min: 1,
				max: 1,
				revealsOptions: true,
			})
			if (!chosen) return 'waiting'
			const [pick] = chosen
			if (pick?.kind !== 'subfactions') return 'done'
			species.forEach((id, index) => {
				state.players[step.player].subfactions[id] = pick.picks[index]
			})
			return 'done'
		}
		case 'revealBattlefields': {
			const pool = BATTLEFIELDS.map((battlefield) => battlefield.id)
			shuffleInPlace(state, pool)
			state.lanes = pool.slice(0, LANES.length).map((battlefield) => ({ battlefield, stacks: [[], []] }))
			state.events.push({ kind: 'battlefields', data: { battlefields: pool.slice(0, LANES.length) } })
			return 'done'
		}
		case 'assignBanners': {
			state.phase = 'banners'
			const chosen = ask({
				player: step.player,
				prompt: 'assignBanners',
				options: listPermutations(state.players[step.player].species).map((order) => ({ kind: 'banners', order })),
				min: 1,
				max: 1,
				revealsOptions: true,
			})
			if (!chosen) return 'waiting'
			const [pick] = chosen
			if (pick?.kind === 'banners') state.players[step.player].banners = pick.order
			return 'done'
		}
		case 'deal': {
			buildDecks(state)
			state.phase = 'play'
			state.active = state.firstPlayer
			state.turn = 1
			state.events.push({ kind: 'turnStart', player: state.active, data: { turn: state.turn } })
			state.steps.unshift({ kind: 'laneCheck' })
			return 'done'
		}
		case 'laneCheck': {
			const qualifying = getQualifyingLanes(state, active)
			if (qualifying.length === 0) {
				state.steps.unshift(
					{ kind: 'startOfTurn' },
					{ kind: 'action' },
					{ kind: 'endOfTurn' },
					{ kind: 'cull' },
					{ kind: 'passTurn' },
				)
				return 'done'
			}
			const chosen = ask({
				player: active,
				prompt: 'winLane',
				options: qualifying.map((lane) => ({ kind: 'lane', lane })),
				min: 1,
				max: 1,
			})
			if (!chosen) return 'waiting'
			const [pick] = chosen
			if (pick?.kind !== 'lane') return 'done'
			state.steps.unshift(
				{ kind: 'winLane', lane: pick.lane },
				{ kind: 'clearLane', lane: pick.lane },
				{ kind: 'victoryCheck' },
				{ kind: 'cull' },
				{ kind: 'passTurn' },
			)
			return 'done'
		}
		case 'winLane': {
			const activeState = state.players[active]
			if (activeState.marks[step.lane]) {
				const uid = takeTopOfDeck(state, getOpponent(active))
				if (uid) giveCard(state, uid, active)
				state.events.push({
					kind: 'breach',
					player: active,
					data: { lane: step.lane },
					secret: { for: active, data: { cards: describeCards(state, uid ? [uid] : []) } },
				})
			} else {
				activeState.marks[step.lane] = true
				state.events.push({ kind: 'claim', player: active, data: { lane: step.lane } })
			}
			queueListeners(state, 'youWinLane', (owner) => owner.side === active)
			queueListeners(state, 'opponentWinsLane', (owner) => owner.side !== active)
			const rule = getRuleForLane(state, step.lane)
			if (rule.kind === 'winnerDraws') drawCards(state, active, rule.count)
			return 'done'
		}
		case 'clearLane': {
			clearLane(state, step.lane)
			return 'done'
		}
		case 'victoryCheck': {
			if (state.players[active].marks.every(Boolean)) {
				state.winner = active
				state.phase = 'over'
				state.events.push({ kind: 'gameOver', player: active })
			}
			return 'done'
		}
		case 'startOfTurn':
		case 'endOfTurn': {
			state.steps.unshift(...getTimedSteps(state, step.kind))
			return 'done'
		}
		case 'battlefieldTimed': {
			if (
				getRuleForLane(state, step.lane).kind === 'leaderSeesHand' &&
				getLaneTotal(state, step.lane, active) > getLaneTotal(state, step.lane, getOpponent(active))
			) {
				pushEffects(state, [{ kind: 'lookOpponentHand' }], { controller: active, lane: step.lane })
			}
			return 'done'
		}
		case 'timed': {
			const location = findOnField(state, step.source)
			if (!location || location.side !== active || !isSlotActive(state, location, step.slot)) return 'done'
			const ability = getDef(state, step.source)[step.slot]?.[step.abilityIndex]
			if (ability?.kind !== 'timed') return 'done'
			const ctx = getContextForLocation(location)
			if (ability.condition && !isConditionMet(state, ability.condition, ctx)) return 'done'
			state.events.push({
				kind: 'trigger',
				player: active,
				data: { uid: step.source, slot: step.slot, abilityIndex: step.abilityIndex },
			})
			pushEffects(state, ability.effects, ctx)
			const doubled = listActiveAbilities(state).some(
				(entry) =>
					entry.ability.kind === 'doubleTimed' &&
					entry.location.side === location.side &&
					entry.location.lane === location.lane,
			)
			if (doubled && !step.repeat) state.steps.unshift({ ...step, repeat: true })
			return 'done'
		}
		case 'action': {
			const hand = state.players[active].hand
			const options: Option[] = [
				...listPlays(state, active, hand, { faceUp: true, faceDown: true }),
				{ kind: 'resupply' },
			]
			const chosen = ask({ player: active, prompt: 'mainAction', options, min: 1, max: 1, revealsOptions: true })
			if (!chosen) return 'waiting'
			const [pick] = chosen
			if (pick?.kind === 'play') playCard(state, active, pick, 'hand')
			if (pick?.kind === 'resupply') {
				const bonus = listFieldCards(state)
					.filter((location) => location.side === active && isSlotActive(state, location, 'presence'))
					.flatMap((location) => getDef(state, location.uid).presence ?? [])
					.reduce((sum, ability) => sum + (ability.kind === 'resupplyBonus' ? ability.amount : 0), 0)
				state.events.push({ kind: 'resupply', player: active })
				drawCards(state, active, Math.max(0, HAND_SIZE - hand.length) + bonus)
			}
			return 'done'
		}
		case 'cull': {
			const hand = state.players[active].hand
			const excess = hand.length - HAND_SIZE
			if (excess <= 0) return 'done'
			const chosen = ask({
				player: active,
				prompt: 'cull',
				options: hand.map((uid) => ({ kind: 'card', uid })),
				min: excess,
				max: excess,
				revealsOptions: true,
			})
			if (!chosen) return 'waiting'
			discardCards(
				state,
				active,
				chosen.flatMap((option) => (option.kind === 'card' ? [option.uid] : [])),
			)
			return 'done'
		}
		case 'passTurn': {
			if (state.turn >= TURN_CAP) {
				const [marks0, marks1] = state.players.map((player) => player.marks.filter(Boolean).length)
				state.winner = marks0 === marks1 ? 'draw' : (marks0 ?? 0) > (marks1 ?? 0) ? 0 : 1
				state.phase = 'over'
				state.events.push({ kind: 'gameOver', data: { reason: 'turnCap' } })
				return 'done'
			}
			state.turn += 1
			state.active = getOpponent(active)
			state.events.push({ kind: 'turnStart', player: state.active, data: { turn: state.turn } })
			state.steps.unshift({ kind: 'laneCheck' })
			return 'done'
		}
	}
}

export const continueGame = (state: GameState) => {
	while (!state.pending && state.phase !== 'over') {
		const item = state.work.shift()
		if (item) {
			state.resolutions += 1
			runEffect(state, item)
		} else {
			const trigger = state.queue.shift()
			if (trigger) {
				state.resolutions += 1
				if (trigger.kind === 'ability') {
					state.events.push({
						kind: 'trigger',
						player: trigger.ctx.controller,
						data: { uid: trigger.ctx.source, slot: trigger.slot, abilityIndex: trigger.abilityIndex },
					})
					const ability = getDef(state, trigger.ctx.source)[trigger.slot]?.[trigger.abilityIndex]
					if (ability?.kind === 'onEvent') pushEffects(state, ability.effects, trigger.ctx)
				} else {
					const location = findOnField(state, trigger.uid)
					const exposed = location && isExposed(state, location)
					if (exposed) {
						state.events.push({ kind: 'surge', player: location.side, data: { uid: trigger.uid } })
						pushEffects(state, getDef(state, trigger.uid).surge ?? [], getContextForLocation(location))
					} else {
						state.events.push({ kind: 'fizzle', data: { uid: trigger.uid } })
					}
				}
			} else {
				const step = state.steps.shift()
				if (!step) throw new Error('No steps left')
				state.resolutions = 0
				if (runStep(state, step) === 'waiting') state.steps.unshift(step)
			}
		}
		if (state.resolutions >= RESOLUTION_LIMIT) {
			state.work = []
			state.queue = []
			state.events.push({ kind: 'loopGuard' })
		}
	}
}

export const SETUP_MODES = ['draft', 'randomSpecies', 'randomAll'] as const
export type SetupMode = (typeof SETUP_MODES)[number]

type GameConfig = { seed: number; loadout?: Loadout; setup?: SetupMode; alwaysAsk?: [boolean, boolean] }

const SPECIES_PER_PLAYER = DRAFT_ORDER.length / 2

const assignRandomSpecies = (state: GameState, withSubfactions: boolean) => {
	const pool = [...SPECIES]
	shuffleInPlace(state, pool)
	const { firstDrafter } = state.draft
	pool.slice(0, SPECIES_PER_PLAYER * 2).forEach(({ id, subfactions }, index) => {
		const player = index < SPECIES_PER_PLAYER ? firstDrafter : getOpponent(firstDrafter)
		state.players[player].species.push(id)
		state.events.push({ kind: 'draftPick', player, data: { species: id } })
		if (withSubfactions)
			state.players[player].subfactions[id] = subfactions[randomInt(state, 0, subfactions.length - 1)]
	})
}

export const createGame = ({ seed, loadout, setup = 'draft', alwaysAsk = [false, false] }: GameConfig) => {
	const state: GameState = {
		rng: seedRng(seed),
		phase: 'draft',
		turn: 0,
		active: 0,
		firstPlayer: 0,
		cards: {},
		players: [createPlayer(), createPlayer()],
		lanes: [],
		draft: { pickIndex: 0, firstDrafter: 0 },
		steps: [],
		work: [],
		queue: [],
		pending: null,
		resolutions: 0,
		alwaysAsk,
		winner: null,
		events: [],
	}
	if (loadout) {
		state.lanes = loadout.battlefields.map((battlefield) => ({ battlefield, stacks: [[], []] }))
		loadout.players.forEach((player, index) => {
			Object.assign(state.players[index as PlayerId], {
				species: [...player.species],
				subfactions: { ...player.subfactions },
				banners: [...player.banners],
			})
		})
		state.firstPlayer = loadout.firstPlayer
		state.steps = [{ kind: 'deal' }]
	} else {
		const firstDrafter = randomInt(state, 0, 1) as PlayerId
		const second = getOpponent(firstDrafter)
		state.draft = { pickIndex: 0, firstDrafter }
		state.firstPlayer = second
		if (setup === 'draft') state.steps.push({ kind: 'draftPick' })
		else assignRandomSpecies(state, setup === 'randomAll')
		if (setup !== 'randomAll') {
			state.steps.push(
				{ kind: 'chooseSubfactions', player: firstDrafter },
				{ kind: 'chooseSubfactions', player: second },
			)
		}
		state.steps.push(
			{ kind: 'revealBattlefields' },
			{ kind: 'assignBanners', player: firstDrafter },
			{ kind: 'assignBanners', player: second },
			{ kind: 'deal' },
		)
	}
	continueGame(state)
	return state
}

const listCombinations = (count: number, size: number): number[][] => {
	if (size === 0) return [[]]
	const result: number[][] = []
	for (let first = 0; first <= count - size; first++) {
		for (const rest of listCombinations(count - first - 1, size - 1)) {
			result.push([first, ...rest.map((index) => index + first + 1)])
		}
	}
	return result
}

export const getLegalActions = (state: GameState): Action[] => {
	const pending = state.pending
	if (!pending) return []
	const picks: number[][] = []
	for (let size = pending.min; size <= pending.max; size++) {
		for (const combination of listCombinations(pending.options.length, size)) {
			if (pending.ordered) picks.push(...listPermutations(combination))
			else picks.push(combination)
		}
	}
	return picks.map((indices) => ({ player: pending.player, picks: indices }))
}

const isValidPick = (state: GameState, action: Action) => {
	const pending = state.pending
	if (!pending || action.player !== pending.player) return false
	const unique = new Set(action.picks)
	return (
		unique.size === action.picks.length &&
		action.picks.length >= pending.min &&
		action.picks.length <= pending.max &&
		action.picks.every((index) => Number.isInteger(index) && index >= 0 && index < pending.options.length)
	)
}

export const applyAction = (state: GameState, action: Action) => {
	if (!isValidPick(state, action)) throw new Error('Illegal action')
	const next = cloneState(state)
	next.events = []
	const pending = next.pending
	if (!pending) throw new Error('Nothing to answer')
	const chosen = action.picks.map((index) => pending.options[index] as Option)
	next.pending = null
	if (pending.resume) {
		next.work.unshift({ ...pending.resume, chosen })
	} else {
		const step = next.steps[0]
		if (step) step.chosen = chosen
	}
	continueGame(next)
	return next
}
