import { type Action, applyAction, type GameState, getLegalActions, type PlayerId } from '@attrition/engine'
import { uniformInt } from 'pure-rand/distribution/uniformInt'
import type { RandomGenerator } from 'pure-rand/types/RandomGenerator'
import { type Bot, getActingPlayer, pickBest, rankActions } from './greedy.ts'
import { evaluateState, type Weights } from './heuristic.ts'
import { sampleWorld } from './world.ts'

const ITERATIONS = 1000
const EXPLORATION = 0.7
const ROLLOUT_ACTIONS = 24
const ROLLOUT_TURNS = 2
const SCORE_SCALE = 200

type TreeNode = { visits: number; reward: number; availability: number; children: Map<string, TreeNode> }

const createNode = (): TreeNode => ({ visits: 0, reward: 0, availability: 0, children: new Map() })

const getKeyForAction = (state: GameState, action: Action) =>
	JSON.stringify(action.picks.map((index) => state.pending?.options[index]))

const rollOut = (start: GameState, generator: RandomGenerator) => {
	let state = start
	const endTurn = state.turn + ROLLOUT_TURNS
	for (let step = 0; step < ROLLOUT_ACTIONS && state.phase !== 'over' && state.turn < endTurn; step++) {
		const actions = getLegalActions(state)
		const action = actions[uniformInt(generator, 0, actions.length - 1)]
		if (!action) break
		state = applyAction(state, action)
	}
	return state
}

export const createIsmctsBot = (weights: Weights): Bot => {
	const getRewardFor = (state: GameState, player: PlayerId) => {
		if (state.winner === player) return 1
		if (state.winner !== null) return state.winner === 'draw' ? 0.5 : 0
		return 0.5 + 0.5 * Math.tanh(evaluateState(state, player, weights) / SCORE_SCALE)
	}

	const runIteration = (root: TreeNode, rootState: GameState, player: PlayerId, generator: RandomGenerator) => {
		let state = sampleWorld(rootState, player, generator)
		let node = root
		const path = [root]
		while (state.phase !== 'over' && state.pending) {
			const actor = state.pending.player
			const actions = getLegalActions(state)
			const keyed = actions.map((action) => ({ action, key: getKeyForAction(state, action) }))
			for (const { key } of keyed) {
				const child = node.children.get(key)
				if (child) child.availability += 1
			}
			const unexpanded = keyed.filter(({ key }) => !node.children.has(key))
			if (unexpanded.length > 0) {
				const pick = unexpanded[uniformInt(generator, 0, unexpanded.length - 1)]
				if (!pick) break
				const child = createNode()
				child.availability = 1
				node.children.set(pick.key, child)
				state = applyAction(state, pick.action)
				path.push(child)
				break
			}
			const scored = keyed.map(({ action, key }) => {
				const child = node.children.get(key) as TreeNode
				const mean = child.reward / child.visits
				const exploit = actor === player ? mean : 1 - mean
				return { action, key, score: exploit + EXPLORATION * Math.sqrt(Math.log(child.availability) / child.visits) }
			})
			const [best] = scored.toSorted((a, b) => b.score - a.score)
			if (!best) break
			node = node.children.get(best.key) as TreeNode
			state = applyAction(state, best.action)
			path.push(node)
		}
		const reward = getRewardFor(rollOut(state, generator), player)
		for (const visited of path) {
			visited.visits += 1
			visited.reward += reward
		}
	}

	return (state, generator) => {
		const player = getActingPlayer(state)
		if (state.pending?.prompt !== 'mainAction') return pickBest(rankActions(state, generator, weights))
		const actions = getLegalActions(state)
		if (actions.length === 1 && actions[0]) return actions[0]
		const root = createNode()
		for (let i = 0; i < ITERATIONS; i++) runIteration(root, state, player, generator)
		return pickBest(
			actions.map((action) => ({ action, score: root.children.get(getKeyForAction(state, action))?.visits ?? 0 })),
		)
	}
}
