import {
	type FieldLocation,
	findOnField,
	getContextForLocation,
	getDef,
	getOpponent,
	getRuleForLane,
	getStack,
	isProtectedFrom,
	LANES,
	listActiveAbilities,
	listFieldCards,
	matchesFilter,
} from './board.ts'
import {
	collapseStack,
	collectListeners,
	describeCards,
	destroyCard,
	discardCards,
	drawCards,
	flipCards,
	giveCard,
	moveOnField,
	peekDeck,
	placeOnStack,
	pushEffects,
	queueListeners,
	swapAcross,
	takeFromField,
	takeTopOfDeck,
} from './mutations.ts'
import { listPlays, playCard } from './plays.ts'
import { randomInt, shuffleInPlace } from './rng.ts'
import type { CardFilter, Choice, EffectContext, GameState, LaneIndex, Option, WorkItem } from './types.ts'
import { getCardValue, isConditionMet } from './values.ts'

type Question = Omit<Choice, 'resume' | 'ordered' | 'revealsOptions'> & {
	ordered?: boolean
	revealsOptions?: boolean
}

const getAutoAnswer = (question: Question) => {
	const { options, min, max } = question
	if (question.prompt === 'mainAction' || question.prompt === 'winLane') return null
	if (options.length === 0) return []
	if (min === max && max === options.length && (!question.ordered || options.length === 1)) return options
	if (min === 1 && max === 1 && options.length === 1) return options
	return null
}

export const askQuestion = (state: GameState, item: WorkItem | null, question: Question) => {
	if (item?.chosen) {
		const chosen = item.chosen
		item.chosen = undefined
		return chosen
	}
	const clamped = {
		...question,
		min: Math.min(question.min, question.options.length),
		max: Math.min(question.max, question.options.length),
	}
	const auto = state.alwaysAsk[clamped.player] && clamped.options.length > 0 ? null : getAutoAnswer(clamped)
	if (auto) return auto
	state.pending = {
		...clamped,
		ordered: clamped.ordered ?? false,
		revealsOptions: clamped.revealsOptions ?? false,
		resume: item && { ...item, memo: item.memo && [...item.memo] },
	}
	return null
}

const toCardOptions = (uids: string[]): Option[] => uids.map((uid) => ({ kind: 'card', uid }))

const toUids = (options: Option[]) => options.flatMap((option) => (option.kind === 'card' ? [option.uid] : []))

const findTargets = (state: GameState, filter: CardFilter, ctx: EffectContext) => {
	const abilities = listActiveAbilities(state)
	return listFieldCards(state).filter(
		(location) =>
			matchesFilter(state, filter, location, ctx, (other) => getCardValue(state, other)) &&
			!isProtectedFrom(state, location, ctx.controller, abilities),
	)
}

const pickTarget = (state: GameState, item: WorkItem, targets: FieldLocation[], optional: boolean) => {
	const chosen = askQuestion(state, item, {
		player: item.ctx.controller,
		prompt: 'chooseTarget',
		options: toCardOptions(targets.map((target) => target.uid)),
		min: optional ? 0 : 1,
		max: 1,
	})
	const [uid] = toUids(chosen ?? [])
	return uid ? findOnField(state, uid) : null
}

export const runEffect = (state: GameState, item: WorkItem) => {
	const { effect, ctx } = item
	const opponent = getOpponent(ctx.controller)
	const sourceLocation = ctx.source ? findOnField(state, ctx.source) : null
	if (sourceLocation) ctx.lane = sourceLocation.lane
	const allowsShift = (lane: LaneIndex) => getRuleForLane(state, lane).kind !== 'noShift'
	const queueShiftListeners = () => queueListeners(state, 'youShift', (owner) => owner.side === ctx.controller)

	switch (effect.kind) {
		case 'draw': {
			if (effect.condition && !isConditionMet(state, effect.condition, ctx)) return
			drawCards(state, ctx.controller, effect.count)
			return
		}
		case 'discard': {
			const discarder = effect.discarder === 'self' ? ctx.controller : opponent
			const hand = state.players[discarder].hand
			const chosen = askQuestion(state, item, {
				player: discarder,
				prompt: 'chooseDiscard',
				options: toCardOptions(hand),
				min: effect.count,
				max: effect.count,
				revealsOptions: true,
			})
			if (!chosen) return
			discardCards(state, discarder, toUids(chosen))
			return
		}
		case 'discardThenDraw': {
			const chosen = askQuestion(state, item, {
				player: ctx.controller,
				prompt: 'chooseDiscard',
				options: toCardOptions(state.players[ctx.controller].hand),
				min: 0,
				max: effect.max,
				revealsOptions: true,
			})
			if (!chosen) return
			discardCards(state, ctx.controller, toUids(chosen))
			drawCards(state, ctx.controller, chosen.length + effect.bonus)
			return
		}
		case 'playFromHand':
		case 'playFromScrap': {
			const zone = effect.kind === 'playFromHand' ? 'hand' : 'scrap'
			const sourceSpecies = ctx.source ? getDef(state, ctx.source).species : null
			const candidates = state.players[ctx.controller][zone].filter((uid) => {
				const def = getDef(state, uid)
				if (effect.kind === 'playFromScrap') return def.value <= effect.printedMax
				if (effect.species === 'same') return def.species === sourceSpecies
				if (effect.species === 'other') return def.species !== sourceSpecies
				return true
			})
			const chosen = askQuestion(state, item, {
				player: ctx.controller,
				prompt: zone === 'hand' ? 'chooseFromHand' : 'chooseFromScrap',
				options: listPlays(state, ctx.controller, candidates, {
					faceUp: effect.facing === 'up',
					faceDown: effect.facing === 'down',
				}),
				min: effect.kind === 'playFromHand' && effect.optional ? 0 : 1,
				max: 1,
				revealsOptions: true,
			})
			const [play] = chosen ?? []
			if (play?.kind === 'play') playCard(state, ctx.controller, play, zone)
			return
		}
		case 'scrapToHand': {
			const chosen = askQuestion(state, item, {
				player: ctx.controller,
				prompt: 'chooseFromScrap',
				options: toCardOptions(state.players[ctx.controller].scrap),
				min: 1,
				max: 1,
				revealsOptions: true,
			})
			const [uid] = toUids(chosen ?? [])
			if (!uid) return
			const controllerState = state.players[ctx.controller]
			controllerState.scrap.splice(controllerState.scrap.indexOf(uid), 1)
			controllerState.hand.push(uid)
			state.events.push({ kind: 'scrapToHand', player: ctx.controller, data: { uid } })
			return
		}
		case 'destroy': {
			const targets = findTargets(state, effect.target, ctx)
			if (targets.length === 0) {
				if (effect.otherwise) pushEffects(state, effect.otherwise, ctx)
				return
			}
			const target = pickTarget(state, item, targets, effect.optional ?? false)
			if (!target) return
			const lastValue = getCardValue(state, target)
			destroyCard(state, target)
			if (effect.andThen) pushEffects(state, effect.andThen, { ...ctx, lastValue })
			return
		}
		case 'destroyUnder': {
			if (!sourceLocation || sourceLocation.index === 0) return
			const under = listFieldCards(state).find(
				(location) =>
					location.side === sourceLocation.side &&
					location.lane === sourceLocation.lane &&
					location.index === sourceLocation.index - 1,
			)
			if (!under) return
			const lastValue = getCardValue(state, under)
			destroyCard(state, under)
			pushEffects(state, effect.andThen, { ...ctx, lastValue })
			return
		}
		case 'destroySelf': {
			if (sourceLocation) destroyCard(state, sourceLocation)
			return
		}
		case 'flip': {
			const targets = findTargets(state, effect.target, ctx).filter(
				(target) => !effect.to || target.card.faceUp !== (effect.to === 'up'),
			)
			const target = pickTarget(state, item, targets, effect.optional ?? false)
			if (target) flipCards(state, [target], effect.to)
			return
		}
		case 'flipSelf': {
			if (!sourceLocation || sourceLocation.card.faceUp === (effect.to === 'up')) return
			const chosen = askQuestion(state, item, {
				player: ctx.controller,
				prompt: 'confirm',
				options: toCardOptions([sourceLocation.uid]),
				min: effect.optional ? 0 : 1,
				max: 1,
			})
			if (chosen?.length) flipCards(state, [sourceLocation], effect.to)
			return
		}
		case 'flipAll': {
			const targets = findTargets(state, effect.target, ctx)
			if (targets.length > 0) flipCards(state, targets, effect.to)
			return
		}
		case 'tuckFromDeck': {
			if (!sourceLocation) return
			const uid = takeTopOfDeck(state, ctx.controller)
			if (!uid) return
			placeOnStack(state, uid, sourceLocation.side, sourceLocation.lane, false, sourceLocation.index)
			state.events.push({ kind: 'tuck', player: ctx.controller, data: { lane: sourceLocation.lane } })
			return
		}
		case 'stealTopDeck': {
			const uid = takeTopOfDeck(state, opponent)
			if (!uid) return
			giveCard(state, uid, ctx.controller)
			state.events.push({
				kind: 'steal',
				player: ctx.controller,
				data: { from: 'deck' },
				secret: { for: ctx.controller, data: { card: describeCards(state, [uid])[0] } },
			})
			return
		}
		case 'stealFromHandThenGive': {
			if (item.stage === 0) {
				const opponentHand = state.players[opponent].hand
				if (opponentHand.length > 0) {
					const [uid] = opponentHand.splice(randomInt(state, 0, opponentHand.length - 1), 1)
					if (uid) {
						giveCard(state, uid, ctx.controller)
						state.events.push({ kind: 'steal', player: ctx.controller, data: { from: 'hand', uid } })
					}
				}
				item.stage = 1
			}
			const chosen = askQuestion(state, item, {
				player: ctx.controller,
				prompt: 'chooseToGive',
				options: toCardOptions(state.players[ctx.controller].hand),
				min: 1,
				max: 1,
				revealsOptions: true,
			})
			const [uid] = toUids(chosen ?? [])
			if (!uid) return
			const controllerState = state.players[ctx.controller]
			controllerState.hand.splice(controllerState.hand.indexOf(uid), 1)
			giveCard(state, uid, opponent)
			state.events.push({ kind: 'give', player: ctx.controller, data: { uid } })
			return
		}
		case 'stealFromField': {
			const target = pickTarget(state, item, findTargets(state, effect.target, ctx), false)
			if (!target) return
			takeFromField(state, target)
			giveCard(state, target.uid, ctx.controller)
			state.events.push({
				kind: 'steal',
				player: ctx.controller,
				data: { from: 'field', lane: target.lane },
				secret: { for: ctx.controller, data: { card: describeCards(state, [target.uid])[0] } },
			})
			return
		}
		case 'playFromDeckTop': {
			const controllerState = state.players[ctx.controller]
			if (item.stage === 0) {
				item.memo = peekDeck(state, ctx.controller, effect.look)
				state.events.push({
					kind: 'look',
					player: ctx.controller,
					secret: { for: ctx.controller, data: { cards: describeCards(state, item.memo) } },
				})
				item.stage = 1
			}
			if (item.stage === 1) {
				const species = ctx.source ? getDef(state, ctx.source).species : null
				const candidates = (item.memo ?? []).filter(
					(uid) => effect.species !== 'same' || getDef(state, uid).species === species,
				)
				const chosen = askQuestion(state, item, {
					player: ctx.controller,
					prompt: 'chooseFromDeck',
					options: listPlays(state, ctx.controller, candidates, { faceUp: true, faceDown: false }),
					min: 0,
					max: 1,
					revealsOptions: true,
				})
				if (!chosen) return
				const [play] = chosen
				if (play?.kind === 'play') {
					playCard(state, ctx.controller, play, 'deck')
					item.memo = (item.memo ?? []).filter((uid) => uid !== play.uid)
				}
				controllerState.deck = controllerState.deck.filter((uid) => !item.memo?.includes(uid))
				item.stage = 2
			}
			const order = askQuestion(state, item, {
				player: ctx.controller,
				prompt: 'chooseDeckTop',
				options: toCardOptions(item.memo ?? []),
				min: item.memo?.length ?? 0,
				max: item.memo?.length ?? 0,
				ordered: true,
				revealsOptions: true,
			})
			if (!order) return
			controllerState.deck.push(...toUids(order).toReversed())
			return
		}
		case 'shift': {
			const listDestinationsFor = (from: FieldLocation) =>
				LANES.filter(
					(lane) =>
						lane !== from.lane && allowsShift(lane) && !(effect.notIntoThisLane && lane === sourceLocation?.lane),
				)
			const isSelf = effect.target === 'self'
			if (item.stage === 0) {
				const candidates =
					effect.target === 'self' ? (sourceLocation ? [sourceLocation] : []) : findTargets(state, effect.target, ctx)
				const targets = candidates.filter(
					(target) => allowsShift(target.lane) && listDestinationsFor(target).length > 0,
				)
				const target = isSelf ? targets[0] : pickTarget(state, item, targets, effect.optional ?? false)
				if (!target) return
				item.memo = [target.uid]
				item.stage = 1
			}
			const target = findOnField(state, item.memo?.[0] ?? '')
			if (!target) return
			const chosen = askQuestion(state, item, {
				player: ctx.controller,
				prompt: 'chooseLane',
				options: listDestinationsFor(target).map((lane) => ({ kind: 'lane', lane })),
				min: isSelf && effect.optional ? 0 : 1,
				max: 1,
			})
			const [destination] = chosen ?? []
			if (destination?.kind !== 'lane') return
			moveOnField(state, target, destination.lane)
			state.events.push({
				kind: 'shift',
				player: target.side,
				data: { from: target.lane, to: destination.lane, index: target.index },
			})
			queueShiftListeners()
			return
		}
		case 'collapse': {
			if (!sourceLocation || !allowsShift(sourceLocation.lane)) return
			const chosen = askQuestion(state, item, {
				player: ctx.controller,
				prompt: 'chooseLane',
				options: LANES.filter(
					(lane) =>
						lane !== sourceLocation.lane && allowsShift(lane) && getStack(state, lane, sourceLocation.side).length > 0,
				).map((lane) => ({ kind: 'lane', lane })),
				min: 1,
				max: 1,
			})
			const [from] = chosen ?? []
			if (from?.kind !== 'lane') return
			collapseStack(state, sourceLocation.side, from.lane, sourceLocation.lane)
			state.events.push({
				kind: 'collapse',
				player: sourceLocation.side,
				data: { from: from.lane, to: sourceLocation.lane },
			})
			return
		}
		case 'swapWithOpposing': {
			if (!sourceLocation) return
			const target = pickTarget(state, item, findTargets(state, { side: 'opposing', lane: 'this' }, ctx), false)
			if (!target) return
			swapAcross(state, sourceLocation, target)
			state.events.push({
				kind: 'swap',
				player: ctx.controller,
				data: target.card.faceUp
					? { lane: target.lane, card: describeCards(state, [target.uid])[0] }
					: { lane: target.lane },
				secret: { for: ctx.controller, data: { card: describeCards(state, [target.uid])[0] } },
			})
			return
		}
		case 'realign': {
			const chosen = askQuestion(state, item, {
				player: ctx.controller,
				prompt: 'chooseLane',
				options: LANES.map((lane) => ({ kind: 'lane', lane })),
				min: 2,
				max: 2,
			})
			const lanes = (chosen ?? []).flatMap((option) => (option.kind === 'lane' ? [option.lane] : []))
			const [first, second] = lanes
			if (first === undefined || second === undefined) return
			const banners = state.players[effect.whose === 'opposing' ? opponent : ctx.controller].banners
			;[banners[first], banners[second]] = [banners[second], banners[first]]
			state.events.push({
				kind: 'realign',
				player: ctx.controller,
				data: { lanes, opposing: effect.whose === 'opposing' },
			})
			return
		}
		case 'recall': {
			const target = pickTarget(state, item, findTargets(state, effect.target, ctx), false)
			if (!target) return
			const listeners = collectListeners(state, 'youRecall', (owner) => owner.side === ctx.controller)
			takeFromField(state, target, listeners)
			const owner = state.cards[target.uid]?.owner ?? target.side
			state.players[owner].hand.push(target.uid)
			if (effect.resolveSurge) pushEffects(state, getDef(state, target.uid).surge ?? [], ctx)
			state.events.push({
				kind: 'recall',
				player: target.side,
				data: target.card.faceUp
					? { lane: target.lane, card: describeCards(state, [target.uid])[0] }
					: { lane: target.lane, index: target.index },
				secret: { for: owner, data: { card: describeCards(state, [target.uid])[0] } },
			})
			return
		}
		case 'copySurge': {
			const targets = findTargets(state, effect.target, ctx).filter((target) => getDef(state, target.uid).surge)
			const target = pickTarget(state, item, targets, false)
			if (!target) return
			pushEffects(
				state,
				getDef(state, target.uid).surge ?? [],
				effect.asOwn ? ctx : { ...getContextForLocation(target), controller: ctx.controller },
			)
			state.events.push({ kind: 'copySurge', player: ctx.controller, data: { uid: target.uid } })
			return
		}
		case 'lookAt': {
			const target = pickTarget(state, item, findTargets(state, effect.target, ctx), false)
			if (!target) return
			state.events.push({
				kind: 'look',
				player: ctx.controller,
				data: { lane: target.lane, index: target.index },
				secret: { for: ctx.controller, data: { cards: describeCards(state, [target.uid]) } },
			})
			return
		}
		case 'lookHandShuffleOne': {
			const opponentState = state.players[opponent]
			if (item.stage === 0) {
				state.events.push({
					kind: 'look',
					player: ctx.controller,
					secret: { for: ctx.controller, data: { cards: describeCards(state, opponentState.hand) } },
				})
				item.stage = 1
			}
			const chosen = askQuestion(state, item, {
				player: ctx.controller,
				prompt: 'chooseFromHand',
				options: toCardOptions(opponentState.hand),
				min: 1,
				max: 1,
				revealsOptions: true,
			})
			const [uid] = toUids(chosen ?? [])
			if (!uid) return
			opponentState.hand.splice(opponentState.hand.indexOf(uid), 1)
			opponentState.deck.push(uid)
			shuffleInPlace(state, opponentState.deck)
			state.events.push({ kind: 'shuffleIntoDeck', player: opponent, data: { uid } })
			return
		}
		case 'lookOpponentHand': {
			state.events.push({
				kind: 'look',
				player: ctx.controller,
				secret: { for: ctx.controller, data: { cards: describeCards(state, state.players[opponent].hand) } },
			})
			return
		}
		case 'recoverSelf': {
			const uid = ctx.source
			const owner = uid ? state.cards[uid]?.owner : undefined
			if (!uid || owner === undefined) return
			const ownerState = state.players[owner]
			if (!ownerState.scrap.includes(uid)) return
			ownerState.scrap.splice(ownerState.scrap.indexOf(uid), 1)
			ownerState.hand.push(uid)
			state.events.push({ kind: 'scrapToHand', player: owner, data: { uid } })
			return
		}
		case 'millTopOptional': {
			const controllerState = state.players[ctx.controller]
			if (item.stage === 0) {
				const [top] = peekDeck(state, ctx.controller, 1)
				if (!top) return
				item.memo = [top]
				state.events.push({
					kind: 'look',
					player: ctx.controller,
					secret: { for: ctx.controller, data: { cards: describeCards(state, [top]) } },
				})
				item.stage = 1
			}
			const chosen = askQuestion(state, item, {
				player: ctx.controller,
				prompt: 'confirm',
				options: toCardOptions(item.memo ?? []),
				min: 0,
				max: 1,
				revealsOptions: true,
			})
			const [uid] = toUids(chosen ?? [])
			if (!uid) return
			controllerState.deck.splice(controllerState.deck.indexOf(uid), 1)
			controllerState.scrap.push(uid)
			state.events.push({ kind: 'mill', player: ctx.controller, data: { uid } })
			return
		}
	}
}
