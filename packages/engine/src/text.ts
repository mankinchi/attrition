import { LANE_THRESHOLD } from './data/rules.ts'
import type {
	Ability,
	BattlefieldRule,
	CardDef,
	CardFilter,
	Condition,
	Effect,
	GameEventTrigger,
	ValueAmount,
} from './types.ts'

const pluralise = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

const describeFilter = (filter: CardFilter, plural = false) => {
	const words: string[] = []
	const ownPlural = plural && filter.side === 'own'
	if (ownPlural) words.push('your')
	if (filter.other) words.push(plural ? 'other' : 'another')
	if (filter.side === 'opposing') words.push('enemy')
	if (filter.reach === 'uncovered') words.push('uncovered')
	if (filter.reach === 'covered') words.push('covered')
	if (filter.facing === 'up') words.push('face-up')
	if (filter.facing === 'down') words.push('face-down')
	words.push(plural ? 'cards' : 'card')
	if (filter.species === 'same') words.push('of the same species')
	if (filter.species === 'other') words.push('of another species')
	if (filter.side === 'own' && !ownPlural) words.push('of yours')
	if (filter.lane === 'this') words.push('on this battlefield')
	if (filter.printedMax !== undefined) words.push(`with printed value ${filter.printedMax} or less`)
	if (filter.maxValue === 'lastValue') words.push("with value up to the destroyed card's")
	else if (filter.maxValue !== undefined) words.push(`with value ${filter.maxValue} or less`)
	const phrase = words.join(' ')
	if (plural) return phrase
	if (filter.reach === 'any') return `any ${phrase.replace(/^another /, 'other ')}`
	if (filter.other) return phrase
	return /^[aeiou]/.test(phrase) ? `an ${phrase}` : `a ${phrase}`
}

const describeCondition = (condition: Condition, joiner: 'while' | 'if') => {
	if (condition.kind === 'selfCovered') return `${joiner} covered`
	if (condition.kind === 'handAtMost') return `${joiner} you hold ${condition.count} or fewer cards`
	if (condition.kind === 'fewerMarks') return `${joiner} you have fewer marks than your opponent`
	if (condition.kind === 'speciesFaceUpAtLeast') {
		return `${joiner} you have ${condition.count} or more face-up cards of this species`
	}
	if (condition.kind === 'notAheadInLane') return `${joiner} your total here isn’t higher than your opponent’s`
	return 'if your total here is higher than your opponent’s'
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const lowerFirst = (text: string) =>
	KEYWORDS.some((keyword) => new RegExp(`^${keyword.name}\\b`).test(text))
		? text
		: text.charAt(0).toLowerCase() + text.slice(1)

const describeEffect = (effect: Effect): string => {
	switch (effect.kind) {
		case 'draw':
			return effect.condition
				? `${capitalise(describeCondition(effect.condition, 'if'))}, draw ${effect.count}.`
				: `Draw ${effect.count}.`
		case 'discard':
			return effect.discarder === 'self'
				? `Discard ${pluralise(effect.count, 'card')}.`
				: `Your opponent discards ${pluralise(effect.count, 'card')}.`
		case 'discardThenDraw':
			return `Discard up to ${pluralise(effect.max, 'card')}, then draw that many plus ${effect.bonus}.`
		case 'playFromHand':
			if (effect.optional && effect.facing === 'down' && !effect.species) return 'Smuggle.'
			return `${effect.optional ? 'You may play' : 'Play'} a card${effect.species === 'same' ? ' of this species' : effect.species === 'other' ? ' of another species' : ''} from your hand face-${effect.facing}.`
		case 'playFromScrap':
			return `Play a card with printed value ${effect.printedMax} or less from your scrap face-${effect.facing}.`
		case 'scrapToHand':
			return 'Put a card from your scrap into your hand.'
		case 'destroy': {
			const action = `${effect.optional ? 'You may destroy' : 'Destroy'} ${describeFilter(effect.target)}.`
			const then = effect.andThen ? ` If you do, ${lowerFirst(describeEffects(effect.andThen))}` : ''
			const otherwise = effect.otherwise ? ` If you can’t, ${lowerFirst(describeEffects(effect.otherwise))}` : ''
			return `${action}${then}${otherwise}`
		}
		case 'destroyUnder':
			return `Destroy the card directly under this card. If you do, ${lowerFirst(describeEffects(effect.andThen))}`
		case 'destroySelf':
			return 'Destroy this card.'
		case 'flip':
			if (effect.to === 'down' && effect.target.side === 'opposing') {
				return `${effect.optional ? 'You may Silence' : 'Silence'} ${describeFilter(effect.target)}.`
			}
			return `${effect.optional ? 'You may flip' : 'Flip'} ${describeFilter(effect.target)}${effect.to ? ` face-${effect.to}` : ''}.`
		case 'flipSelf':
			return `${effect.optional ? 'You may flip' : 'Flip'} this card face-${effect.to}.`
		case 'flipAll':
			if (effect.to === 'down' && effect.target.side === 'opposing') {
				return `Silence all ${describeFilter(effect.target, true)}.`
			}
			return `Flip all ${describeFilter(effect.target, true)} face-${effect.to}.`
		case 'tuckFromDeck':
			return 'Put the top card of your deck face-down directly under this card.'
		case 'stealTopDeck':
			return 'Steal the top card of your opponent’s deck into your hand.'
		case 'stealFromHandThenGive':
			return 'Steal a random card from your opponent’s hand. Then give them a card from your hand.'
		case 'stealFromField':
			return `Steal ${describeFilter(effect.target)} into your hand.`
		case 'playFromDeckTop':
			return `Look at the top ${effect.look} cards of your deck. You may play ${effect.species === 'same' ? 'a card of this species' : 'one of them'} face-up. Put the rest back in any order.`
		case 'shift':
			return `${effect.optional ? 'You may Shift' : 'Shift'} ${effect.target === 'self' ? 'this card' : describeFilter(effect.target)}${effect.notIntoThisLane ? ', but not onto this battlefield' : ''}.`
		case 'collapse':
			return 'Collapse another of your battlefields into this one.'
		case 'swapWithOpposing':
			return 'Swap this card with the enemy’s uncovered card on this battlefield. Each of you takes the other’s card, and this card goes face-down.'
		case 'realign':
			return effect.whose === 'opposing' ? 'Realign two of your opponent’s Banners.' : 'Realign two of your Banners.'
		case 'recall':
			return `Recall ${describeFilter(effect.target)}.${effect.resolveSurge ? ' Then resolve its Surge.' : ''}`
		case 'copySurge':
			return `Resolve the Surge of ${describeFilter(effect.target)}${effect.asOwn ? ' as if it were this card’s' : ''}.`
		case 'lookAt':
			return `Look at ${describeFilter(effect.target)}.`
		case 'lookHandShuffleOne':
			return 'Look at your opponent’s hand. Choose a card from it; they shuffle it into their deck.'
		case 'lookOpponentHand':
			return 'Look at your opponent’s hand.'
		case 'millTopOptional':
			return 'Sift.'
		case 'recoverSelf':
			return 'Put this card into your hand.'
	}
}

const describeEffects = (effects: Effect[]) => effects.map(describeEffect).join(' ')

const EVENT_LEAD_IN: Record<GameEventTrigger, string> = {
	ownFaceDownFlippedUp: 'Whenever one of your face-down cards is flipped face-up,',
	ownCardDestroyed: 'Whenever one of your cards is destroyed,',
	opponentDiscards: 'Whenever your opponent discards,',
	youWinLane: 'Spoils:',
	youRecall: 'Whenever you Recall one of your cards,',
	youShift: 'Whenever you Shift a card,',
	selfCleared: 'Cleared:',
	anyLaneCleared: 'Whenever a battlefield is cleared,',
	opponentWinsLane: 'Whenever your opponent wins a battlefield,',
	selfCovered: 'Buried:',
	selfDestroyed: 'Last rites:',
}

const describeScaling = (amount: ValueAmount) => {
	if (typeof amount === 'number') return ''
	switch (amount.per) {
		case 'cardsUnderSelf':
			return ' for each card under it'
		case 'ownScrap':
			return ` for every ${amount.every} cards in your scrap`
		case 'ownHand':
			return ` for every ${amount.every} cards in your hand`
		case 'ownMarks':
			return ' for each battlefield you have marked'
		case 'otherOwnSpeciesFaceUp':
			return amount.every === 1
				? ' for each of your other face-up cards of this species'
				: ` for every ${amount.every} of your other face-up cards of this species`
		case 'faceUpNonSpeciesInStack':
			return ' for each face-up card of another species in your stack here'
		case 'emptyOwnLanes':
			return ' for each of your other battlefields where you have no cards'
		case 'opposingUncoveredPrinted':
			return ' equal to the printed value of the enemy’s uncovered face-up card on this battlefield'
	}
}

export const describeAbility = (ability: Ability): string => {
	switch (ability.kind) {
		case 'modifyValue': {
			if (
				ability.applies === 'self' &&
				!ability.condition &&
				typeof ability.amount !== 'number' &&
				ability.amount.per === 'otherOwnSpeciesFaceUp' &&
				ability.amount.every === 1 &&
				ability.amount.amount > 0
			) {
				return `Kin +${ability.amount.amount}.`
			}
			const { amount } = ability
			const bonus = typeof amount === 'number' ? amount : 'amount' in amount ? amount.amount : null
			const sign = bonus === null ? 'a bonus' : bonus >= 0 ? `+${bonus}` : `${bonus}`
			const per = describeScaling(ability.amount)
			const condition = ability.condition ? ` ${describeCondition(ability.condition, 'while')}` : ''
			if (ability.applies === 'self') return `This card gets ${sign}${per}${condition}.`
			if (ability.condition?.kind === 'selfCovered') {
				return `While this card is covered, ${describeFilter(ability.applies, true)} get ${sign}${per}.`
			}
			return `${capitalise(describeFilter(ability.applies, true))} get ${sign}${condition}.`
		}
		case 'faceDownBonus':
			return `Your face-down cards${ability.lane === 'this' ? ' on this battlefield' : ''} get +${ability.amount}.`
		case 'laneTotal': {
			const [noun, place] = {
				ownStackCards: ['card', 'in your stack here'],
				faceDownInLane: ['face-down card', 'on this battlefield, on either side'],
				ownSpeciesFaceUp: ['face-up card', 'of this species you have'],
			}[ability.count]
			const counted = ability.every === 1 ? `each ${noun}` : `every ${ability.every} ${noun}s`
			return `Your total on this battlefield gets +${ability.amount} for ${counted} ${place}.`
		}
		case 'protect':
			return ability.applies === 'self'
				? 'Warded.'
				: 'Your opponent’s effects can’t affect your covered cards on this battlefield.'
		case 'forbidOpposingFaceDown':
			return 'Your opponent can’t play cards face-down on this battlefield.'
		case 'doubleTimed':
			return 'Your Dawn and Dusk effects on this battlefield happen twice.'
		case 'allowFaceUpOthers':
			return 'Your cards of other species can be played face-up on this battlefield.'
		case 'resupplyBonus':
			return `When you Resupply, draw ${ability.amount} more.`
		case 'seeTopOfDeck':
			return 'You may look at the top card of your deck at any time.'
		case 'timed': {
			const timing = ability.timing === 'startOfTurn' ? 'Dawn' : 'Dusk'
			const condition = ability.condition ? `${describeCondition(ability.condition, 'if')}, ` : ''
			return `${timing}: ${condition}${lowerFirst(describeEffects(ability.effects))}`
		}
		case 'onEvent':
			return `${EVENT_LEAD_IN[ability.event]} ${lowerFirst(describeEffects(ability.effects))}`
	}
}

export const describeCard = (card: CardDef) => ({
	presence: card.presence?.map(describeAbility).join(' ') ?? null,
	surge: card.surge ? describeEffects(card.surge) : null,
	stance: card.stance?.map(describeAbility).join(' ') ?? null,
	restriction: card.restriction
		? `Play face-up only onto a stack of ${card.restriction.minOwnStack} or more of your cards.`
		: null,
})

export const describeBattlefield = (rule: BattlefieldRule) => {
	switch (rule.kind) {
		case 'noShift':
			return 'Cards can’t be Shifted or Collapsed onto or off this battlefield.'
		case 'thresholdBonus':
			return `You need ${LANE_THRESHOLD + rule.amount} or more to win this battlefield.`
		case 'surgeTwice':
			return 'Surges on this battlefield resolve twice.'
		case 'noStance':
			return 'Stance effects don’t work on this battlefield.'
		case 'noPresence':
			return 'Presence effects don’t work on this battlefield.'
		case 'uncoveredBonus':
			return `Each player’s uncovered card here gets +${rule.amount}.`
		case 'winnerDraws':
			return `Whoever wins this battlefield draws ${rule.count}.`
		case 'faceDownBonus':
			return `Face-down cards here get +${rule.amount}.`
		case 'leaderSeesHand':
			return 'Start of each turn: if the active player leads here, they look at their opponent’s hand.'
		case 'noFaceDown':
			return 'Cards can’t be played face-down on this battlefield.'
	}
}

export const KEYWORDS = [
	{ name: 'Dawn', reminder: 'Happens at the start of your turn while this slot is active.' },
	{ name: 'Dusk', reminder: 'Happens at the end of your turn while this slot is active.' },
	{ name: 'Warded', reminder: 'Your opponent’s effects can’t affect this card.' },
	{ name: 'Buried', reminder: 'Happens when this card becomes covered.' },
	{ name: 'Last rites', reminder: 'Happens when this card is destroyed.' },
	{ name: 'Spoils', reminder: 'Happens whenever you win a battlefield.' },
	{ name: 'Cleared', reminder: 'Happens when this card’s lane is cleared, after it goes to the scrap.' },
	{ name: 'Sift', reminder: 'Look at the top card of your deck. You may put it into your scrap.' },
	{ name: 'Smuggle', reminder: 'You may play a card from your hand face-down.' },
	{ name: 'Silence', reminder: 'Flip a face-up card face-down. It loses its effects.' },
	{ name: 'Kin', reminder: 'This card gets the bonus for each of your other face-up cards of its species.' },
	{ name: 'Shift', reminder: 'Move a card to the top of another stack on the same side.' },
	{ name: 'Recall', reminder: 'Return a card from the field to its owner’s hand.' },
	{ name: 'Realign', reminder: 'Swap the Banners of two lanes. Cards stay where they are.' },
	{ name: 'Collapse', reminder: 'Move all your cards from another battlefield, in order, under your stack here.' },
	{ name: 'Steal', reminder: 'Take a card from your opponent. It becomes yours for good.' },
	{ name: 'Resupply', reminder: 'Draw until you have 5 cards.' },
]
