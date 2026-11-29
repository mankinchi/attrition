import { applyAction, createGame, type GameState, getView } from '@attrition/engine'
import { BOTS } from '@attrition/sim/bots'
import { xoroshiro128plus } from 'pure-rand/generator/xoroshiro128plus'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRoomManager, type GameLog, type RoomUpdate } from './rooms.ts'

const BOT_DELAY_MS = 10

const chooseBotAction = (state: GameState) => Promise.resolve(BOTS.random(state, xoroshiro128plus(1)))

afterEach(() => {
	vi.useRealTimers()
})

describe('createRoomManager', () => {
	describe('createRoom', () => {
		it('returns a five-letter code for seat 0', () => {
			expect.hasAssertions()
			const rooms = createRoomManager({
				onUpdate: () => {},
				chooseBotAction,
				onGameLog: () => {},
				botDelayMs: BOT_DELAY_MS,
			})

			expect(rooms.createRoom('player-1', null, 'draft')).toMatchObject({
				code: expect.stringMatching(/^[A-Z]{5}$/),
				seat: 0,
			})
		})

		it('rejects a difficulty that is not easy, normal or hard', () => {
			expect.hasAssertions()
			const rooms = createRoomManager({
				onUpdate: () => {},
				chooseBotAction,
				onGameLog: () => {},
				botDelayMs: BOT_DELAY_MS,
			})

			expect(() => rooms.createRoom('player-1', 'constructor' as never, 'draft')).toThrow('Unknown difficulty.')
		})

		it('rejects a setup mode that is not draft, randomSpecies or randomAll', () => {
			expect.hasAssertions()
			const rooms = createRoomManager({
				onUpdate: () => {},
				chooseBotAction,
				onGameLog: () => {},
				botDelayMs: BOT_DELAY_MS,
			})

			expect(() => rooms.createRoom('player-1', null, 'constructor' as never)).toThrow('Unknown setup mode.')
		})

		it('plays the bot seat until the human must choose', async () => {
			expect.hasAssertions()
			vi.useFakeTimers()
			const updates: RoomUpdate[] = []
			const rooms = createRoomManager({
				onUpdate: (update) => updates.push(update),
				chooseBotAction,
				onGameLog: () => {},
				botDelayMs: BOT_DELAY_MS,
			})
			rooms.createRoom('player-1', 'easy', 'draft')
			await vi.advanceTimersByTimeAsync(BOT_DELAY_MS * 10)

			expect(updates.at(-1)?.snapshot.view?.pending?.forViewer).toBe(true)
		})
	})

	describe('joinRoom', () => {
		it('starts the draft for both seats when the second player joins', () => {
			expect.hasAssertions()
			const updates: RoomUpdate[] = []
			const rooms = createRoomManager({
				onUpdate: (update) => updates.push(update),
				chooseBotAction,
				onGameLog: () => {},
				botDelayMs: BOT_DELAY_MS,
			})
			const { code } = rooms.createRoom('player-1', null, 'draft')
			rooms.joinRoom(code, 'player-2')

			expect(updates.slice(-2).map((update) => [update.seat, update.snapshot.view?.phase])).toStrictEqual([
				[0, 'draft'],
				[1, 'draft'],
			])
		})

		it('rejects a third player', () => {
			expect.hasAssertions()
			const rooms = createRoomManager({
				onUpdate: () => {},
				chooseBotAction,
				onGameLog: () => {},
				botDelayMs: BOT_DELAY_MS,
			})
			const { code } = rooms.createRoom('player-1', null, 'draft')
			rooms.joinRoom(code, 'player-2')

			expect(() => rooms.joinRoom(code, 'player-3')).toThrow('That room is full.')
		})

		it('rejects an unknown code', () => {
			expect.hasAssertions()
			const rooms = createRoomManager({
				onUpdate: () => {},
				chooseBotAction,
				onGameLog: () => {},
				botDelayMs: BOT_DELAY_MS,
			})

			expect(() => rooms.joinRoom('ZZZZZ', 'player-2')).toThrow('No room with that code.')
		})
	})

	describe('makeMove', () => {
		it('rejects a move from the player who is not choosing', () => {
			expect.hasAssertions()
			const updates: RoomUpdate[] = []
			const rooms = createRoomManager({
				onUpdate: (update) => updates.push(update),
				chooseBotAction,
				onGameLog: () => {},
				botDelayMs: BOT_DELAY_MS,
			})
			const host = rooms.createRoom('player-1', null, 'draft')
			const guest = rooms.joinRoom(host.code, 'player-2')
			const latest = updates.at(-1)?.snapshot
			const waiting = latest?.view?.pending?.player === 0 ? guest : host

			expect(() => rooms.makeMove(host.code, waiting.token, [0], latest?.promptId ?? 0)).toThrow('It is not your move.')
		})

		it('rejects a move that answers an earlier prompt', () => {
			expect.hasAssertions()
			const updates: RoomUpdate[] = []
			const rooms = createRoomManager({
				onUpdate: (update) => updates.push(update),
				chooseBotAction,
				onGameLog: () => {},
				botDelayMs: BOT_DELAY_MS,
			})
			const host = rooms.createRoom('player-1', null, 'draft')
			const guest = rooms.joinRoom(host.code, 'player-2')
			const latest = updates.at(-1)?.snapshot
			const chooser = latest?.view?.pending?.player === 0 ? host : guest

			expect(() => rooms.makeMove(host.code, chooser.token, [0], (latest?.promptId ?? 0) - 1)).toThrow(
				'That choice is out of date.',
			)
		})

		it('rejects a move with an out-of-range pick', () => {
			expect.hasAssertions()
			const updates: RoomUpdate[] = []
			const rooms = createRoomManager({
				onUpdate: (update) => updates.push(update),
				chooseBotAction,
				onGameLog: () => {},
				botDelayMs: BOT_DELAY_MS,
			})
			const host = rooms.createRoom('player-1', null, 'draft')
			const guest = rooms.joinRoom(host.code, 'player-2')
			const latest = updates.at(-1)?.snapshot
			const chooser = latest?.view?.pending?.player === 0 ? host : guest

			expect(() => rooms.makeMove(host.code, chooser.token, [99], latest?.promptId ?? 0)).toThrow(
				'That move is not allowed.',
			)
		})

		it('sends both seats the draft pick after a legal move', () => {
			expect.hasAssertions()
			const updates: RoomUpdate[] = []
			const rooms = createRoomManager({
				onUpdate: (update) => updates.push(update),
				chooseBotAction,
				onGameLog: () => {},
				botDelayMs: BOT_DELAY_MS,
			})
			const host = rooms.createRoom('player-1', null, 'draft')
			const guest = rooms.joinRoom(host.code, 'player-2')
			const latest = updates.at(-1)?.snapshot
			const chooser = latest?.view?.pending?.player === 0 ? host : guest
			updates.length = 0
			rooms.makeMove(host.code, chooser.token, [0], latest?.promptId ?? 0)

			expect(updates.map((update) => update.snapshot.events.some((event) => event.kind === 'draftPick'))).toStrictEqual(
				[true, true],
			)
		})

		it("never sends seat 0 the private data of seat 1's draws", () => {
			expect.hasAssertions()
			const updates: RoomUpdate[] = []
			const rooms = createRoomManager({
				onUpdate: (update) => updates.push(update),
				chooseBotAction,
				onGameLog: () => {},
				botDelayMs: BOT_DELAY_MS,
			})
			const host = rooms.createRoom('player-1', null, 'draft')
			const guest = rooms.joinRoom(host.code, 'player-2')
			for (let step = 0; step < 20 && updates.at(-1)?.snapshot.view?.phase !== 'play'; step++) {
				const latest = updates.at(-1)?.snapshot
				const chooser = latest?.view?.pending?.player === 0 ? host : guest
				rooms.makeMove(host.code, chooser.token, [0], latest?.promptId ?? 0)
			}

			expect(
				updates
					.filter((update) => update.seat === 0)
					.flatMap((update) => update.snapshot.events)
					.filter((event) => event.kind === 'draw' && event.player === 1 && 'secret' in event),
			).toStrictEqual([])
		})
	})

	describe('onGameLog', () => {
		it('logs a game that replays to the same state from its seed and moves', () => {
			expect.hasAssertions()
			const updates: RoomUpdate[] = []
			const logs: GameLog[] = []
			const rooms = createRoomManager({
				onUpdate: (update) => updates.push(update),
				chooseBotAction,
				onGameLog: (log) => logs.push(structuredClone(log)),
				botDelayMs: BOT_DELAY_MS,
			})
			const host = rooms.createRoom('player-1', null, 'draft')
			const guest = rooms.joinRoom(host.code, 'player-2')
			for (let step = 0; step < 12; step++) {
				const latest = updates.at(-1)?.snapshot
				const chooser = latest?.view?.pending?.player === 0 ? host : guest
				rooms.makeMove(host.code, chooser.token, [0], latest?.promptId ?? 0)
			}
			const log = logs.at(-1)
			const replayed = (log?.moves ?? []).reduce(
				(state, move) => applyAction(state, move),
				createGame({ seed: log?.seed ?? 0, setup: log?.setup, alwaysAsk: log?.alwaysAsk }),
			)

			expect(getView(replayed, 0)).toStrictEqual(updates.filter((update) => update.seat === 0).at(-1)?.snapshot.view)
		})

		it('logs a randomAll game that replays to the same state from its seed, setup and moves', () => {
			expect.hasAssertions()
			const updates: RoomUpdate[] = []
			const logs: GameLog[] = []
			const rooms = createRoomManager({
				onUpdate: (update) => updates.push(update),
				chooseBotAction,
				onGameLog: (log) => logs.push(structuredClone(log)),
				botDelayMs: BOT_DELAY_MS,
			})
			const host = rooms.createRoom('player-1', null, 'randomAll')
			const guest = rooms.joinRoom(host.code, 'player-2')
			for (let step = 0; step < 12; step++) {
				const latest = updates.at(-1)?.snapshot
				const chooser = latest?.view?.pending?.player === 0 ? host : guest
				rooms.makeMove(host.code, chooser.token, [0], latest?.promptId ?? 0)
			}
			const log = logs.at(-1)
			const replayed = (log?.moves ?? []).reduce(
				(state, move) => applyAction(state, move),
				createGame({ seed: log?.seed ?? 0, setup: log?.setup, alwaysAsk: log?.alwaysAsk }),
			)

			expect(getView(replayed, 0)).toStrictEqual(updates.filter((update) => update.seat === 0).at(-1)?.snapshot.view)
		})
	})

	describe('onGameLog (bot room)', () => {
		it('logs bot moves too, so a game against a bot replays to the same state', async () => {
			expect.hasAssertions()
			vi.useFakeTimers()
			const updates: RoomUpdate[] = []
			const logs: GameLog[] = []
			const rooms = createRoomManager({
				onUpdate: (update) => updates.push(update),
				chooseBotAction,
				onGameLog: (log) => logs.push(structuredClone(log)),
				botDelayMs: BOT_DELAY_MS,
			})
			const host = rooms.createRoom('player-1', 'easy', 'draft')
			for (let step = 0; step < 40; step++) {
				await vi.advanceTimersByTimeAsync(BOT_DELAY_MS)
				const latest = updates.at(-1)?.snapshot
				const pending = latest?.view?.pending
				if (latest && pending?.forViewer) {
					const picks = Array.from({ length: Math.max(1, pending.min) }, (_, index) => index)
					rooms.makeMove(host.code, host.token, picks, latest.promptId)
				}
			}
			const log = logs.at(-1)
			const replayed = (log?.moves ?? []).reduce(
				(state, move) => applyAction(state, move),
				createGame({ seed: log?.seed ?? 0, setup: log?.setup, alwaysAsk: log?.alwaysAsk }),
			)

			expect(getView(replayed, 0)).toStrictEqual(updates.at(-1)?.snapshot.view)
		})
	})

	describe('resumeSeat', () => {
		it('rejects a token that holds no seat', () => {
			expect.hasAssertions()
			const rooms = createRoomManager({
				onUpdate: () => {},
				chooseBotAction,
				onGameLog: () => {},
				botDelayMs: BOT_DELAY_MS,
			})
			const { code } = rooms.createRoom('player-1', null, 'draft')

			expect(() => rooms.resumeSeat(code, 'token-1')).toThrow('That seat belongs to someone else.')
		})

		it('returns the seat of the token on a lowercase code', () => {
			expect.hasAssertions()
			const rooms = createRoomManager({
				onUpdate: () => {},
				chooseBotAction,
				onGameLog: () => {},
				botDelayMs: BOT_DELAY_MS,
			})
			const host = rooms.createRoom('player-1', null, 'draft')

			expect(rooms.resumeSeat(host.code.toLowerCase(), host.token).joined.seat).toBe(0)
		})
	})

	describe('leaveSeat', () => {
		it('forgets a room whose host leaves before anyone joins', () => {
			expect.hasAssertions()
			const rooms = createRoomManager({
				onUpdate: () => {},
				chooseBotAction,
				onGameLog: () => {},
				botDelayMs: BOT_DELAY_MS,
			})
			const host = rooms.createRoom('player-1', null, 'draft')
			rooms.leaveSeat(host.code, host.token)

			expect(() => rooms.joinRoom(host.code, 'player-2')).toThrow('No room with that code.')
		})
	})

	describe('removeIdleRooms', () => {
		it('returns and forgets a room idle for longer than the limit', () => {
			expect.hasAssertions()
			let clock = 0
			const rooms = createRoomManager({
				onUpdate: () => {},
				chooseBotAction,
				onGameLog: () => {},
				botDelayMs: BOT_DELAY_MS,
				now: () => clock,
			})
			const { code } = rooms.createRoom('player-1', null, 'draft')
			clock = 1000

			expect(rooms.removeIdleRooms(500)).toStrictEqual([code])
		})
	})
})
