import { describe, expect, it } from 'vitest'
import { describeOption } from './prompts.ts'

const LANE_NAMES = ['Left', 'Centre', 'Right']

describe('describeOption', () => {
	it('returns the card name, facing and lane for a play', () => {
		expect.hasAssertions()

		expect(describeOption({ kind: 'play', uid: 'c1', lane: 2, faceUp: false, defId: 'IND-C1' }, LANE_NAMES)).toBe(
			'Contract Labourer, face-down in Right',
		)
	})

	it('returns each lane with its species for a Banner order', () => {
		expect.hasAssertions()

		expect(describeOption({ kind: 'banners', order: ['murmur', 'gorrak', 'sepsis'] }, LANE_NAMES)).toBe(
			'Left: Murmur · Centre: Gorrak Warbands · Right: Sepsis Communion',
		)
	})

	it('returns the lane of a hidden card', () => {
		expect.hasAssertions()

		expect(describeOption({ kind: 'hiddenCard', lane: 1, side: 1, index: 0 }, LANE_NAMES)).toBe(
			'Face-down card in Centre',
		)
	})
})
