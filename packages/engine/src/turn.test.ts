import { describe, expect, it } from 'vitest'
import { applyAction, createGame, getLegalActions } from './engine.ts'
import {
	addFaceDownCards,
	addToDeck,
	addToField,
	addToHand,
	addToScrap,
	beginTurn,
	choose,
	createTestGame,
	isLane,
	isPlayOf,
	isResupply,
} from './testing.ts'

describe('applyAction', () => {
	describe('lane check', () => {
		it('claims a lane where the total reaches 10 and beats the opponent', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 5)

			expect(choose(beginTurn(state, 0), isLane(0)).players[0].marks).toStrictEqual([true, false, false])
		})

		it('asks which lane to win when only one lane qualifies', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 5)

			expect(beginTurn(state, 0).pending?.prompt).toBe('winLane')
		})

		it('clears both sides of a claimed lane', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 5)
			addToField(state, 1, 0, 'GOR-C2')

			expect(choose(beginTurn(state, 0), isLane(0)).lanes[0]?.stacks).toStrictEqual([[], []])
		})

		it('skips a lane at 10 that ties the opponent on the first player’s turn', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 5)
			addFaceDownCards(state, 1, 0, 5)

			expect(beginTurn(state, 0).players[0].marks).toStrictEqual([false, false, false])
		})

		it('claims a lane at 10 that ties the opponent on the second player’s turn', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 5)
			addFaceDownCards(state, 1, 0, 5)

			expect(choose(beginTurn(state, 1), isLane(0)).players[1].marks).toStrictEqual([true, false, false])
		})

		it('skips a lane at 8 that ties the opponent on the second player’s turn', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 4)
			addFaceDownCards(state, 1, 0, 4)

			expect(beginTurn(state, 1).players[1].marks).toStrictEqual([false, false, false])
		})

		it('skips a lane at 8', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 4)

			expect(beginTurn(state, 0).players[0].marks).toStrictEqual([false, false, false])
		})

		it('skips a lane at 12 in Shield Bastion', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-02', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 6)

			expect(beginTurn(state, 0).players[0].marks).toStrictEqual([false, false, false])
		})

		it('claims only the chosen lane when two lanes qualify', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 5)
			addFaceDownCards(state, 0, 2, 5)
			beginTurn(state, 0)

			expect(choose(state, isLane(2)).players[0].marks).toStrictEqual([false, false, true])
		})

		it('breaches a marked lane and steals the top card of the opposing deck', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			state.players[0].marks = [true, false, false]
			addFaceDownCards(state, 0, 0, 5)
			const top = addToDeck(state, 1, 'SEP-C1')

			expect(choose(beginTurn(state, 0), isLane(0)).players[0].hand).toStrictEqual([top])
		})

		it('makes a stolen card its new owner’s', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			state.players[0].marks = [true, false, false]
			addFaceDownCards(state, 0, 0, 5)
			const top = addToDeck(state, 1, 'SEP-C1')

			expect(choose(beginTurn(state, 0), isLane(0)).cards[top]?.owner).toBe(0)
		})

		it('fires win effects in the won lane before it clears', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'GOR-C1')
			addFaceDownCards(state, 0, 0, 5)
			addToDeck(state, 0, 'GOR-C2')

			expect(choose(beginTurn(state, 0), isLane(0)).players[0].hand).toHaveLength(1)
		})

		it('draws 2 for the winner of Fuel Refinery', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-07', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 5)
			addToDeck(state, 0, 'GOR-C2')
			addToDeck(state, 0, 'GOR-C2')

			expect(choose(beginTurn(state, 0), isLane(0)).players[0].hand).toHaveLength(2)
		})

		it('ends the game when the third lane is marked', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			state.players[0].marks = [true, true, false]
			addFaceDownCards(state, 0, 2, 5)

			expect(choose(beginTurn(state, 0), isLane(2)).winner).toBe(0)
		})
	})

	describe('winning turn', () => {
		it('passes the turn without an action after winning a lane', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 5)
			addToHand(state, 0, 'GOR-C2')

			expect(choose(beginTurn(state, 0), isLane(0)).active).toBe(1)
		})

		it('skips start-of-turn effects on a winning turn', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 5)
			addToField(state, 0, 1, 'SEP-C2')
			addToHand(state, 1, 'GOR-C2')

			expect(choose(beginTurn(state, 0), isLane(0)).players[1].hand).toHaveLength(1)
		})

		it('culls to 5 cards on a winning turn', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 5)
			for (let i = 0; i < 6; i++) addToHand(state, 0, 'GOR-C2')
			beginTurn(state, 0)

			expect(choose(choose(state, isLane(0)), () => true).players[0].hand).toHaveLength(5)
		})

		it('returns Survivor to its owner’s hand when its lane is cleared', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 4)
			const survivor = addToField(state, 0, 0, 'REM-C1')

			expect(choose(beginTurn(state, 0), isLane(0)).players[0].hand).toContain(survivor)
		})

		it('draws 1 with Survivor after returning it to hand when its lane is cleared', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 4)
			const survivor = addToField(state, 0, 0, 'REM-C1')
			const drawn = addToDeck(state, 0, 'GOR-C2')

			expect(choose(beginTurn(state, 0), isLane(0)).players[0].hand).toStrictEqual([survivor, drawn])
		})

		it('draws with Burial Detail when another lane is cleared', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 5)
			addToField(state, 1, 1, 'REM-C3')
			const drawn = addToDeck(state, 1, 'GOR-C2')

			expect(choose(beginTurn(state, 0), isLane(0)).players[1].hand).toStrictEqual([drawn])
		})

		it('draws with Burial Detail when its own lane is cleared', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 5)
			addToField(state, 1, 0, 'REM-C3')
			const drawn = addToDeck(state, 1, 'GOR-C2')

			expect(choose(beginTurn(state, 0), isLane(0)).players[1].hand).toStrictEqual([drawn])
		})

		it('returns Survivor to hand before Burial Detail under it draws from an empty deck', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 5)
			const burialDetail = addToField(state, 1, 0, 'REM-C3')
			const survivor = addToField(state, 1, 0, 'REM-C1')

			expect(choose(beginTurn(state, 0), isLane(0)).players[1].hand).toStrictEqual([survivor, burialDetail])
		})

		it('draws 2 with Grudge-Bearer when the opponent wins a lane', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addFaceDownCards(state, 0, 0, 5)
			addToField(state, 1, 1, 'REM-A1')
			addToDeck(state, 1, 'GOR-C2')
			addToDeck(state, 1, 'GOR-C2')

			expect(choose(beginTurn(state, 0), isLane(0)).players[1].hand).toHaveLength(2)
		})
	})

	describe('normal turn', () => {
		it('fires start-of-turn effects before the action', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 1, 'SEP-C2')
			addToHand(state, 1, 'GOR-C2')

			expect(beginTurn(state, 0).players[1].hand).toHaveLength(0)
		})

		it('draws up to 5 on Resupply', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToHand(state, 0, 'GOR-C2')
			for (let i = 0; i < 6; i++) addToDeck(state, 0, 'GOR-C2')
			beginTurn(state, 0)

			expect(choose(state, isResupply).players[0].hand).toHaveLength(5)
		})

		it('draws 1 extra on Resupply with Ledger Clerk face-up', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'IND-C3')
			for (let i = 0; i < 7; i++) addToDeck(state, 0, 'GOR-C2')
			beginTurn(state, 0)

			expect(choose(state, isResupply).players[0].hand).toHaveLength(6)
		})

		it('shuffles the scrap into the deck when drawing from an empty deck', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			for (let i = 0; i < 3; i++) addToScrap(state, 0, 'GOR-C2')
			beginTurn(state, 0)

			expect(choose(state, isResupply).players[0].hand).toHaveLength(3)
		})

		it('asks for a cull when the hand ends the turn above 5', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			const labourer = addToHand(state, 0, 'IND-C1')
			for (let i = 0; i < 5; i++) addToHand(state, 0, 'GOR-C2')
			addToDeck(state, 0, 'GOR-C2')
			addToDeck(state, 0, 'GOR-C2')
			beginTurn(state, 0)

			expect(choose(state, isPlayOf(labourer, 0)).pending?.prompt).toBe('cull')
		})

		it('resolves Dusk effects in Bell of Hours’ lane twice', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 1, 'WAT-C2')
			addToField(state, 0, 1, 'WAT-C3')
			addFaceDownCards(state, 1, 1, 3)
			addToDeck(state, 0, 'GOR-C2')
			addToDeck(state, 0, 'GOR-C2')
			const filler = addToHand(state, 0, 'GOR-C2')

			expect(choose(beginTurn(state, 0), isPlayOf(filler, 0, false)).players[0].hand).toHaveLength(2)
		})

		it('tucks a card under Night Sentry at Dawn when its lane total is not higher', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 1, 'WAT-C1')
			addFaceDownCards(state, 1, 1, 1)
			addToDeck(state, 0, 'GOR-C2')

			expect(beginTurn(state, 0).lanes[1]?.stacks[0]).toHaveLength(2)
		})

		it('tucks nothing under Night Sentry at Dawn when its lane total is higher', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 1, 'WAT-C1')
			addToDeck(state, 0, 'GOR-C2')

			expect(beginTurn(state, 0).lanes[1]?.stacks[0]).toHaveLength(1)
		})
	})

	describe('trigger events', () => {
		it('records a trigger event for Night Sentry at Dawn when its lane total is not higher', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			const sentry = addToField(state, 0, 1, 'WAT-C1')
			addFaceDownCards(state, 1, 1, 1)
			addToDeck(state, 0, 'GOR-C2')

			expect(beginTurn(state, 0).events).toContainEqual({
				kind: 'trigger',
				player: 0,
				data: { uid: sentry, slot: 'stance', abilityIndex: 0 },
			})
		})

		it('records no trigger event for Night Sentry at Dawn when its lane total is higher', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 1, 'WAT-C1')
			addToDeck(state, 0, 'GOR-C2')

			expect(beginTurn(state, 0).events.filter((event) => event.kind === 'trigger')).toStrictEqual([])
		})

		it('records a trigger event for The Quiet Congregation when a face-down card of yours is flipped face-up', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			const congregation = addToField(state, 0, 0, 'MUR-S3')
			addToField(state, 0, 1, 'GOR-C2', false)
			addToDeck(state, 0, 'GOR-C2')
			addToDeck(state, 0, 'GOR-C2')
			const wake = addToHand(state, 0, 'MUR-S2')
			beginTurn(state, 0)

			expect(choose(state, isPlayOf(wake, 1)).events).toContainEqual({
				kind: 'trigger',
				player: 0,
				data: { uid: congregation, slot: 'presence', abilityIndex: 0 },
			})
		})
	})

	describe('playing cards', () => {
		it('offers face-up plays only in the lane carrying the card’s species', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			const labourer = addToHand(state, 0, 'IND-C1')
			beginTurn(state, 0)

			expect(
				state.pending?.options.filter((option) => option.kind === 'play' && option.uid === labourer && option.faceUp),
			).toStrictEqual([{ kind: 'play', uid: labourer, lane: 0, faceUp: true }])
		})

		it('offers face-up plays of an opposing species in the lane where the opponent carries it', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			const stolen = addToHand(state, 0, 'SEP-C1')
			beginTurn(state, 0)

			expect(
				state.pending?.options.filter((option) => option.kind === 'play' && option.uid === stolen && option.faceUp),
			).toStrictEqual([{ kind: 'play', uid: stolen, lane: 0, faceUp: true }])
		})

		it('offers face-down plays in every lane', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			const card = addToHand(state, 0, 'IND-C1')
			beginTurn(state, 0)

			expect(
				state.pending?.options.filter((option) => option.kind === 'play' && option.uid === card && !option.faceUp),
			).toHaveLength(3)
		})

		it('offers no face-down plays in Open Ground', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-10', 'BF-10', 'BF-10'])
			const card = addToHand(state, 0, 'IND-C1')
			beginTurn(state, 0)

			expect(
				state.pending?.options.filter((option) => option.kind === 'play' && option.uid === card && !option.faceUp),
			).toHaveLength(0)
		})

		it('offers no face-up play of Maw Leviathan onto a stack of 1', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 2, 'GOR-C2')
			const maw = addToHand(state, 0, 'TID-L2')
			beginTurn(state, 0)

			expect(
				state.pending?.options.filter((option) => option.kind === 'play' && option.uid === maw && option.faceUp),
			).toHaveLength(0)
		})
	})

	describe('full game', () => {
		it('reaches game over with random legal actions', () => {
			expect.hasAssertions()
			let state = createGame({ seed: 42 })
			let pick = 0
			while (state.phase !== 'over') {
				const actions = getLegalActions(state)
				pick = (pick * 31 + 7) % 1009
				state = applyAction(state, actions[pick % actions.length] ?? { player: 0, picks: [] })
			}

			expect(state.winner).not.toBeNull()
		})
	})
})
