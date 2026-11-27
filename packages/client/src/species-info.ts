import type { SpeciesId } from '@attrition/engine'

type SpeciesInfo = { tagline: string; summary: string; subfactions: Record<string, string> }

export const SPECIES_INFO: Record<SpeciesId, SpeciesInfo> = {
	indentured: {
		tagline: 'Every life has a price. Most are cheap.',
		summary: 'Debt-colony humans. Cheap bodies, card draw and hand size.',
		subfactions: {
			syndics: 'High tech, low life: cheap cards, cycling and extra plays.',
			saints: 'Low tech, high life: few cards, each a big swing, little combo.',
		},
	},
	murmur: {
		tagline: 'A thought you cannot unthink.',
		summary: 'A thought-virus. Face-down cards are dormant hosts; flipping wakes them.',
		subfactions: {
			sleepers: 'Flood the board face-down, then flip your own cards in chains.',
			contagion: "Flip your opponent's cards face-down and feed on face-down cards.",
		},
	},
	tidebound: {
		tagline: 'The deep remembers everything it swallows.',
		summary: 'Symbionts inside void-leviathans. Tall stacks; buried cards keep working.',
		subfactions: {
			herd: 'Huge bodies that grow with the stack beneath them.',
			remora: 'Small cards whose Presence keeps singing while buried.',
		},
	},
	sepsis: {
		tagline: 'All flesh is a garden.',
		summary: 'A plague cult. Destroy your own cards for value; nothing stays dead.',
		subfactions: {
			pyre: 'Burn your own cards for swings against your opponent.',
			synod: 'Pull cards back from the scrap and punish discards.',
		},
	},
	gorrak: {
		tagline: 'Pay us, or be paid in kind.',
		summary: 'Hulking mercenary clans. Solid values and taking what is yours.',
		subfactions: {
			breakers: 'Weight of iron: big values, few effects.',
			reavers: "Steal from your opponent's hand, deck and field.",
		},
	},
	chronoliths: {
		tagline: 'We have already lost. We are here to change that.',
		summary: 'Crystal minds outside time. Information, deck order, moving cards and Banners.',
		subfactions: {
			echo: 'Recall cards and replay them to fire their Surges again.',
			prophecy: 'Look at deck tops and hidden cards; reorder fate.',
		},
	},
}
