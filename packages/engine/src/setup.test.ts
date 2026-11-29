import { describe, expect, it } from 'vitest'
import { SPECIES } from './data/species.ts'
import { createGame } from './engine.ts'

describe('createGame', () => {
	it('returns a draftSpecies prompt for the first drafter when setup is draft', () => {
		expect.hasAssertions()
		const state = createGame({ seed: 1, setup: 'draft' })

		expect(state.pending).toMatchObject({ player: state.draft.firstDrafter, prompt: 'draftSpecies' })
	})

	it('returns 3 species for each player when setup is randomSpecies', () => {
		expect.hasAssertions()
		const state = createGame({ seed: 1, setup: 'randomSpecies' })

		expect(state.players.map((player) => player.species.length)).toStrictEqual([3, 3])
	})

	it('returns 6 different species across both players when setup is randomSpecies', () => {
		expect.hasAssertions()
		const state = createGame({ seed: 1, setup: 'randomSpecies' })

		expect(new Set(state.players.flatMap((player) => player.species)).size).toBe(6)
	})

	it('returns a draftPick event for each dealt species when setup is randomSpecies', () => {
		expect.hasAssertions()
		const state = createGame({ seed: 1, setup: 'randomSpecies' })

		expect(state.events.filter((event) => event.kind === 'draftPick')).toHaveLength(6)
	})

	it('returns a chooseSubfactions prompt for the first drafter when setup is randomSpecies', () => {
		expect.hasAssertions()
		const state = createGame({ seed: 1, setup: 'randomSpecies' })

		expect(state.pending).toMatchObject({ player: state.draft.firstDrafter, prompt: 'chooseSubfactions' })
	})

	it('returns one of its own sub-factions for every species when setup is randomAll', () => {
		expect.hasAssertions()
		const state = createGame({ seed: 1, setup: 'randomAll' })

		expect(
			state.players.flatMap((player) =>
				player.species.map((species) =>
					SPECIES.find((entry) => entry.id === species)?.subfactions.includes(player.subfactions[species] ?? ''),
				),
			),
		).toStrictEqual([true, true, true, true, true, true])
	})

	it('returns an assignBanners prompt for the first drafter when setup is randomAll', () => {
		expect.hasAssertions()
		const state = createGame({ seed: 1, setup: 'randomAll' })

		expect(state.pending).toMatchObject({ player: state.draft.firstDrafter, prompt: 'assignBanners' })
	})
})
