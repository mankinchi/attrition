import { uniformInt } from 'pure-rand/distribution/uniformInt'
import type { RandomGenerator } from 'pure-rand/types/RandomGenerator'

export const shuffle = <T>(items: T[], generator: RandomGenerator) => {
	const copy = [...items]
	for (let i = copy.length - 1; i > 0; i--) {
		const j = uniformInt(generator, 0, i)
		;[copy[i], copy[j]] = [copy[j] as T, copy[i] as T]
	}
	return copy
}
