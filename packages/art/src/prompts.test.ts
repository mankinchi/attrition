import { BATTLEFIELDS, CARDS } from '@attrition/engine'
import { describe, expect, it } from 'vitest'
import { ART_PROMPTS } from './prompts.ts'

describe('ART_PROMPTS', () => {
	it('holds a prompt for every card and battlefield', () => {
		expect.hasAssertions()

		expect(
			[...CARDS, ...BATTLEFIELDS].map((entry) => entry.id).filter((id) => !ART_PROMPTS.some((art) => art.id === id)),
		).toStrictEqual([])
	})
})
