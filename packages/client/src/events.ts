import type { PlayerId } from '@attrition/engine'
import { getCardInfo, getSpeciesName } from './cards.ts'
import type { LogEntry } from './connection.ts'

type LogContext = {
	viewer: PlayerId
	names: string[]
	laneNames: string[]
	known: Map<string, string>
}

type CardRef = { uid?: string; defId?: string }

const nameCard = (ref: CardRef | undefined, context: LogContext) => {
	const defId = ref?.defId ?? (ref?.uid ? context.known.get(ref.uid) : undefined)
	return defId ? getCardInfo(defId).card.name : 'a hidden card'
}

/* oxlint-disable eslint(complexity) -- one line per event kind */
export const formatLogEntry = (entry: LogEntry, context: LogContext): string | null => {
	const data = entry.data ?? {}
	const secret = entry.secret
	const who =
		entry.player === undefined
			? ''
			: entry.player === context.viewer
				? 'You'
				: (context.names[entry.player] ?? 'Opponent')
	const lane = typeof data.lane === 'number' ? (context.laneNames[data.lane] ?? `lane ${data.lane + 1}`) : ''
	const nameCards = (list: unknown) =>
		((list as CardRef[] | undefined) ?? []).map((card) => nameCard(card, context)).join(', ')

	switch (entry.kind) {
		case 'turnStart':
			return `— Turn ${String(data.turn)}: ${who === 'You' ? 'your turn' : `${who}'s turn`} —`
		case 'draftPick':
			return `${who} drafted ${getSpeciesName(String(data.species))}.`
		case 'battlefields':
			return 'The battlefields are revealed.'
		case 'play':
			return data.faceUp
				? `${who} played ${nameCard(data as CardRef, context)} in ${lane}.`
				: `${who} played a card face-down in ${lane}.`
		case 'draw': {
			const drawn = secret?.cards ? ` (${nameCards(secret.cards)})` : ''
			return `${who} drew ${String(data.count)}${drawn}.`
		}
		case 'discard':
			return `${who} discarded ${nameCards(data.cards)}.`
		case 'resupply':
			return `${who} resupplied.`
		case 'surge':
			return `${nameCard({ uid: String(data.uid) }, context)} surges.`
		case 'fizzle':
			if (data.reason === 'limit')
				return `${nameCard({ uid: String(data.uid) }, context)} already surged twice this turn.`
			return `${nameCard({ uid: String(data.uid) }, context)} is covered before its Surge resolves.`
		case 'destroy':
			return `${nameCard(data.card as CardRef, context)} is destroyed.`
		case 'flip':
			return data.faceUp
				? `${nameCard(data.card as CardRef, context)} is flipped face-up in ${lane}.`
				: `A card is flipped face-down in ${lane}.`
		case 'recall':
			return `${nameCard((data.card ?? secret?.card) as CardRef, context)} returns to ${who === 'You' ? 'your' : 'their'} hand.`
		case 'shift':
			return `A card shifts to ${context.laneNames[Number(data.to)] ?? 'another lane'}.`
		case 'realign':
			return data.opposing ? `${who} swapped two of the other side’s Banners.` : `${who} swapped two Banners.`
		case 'collapse':
			return `${who} collapsed ${context.laneNames[Number(data.from)] ?? 'a lane'} into ${context.laneNames[Number(data.to)] ?? 'another lane'}.`
		case 'swap':
			return `${who} swapped bodies with ${nameCard((data.card ?? secret?.card) as CardRef, context)} in ${lane}.`
		case 'steal':
			return `${who} stole ${secret?.card ? nameCard(secret.card as CardRef, context) : 'a card'}${data.from === 'field' ? ` from ${lane}` : ''}.`
		case 'give':
			return `${who} handed over ${nameCard({ uid: String(data.uid) }, context)}.`
		case 'tuck':
			return `${who} tucked a card under a stack in ${lane}.`
		case 'look':
			return secret?.cards ? `${who} looked at ${nameCards(secret.cards)}.` : `${who} looked at hidden cards.`
		case 'mill':
			return `${who} put ${nameCard({ uid: String(data.uid) }, context)} into the scrap.`
		case 'scrapToHand':
			return `${who} took ${nameCard({ uid: String(data.uid) }, context)} back from the scrap.`
		case 'copySurge':
			return `${who} resolved the Surge of ${nameCard({ uid: String(data.uid) }, context)} again.`
		case 'shuffleIntoDeck':
			return `${nameCard({ uid: String(data.uid) }, context)} is shuffled into ${who === 'You' ? 'your' : `${who}'s`} deck.`
		case 'reshuffle':
			return `${who} shuffled the scrap into a new deck.`
		case 'claim':
			return `${who} claimed ${lane}!`
		case 'breach':
			return `${who} breached ${lane} and stole a card${secret?.cards ? ` (${nameCards(secret.cards)})` : ''}!`
		case 'clear':
			return `${lane} is cleared.`
		case 'gameOver':
			return data.reason === 'turnCap' ? 'The turn limit is reached.' : `${who} won the game!`
		default:
			return null
	}
}
/* oxlint-enable eslint(complexity) */
