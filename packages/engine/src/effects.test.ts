import { describe, expect, it } from 'vitest'
import { addToDeck, addToField, addToHand, beginTurn, choose, createTestGame, isCard, isPlayOf } from './testing.ts'

describe('applyAction', () => {
	describe('reach', () => {
		it('leaves a covered card alone when an effect reaches only uncovered cards', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 1, 0, 'IND-C1')
			addToField(state, 1, 0, 'GOR-C2')
			const matriarch = addToHand(state, 0, 'IND-A1')
			beginTurn(state, 0)

			expect(choose(state, isPlayOf(matriarch, 0)).lanes[0]?.stacks[1]).toHaveLength(2)
		})

		it('recalls a covered card with an any-card effect', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			const buried = addToField(state, 1, 2, 'GOR-C2')
			const echo = addToHand(state, 1, 'CHR-E1')
			beginTurn(state, 1)

			expect(choose(state, isPlayOf(echo, 2)).players[1].hand).toStrictEqual([buried])
		})
	})

	describe('protection', () => {
		it('keeps Unbroken Saint face-up against an opposing flip', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 1, 1, 'IND-A2')
			const fever = addToHand(state, 0, 'MUR-X1')
			beginTurn(state, 0)

			expect(choose(state, isPlayOf(fever, 1)).lanes[1]?.stacks[1][0]?.faceUp).toBe(true)
		})

		it('keeps a covered card safe from an opposing any-card effect while Ancient Host is face-up', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 1, 0, 'GOR-C2', false)
			addToField(state, 1, 0, 'TID-L3')
			const lens = addToHand(state, 0, 'CHR-P1')
			beginTurn(state, 0)

			expect(choose(state, isPlayOf(lens, 2)).events.some((event) => event.kind === 'look')).toBe(false)
		})
	})

	describe('look', () => {
		it('reveals the looked-at card only to the looking player', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			const hidden = addToField(state, 1, 0, 'GOR-C2', false)
			const lens = addToHand(state, 0, 'CHR-P1')
			beginTurn(state, 0)

			expect(choose(state, isPlayOf(lens, 2)).events.find((event) => event.kind === 'look')?.secret).toStrictEqual({
				for: 0,
				data: { cards: [{ uid: hidden, defId: 'GOR-C2' }] },
			})
		})
	})

	describe('destroy', () => {
		it('destroys the opposing card in its lane when Martyr Pyre is destroyed', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 1, 'GOR-C2')
			const martyr = addToField(state, 1, 1, 'SEP-P2')
			const bearer = addToHand(state, 1, 'SEP-C1')
			beginTurn(state, 1)

			expect(choose(choose(state, isPlayOf(bearer, 0)), isCard(martyr)).lanes[1]?.stacks[0]).toStrictEqual([])
		})

		it('destroys Ossuary Saint itself when its owner has no other card on the field', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			const ossuary = addToHand(state, 1, 'SEP-P3')
			beginTurn(state, 1)

			expect(choose(state, isPlayOf(ossuary, 0)).players[1].scrap).toStrictEqual([ossuary])
		})

		it('draws 1 for an own card destroyed while Censer of Rot is face-up', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 1, 2, 'SEP-C3')
			const brute = addToField(state, 1, 1, 'GOR-C2')
			addToDeck(state, 1, 'GOR-C2')
			const ossuary = addToHand(state, 1, 'SEP-P3')
			beginTurn(state, 1)

			expect(choose(choose(state, isPlayOf(ossuary, 0)), isCard(brute)).players[1].hand).toHaveLength(1)
		})

		it('destroys an opposing face-down card after Sore-Bearer destroys one of its owner’s cards', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			const brute = addToField(state, 1, 1, 'GOR-C2')
			addToField(state, 0, 2, 'GOR-C2', false)
			const bearer = addToHand(state, 1, 'SEP-C1')
			beginTurn(state, 1)

			expect(choose(choose(state, isPlayOf(bearer, 0)), isCard(brute)).lanes[2]?.stacks[0]).toStrictEqual([])
		})

		it('leaves opposing cards alone when Sore-Bearer destroys none of its owner’s cards', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 1, 1, 'GOR-C2')
			addToField(state, 0, 2, 'GOR-C2', false)
			const bearer = addToHand(state, 1, 'SEP-C1')
			beginTurn(state, 1)

			expect(choose(choose(state, isPlayOf(bearer, 0))).lanes[2]?.stacks[0]).toHaveLength(1)
		})

		it('destroys the card under Self-Flayer, then an opposing card of equal or lower value', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 1, 0, 'GOR-C2')
			addToField(state, 0, 0, 'GOR-B3')
			const flayer = addToHand(state, 1, 'SEP-P1')
			beginTurn(state, 1)

			expect(choose(state, isPlayOf(flayer, 0)).lanes[0]?.stacks[0]).toHaveLength(0)
		})
	})

	describe('flip', () => {
		it('flips Carrier face-down after its Surge draws 1', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToDeck(state, 0, 'GOR-C2')
			const carrier = addToHand(state, 0, 'MUR-C1')
			beginTurn(state, 0)

			expect(choose(state, isPlayOf(carrier, 1)).lanes[1]?.stacks[0]).toStrictEqual([{ uid: carrier, faceUp: false }])
		})
	})

	describe('deck top', () => {
		it('plays a Chronolith card from the top 3 of the deck face-up with Shard Seer', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToDeck(state, 1, 'GOR-C2')
			const future = addToDeck(state, 1, 'CHR-P3')
			addToDeck(state, 1, 'GOR-C2')
			const seer = addToHand(state, 1, 'CHR-C1')
			beginTurn(state, 1)

			expect(choose(choose(state, isPlayOf(seer, 2)), isPlayOf(future, 2)).lanes[2]?.stacks[1].at(-1)).toStrictEqual({
				uid: future,
				faceUp: true,
			})
		})

		it('offers Shard Seer only the Chronolith cards among the top 3 of the deck', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToDeck(state, 1, 'GOR-C2')
			const future = addToDeck(state, 1, 'CHR-P3')
			addToDeck(state, 1, 'GOR-C2')
			const seer = addToHand(state, 1, 'CHR-C1')
			beginTurn(state, 1)

			expect(choose(state, isPlayOf(seer, 2)).pending?.options).toStrictEqual([
				{ kind: 'play', uid: future, lane: 2, faceUp: true },
			])
		})

		it('puts the cards Shard Seer looked at back on the deck in the chosen order', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			const first = addToDeck(state, 1, 'GOR-C2')
			const second = addToDeck(state, 1, 'GOR-B1')
			const seer = addToHand(state, 1, 'CHR-C1')
			beginTurn(state, 1)

			expect(choose(choose(state, isPlayOf(seer, 2)), isCard(first), isCard(second)).players[1].deck).toStrictEqual([
				second,
				first,
			])
		})
	})

	describe('discard', () => {
		it('draws 1 for the Gut Oracle owner when the opponent discards to Blight Deacon', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 0, 0, 'SEP-C2')
			addToField(state, 0, 1, 'SEP-S2')
			addToHand(state, 1, 'GOR-C2')
			addToDeck(state, 0, 'GOR-C2')

			expect(beginTurn(state, 0).players[0].hand).toHaveLength(1)
		})
	})

	describe('copy', () => {
		it('resolves the Surge of the card Echo Fragment recalls', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 1, 0, 'IND-C1')
			addToDeck(state, 1, 'GOR-C2')
			addToDeck(state, 1, 'GOR-C2')
			const echo = addToHand(state, 1, 'CHR-E1')
			beginTurn(state, 1)

			expect(choose(state, isPlayOf(echo, 2)).players[1].hand).toHaveLength(3)
		})

		it('resolves another card’s Surge again with Recursion Engine', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			addToField(state, 1, 0, 'IND-C1')
			for (let i = 0; i < 4; i++) addToDeck(state, 1, 'GOR-C2')
			const engine = addToHand(state, 1, 'CHR-E2')
			beginTurn(state, 1)

			expect(choose(state, isPlayOf(engine, 2)).players[1].hand).toHaveLength(2)
		})
	})

	describe('steal', () => {
		it('takes an opposing face-down card into hand with Slaver Barge', () => {
			expect.hasAssertions()
			const state = createTestGame(['BF-01', 'BF-01', 'BF-01'])
			const hidden = addToField(state, 0, 1, 'IND-C1', false)
			const barge = addToHand(state, 1, 'GOR-R3')
			beginTurn(state, 1)

			expect(choose(state, isPlayOf(barge, 1)).players[1].hand).toStrictEqual([hidden])
		})
	})
})
