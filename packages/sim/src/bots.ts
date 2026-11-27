import { getLegalActions } from '@attrition/engine'
import { uniformInt } from 'pure-rand/distribution/uniformInt'
import { type Bot, createGreedyBot } from './greedy.ts'
import { BASE_WEIGHTS, CARD_AWARE_WEIGHTS, type Weights } from './heuristic.ts'
import { createIsmctsBot } from './ismcts.ts'
import { createLookaheadBot } from './lookahead.ts'
import TUNED_WEIGHTS from './tuned-weights.json' with { type: 'json' }

const playRandom: Bot = (state, generator) => {
	const actions = getLegalActions(state)
	const action = actions[uniformInt(generator, 0, actions.length - 1)]
	if (!action) throw new Error('No legal actions')
	return action
}

/* oxlint-disable eslint(no-magic-numbers) -- style weights */
export const BOTS = {
	random: playRandom,
	greedy: createGreedyBot(BASE_WEIGHTS),
	cardAware: createGreedyBot(CARD_AWARE_WEIGHTS),
	tuned: createGreedyBot(TUNED_WEIGHTS),
	rusher: createGreedyBot({ ...CARD_AWARE_WEIGHTS, focus: 6 }),
	spreader: createGreedyBot({ ...CARD_AWARE_WEIGHTS, spread: 6 }),
	bluffer: createGreedyBot({ ...CARD_AWARE_WEIGHTS, faceDown: 4 }),
	hoarder: createGreedyBot({ ...CARD_AWARE_WEIGHTS, handCard: 6 }),
	lookahead: createLookaheadBot(TUNED_WEIGHTS),
	ismcts: createIsmctsBot(TUNED_WEIGHTS),
} satisfies Record<string, Bot>
/* oxlint-enable eslint(no-magic-numbers) */

export type BotName = keyof typeof BOTS

export type BotSpec = BotName | Weights

export const isBotName = (name: string): name is BotName => name in BOTS

export const resolveBot = (spec: BotSpec) => (typeof spec === 'string' ? BOTS[spec] : createGreedyBot(spec))
