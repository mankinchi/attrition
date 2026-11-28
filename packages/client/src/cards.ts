import {
	BATTLEFIELDS,
	CARDS,
	describeBattlefield,
	describeCard,
	KEYWORDS,
	SPECIES,
	type SpeciesId,
} from '@attrition/engine'

export const SPECIES_COLOR: Record<SpeciesId, string> = {
	indentured: 'var(--color-indentured)',
	murmur: 'var(--color-murmur)',
	tidebound: 'var(--color-tidebound)',
	sepsis: 'var(--color-sepsis)',
	gorrak: 'var(--color-gorrak)',
	chronoliths: 'var(--color-chronoliths)',
	unbound: 'var(--color-unbound)',
	drowned: 'var(--color-drowned)',
	wearers: 'var(--color-wearers)',
	rustborn: 'var(--color-rustborn)',
	watch: 'var(--color-watch)',
	remnant: 'var(--color-remnant)',
}

const CARD_TEXT = new Map(CARDS.map((card) => [card.id, { card, text: describeCard(card) }]))

export const getCardInfo = (defId: string) => {
	const info = CARD_TEXT.get(defId)
	if (!info) throw new Error(`Unknown card ${defId}`)
	return info
}

const KEYWORD_PATTERN = new RegExp(
	`\\b(${KEYWORDS.map((keyword) => keyword.name)
		.toSorted((a, b) => b.length - a.length)
		.join('|')})\\b`,
)

export const splitKeywords = (text: string) => text.split(KEYWORD_PATTERN)

export const getKeywordsForCard = (defId: string) => {
	const { text } = getCardInfo(defId)
	const cardText = [text.presence, text.surge, text.stance, text.restriction].filter(Boolean).join(' ')
	const found = new Set(splitKeywords(cardText).filter((_part, index) => index % 2 === 1))
	return KEYWORDS.filter((keyword) => found.has(keyword.name))
}

export const getSpeciesName = (id: string) => SPECIES.find((species) => species.id === id)?.name ?? id

export const getSubfactionName = (id: string) => id.charAt(0).toUpperCase() + id.slice(1)

export const getBattlefieldInfo = (id: string) => {
	const battlefield = BATTLEFIELDS.find((entry) => entry.id === id)
	return { name: battlefield?.name ?? id, rule: battlefield ? describeBattlefield(battlefield.rule) : '' }
}
