import type { Snapshot } from '@attrition/server/protocol'
import { getCardInfo, getSpeciesName, getSubfactionName } from './cards.ts'

export type View = NonNullable<Snapshot['view']>
export type Pending = NonNullable<View['pending']>
export type OptionView = Pending['options'][number]

export const getLaneNames = (view: View) =>
	view.lanes.map((_lane, index) => ['Left', 'Centre', 'Right'][index] ?? `Lane ${index + 1}`)

export const describeOption = (option: OptionView, laneNames: string[]): string => {
	switch (option.kind) {
		case 'species':
			return getSpeciesName(option.species)
		case 'subfactions':
			return option.picks.map(getSubfactionName).join(' · ')
		case 'banners':
			return option.order
				.map((species, lane) => `${laneNames[lane]}: ${getSpeciesName(species).replace('The ', '')}`)
				.join(' · ')
		case 'lane':
			return laneNames[option.lane] ?? `Lane ${option.lane + 1}`
		case 'resupply':
			return 'Resupply'
		case 'hiddenCard':
			return `Face-down card${option.lane === undefined ? '' : ` in ${laneNames[option.lane]}`}`
		case 'card':
		case 'play': {
			const name = 'defId' in option && option.defId ? getCardInfo(option.defId).card.name : 'Hidden card'
			return option.kind === 'play'
				? `${name}, face-${option.faceUp ? 'up' : 'down'} in ${laneNames[option.lane]}`
				: name
		}
	}
}
