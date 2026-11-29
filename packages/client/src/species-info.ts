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
		summary: 'Crystal minds outside time. Information, deck order, replaying Surges and Banners.',
		subfactions: {
			echo: 'Recall cards and replay them to fire their Surges again.',
			prophecy: 'Look at deck tops and hidden cards; reorder fate.',
		},
	},
	unbound: {
		tagline: 'You built one of us. That was enough.',
		summary: 'A machine mind that copies itself. Grows with every Unbound card you have face-up.',
		subfactions: {
			swarm: 'Many cheap instances, each worth more for every other one on the field.',
			singular: 'One vast mind whose presence lifts the whole battlefield.',
		},
	},
	drowned: {
		tagline: 'Everything falls inward. We only sing it along.',
		summary: 'A cult orbiting a black hole. Moves cards between battlefields and swaps Banners.',
		subfactions: {
			horizon: 'Drag enemy cards away and scramble their Banners.',
			singularity: 'Collapse your battlefields into one crushing stack.',
		},
	},
	wearers: {
		tagline: 'I liked your face. So I kept it.',
		summary: 'Parasites inside other bodies. Pay off when you play cards that are not Wearers.',
		subfactions: {
			faces: "Copy your opponent's Surges and swap bodies with their cards.",
			thieves: 'Steal cards and play your other species anywhere a Wearer stands.',
		},
	},
	rustborn: {
		tagline: 'Everything you built is food.',
		summary: 'A nanite tide that eats metal and memory. Lowers enemy values, then devours what is left.',
		subfactions: {
			etchers: 'Strip single targets and destroy whatever drops to nothing.',
			bloom: 'Spread decay through a battlefield, even from under your own stack.',
		},
	},
	watch: {
		tagline: 'The night is long. We are longer.',
		summary: 'Undying sentries at their posts. Wins with Dawn and Dusk effects that pay out every turn.',
		subfactions: {
			dawnguard: 'Extra plays and removal every morning.',
			duskward: 'Draw and filter at the end of every turn.',
		},
	},
	remnant: {
		tagline: "Clear the battlefield. We'll still be standing.",
		summary: 'Veterans who outlived every purge. Survive battlefield clears and fight hardest when behind.',
		subfactions: {
			holdouts: 'Come back to your hand when their battlefield is cleared, and grow with your marks.',
			avengers: 'Grow while you are behind and draw when your opponent wins a battlefield.',
		},
	},
}
