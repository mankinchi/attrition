import type { CardInstance, EffectContext, GameState, WorkItem } from './types.ts'

const cloneContext = (ctx: EffectContext): EffectContext => ({ ...ctx })

const cloneCards = (cards: Record<string, CardInstance>) => {
	const copy: Record<string, CardInstance> = {}
	for (const uid in cards) {
		const card = cards[uid]
		if (card) copy[uid] = { uid: card.uid, defId: card.defId, owner: card.owner }
	}
	return copy
}

const cloneWorkItem = (item: WorkItem): WorkItem => ({
	...item,
	ctx: cloneContext(item.ctx),
	memo: item.memo && [...item.memo],
})

/** Card definitions, effects and choice options are never mutated, so they stay shared. */
export const cloneState = (state: GameState): GameState => ({
	...state,
	rng: [...state.rng],
	cards: cloneCards(state.cards),
	players: [
		{
			...state.players[0],
			species: [...state.players[0].species],
			subfactions: { ...state.players[0].subfactions },
			banners: [...state.players[0].banners],
			hand: [...state.players[0].hand],
			deck: [...state.players[0].deck],
			scrap: [...state.players[0].scrap],
			marks: [...state.players[0].marks],
		},
		{
			...state.players[1],
			species: [...state.players[1].species],
			subfactions: { ...state.players[1].subfactions },
			banners: [...state.players[1].banners],
			hand: [...state.players[1].hand],
			deck: [...state.players[1].deck],
			scrap: [...state.players[1].scrap],
			marks: [...state.players[1].marks],
		},
	],
	lanes: state.lanes.map((lane) => ({
		battlefield: lane.battlefield,
		stacks: [lane.stacks[0].map((card) => ({ ...card })), lane.stacks[1].map((card) => ({ ...card }))],
	})),
	draft: { ...state.draft },
	steps: state.steps.map((step) => ({ ...step })),
	work: state.work.map(cloneWorkItem),
	queue: state.queue.map((trigger) =>
		trigger.kind === 'ability' ? { ...trigger, ctx: cloneContext(trigger.ctx) } : { ...trigger },
	),
	pending: state.pending && { ...state.pending, resume: state.pending.resume && cloneWorkItem(state.pending.resume) },
	surgesThisTurn: [...state.surgesThisTurn],
	events: [...state.events],
})
