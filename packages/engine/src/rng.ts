import { uniformInt } from 'pure-rand/distribution/uniformInt'
import { xoroshiro128plus, xoroshiro128plusFromState } from 'pure-rand/generator/xoroshiro128plus'
import type { GameState } from './types.ts'

export const seedRng = (seed: number) => [...xoroshiro128plus(seed).getState()]

export const randomInt = (state: GameState, from: number, to: number) => {
	const generator = xoroshiro128plusFromState(state.rng)
	const value = uniformInt(generator, from, to)
	state.rng = [...generator.getState()]
	return value
}

export const shuffleInPlace = <T>(state: GameState, items: T[]) => {
	for (let i = items.length - 1; i > 0; i--) {
		const j = randomInt(state, 0, i)
		;[items[i], items[j]] = [items[j], items[i]]
	}
}
