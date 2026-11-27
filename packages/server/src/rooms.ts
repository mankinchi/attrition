import {
	type Action,
	applyAction,
	createGame,
	type GameEvent,
	type GameState,
	getEventsForViewer,
	getView,
	type PlayerId,
} from '@attrition/engine'
import type { BotName } from '@attrition/sim/bots'
import { randomInt, randomUUID } from 'node:crypto'
import { CODE_LENGTH, type Difficulty, type Joined, NAME_LIMIT, type Snapshot } from './protocol.ts'

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const HISTORY_SENT_ON_RESUME = 200

const BOT_FOR_DIFFICULTY: Record<Difficulty, BotName> = { easy: 'greedy', normal: 'tuned', hard: 'ismcts' }

type Seat = { token: string; name: string; bot: BotName | null; connected: boolean }

type Room = {
	code: string
	seats: [Seat | null, Seat | null]
	state: GameState | null
	history: GameEvent[]
	promptId: number
	lastActive: number
	botRunning: boolean
}

export type RoomUpdate = { code: string; seat: PlayerId; snapshot: Snapshot }

type RoomManagerOptions = {
	onUpdate: (update: RoomUpdate) => void
	chooseBotAction: (state: GameState, bot: BotName) => Promise<Action>
	botDelayMs: number
	now?: () => number
}

export class RoomError extends Error {}

const cleanName = (name: string) => String(name).trim().slice(0, NAME_LIMIT) || 'Commander'

export const createRoomManager = ({ onUpdate, chooseBotAction, botDelayMs, now = Date.now }: RoomManagerOptions) => {
	const rooms = new Map<string, Room>()

	const createCode = () => {
		for (;;) {
			const code = Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('')
			if (!rooms.has(code)) return code
		}
	}

	const getRoom = (code: string) => {
		const room = rooms.get(String(code).trim().toUpperCase())
		if (!room) throw new RoomError('No room with that code.')
		return room
	}

	const getSeatOfToken = (room: Room, token: string): PlayerId => {
		const seat = room.seats.findIndex((entry) => entry?.token === token)
		if (seat === -1) throw new RoomError('That seat belongs to someone else.')
		return seat as PlayerId
	}

	const buildSnapshot = (room: Room, seat: PlayerId, events: GameEvent[], replaceLog: boolean): Snapshot => ({
		code: room.code,
		seat,
		seats: room.seats.map(
			(entry) => entry && { name: entry.name, connected: entry.connected, isBot: entry.bot !== null },
		),
		view: room.state && getView(room.state, seat),
		events: getEventsForViewer(events, seat),
		promptId: room.promptId,
		replaceLog,
	})

	const broadcast = (room: Room, events: GameEvent[]) => {
		for (const seat of [0, 1] as const) {
			if (room.seats[seat]?.bot === null) {
				onUpdate({ code: room.code, seat, snapshot: buildSnapshot(room, seat, events, false) })
			}
		}
	}

	const record = (room: Room, state: GameState) => {
		room.state = state
		room.promptId += 1
		room.history.push(...state.events)
		room.lastActive = now()
		broadcast(room, state.events)
	}

	const scheduleBots = (room: Room) => {
		const pending = room.state?.pending
		const seat = pending ? room.seats[pending.player] : null
		if (room.botRunning || !pending || !seat?.bot) return
		const bot = seat.bot
		room.botRunning = true
		setTimeout(async () => {
			try {
				const state = room.state
				if (!state?.pending || rooms.get(room.code) !== room) return
				const action = await chooseBotAction(state, bot)
				if (room.state !== state) return
				record(room, applyAction(state, action))
			} catch (error) {
				console.error(`Bot failed in room ${room.code}`, error)
			} finally {
				room.botRunning = false
			}
			scheduleBots(room)
		}, botDelayMs)
	}

	const startGame = (room: Room) => {
		record(room, createGame({ seed: randomInt(2 ** 31) }))
		scheduleBots(room)
	}

	const createRoom = (name: string, difficulty: Difficulty | null): Joined => {
		if (difficulty !== null && !Object.hasOwn(BOT_FOR_DIFFICULTY, difficulty))
			throw new RoomError('Unknown difficulty.')
		const code = createCode()
		const token = randomUUID()
		const room: Room = {
			code,
			seats: [{ token, name: cleanName(name), bot: null, connected: true }, null],
			state: null,
			history: [],
			promptId: 0,
			lastActive: now(),
			botRunning: false,
		}
		rooms.set(code, room)
		if (difficulty) {
			room.seats[1] = {
				token: randomUUID(),
				name: `Bot (${difficulty})`,
				bot: BOT_FOR_DIFFICULTY[difficulty],
				connected: true,
			}
			startGame(room)
		}
		return { code, seat: 0, token }
	}

	const joinRoom = (code: string, name: string): Joined => {
		const room = getRoom(code)
		if (room.seats[1]) throw new RoomError('That room is full.')
		const token = randomUUID()
		room.seats[1] = { token, name: cleanName(name), bot: null, connected: true }
		startGame(room)
		return { code: room.code, seat: 1, token }
	}

	const resumeSeat = (code: string, token: string) => {
		const room = getRoom(code)
		const seat = getSeatOfToken(room, token)
		const entry = room.seats[seat]
		if (entry) entry.connected = true
		room.lastActive = now()
		broadcast(room, [])
		const joined: Joined = { code: room.code, seat, token }
		return { joined, snapshot: buildSnapshot(room, seat, room.history.slice(-HISTORY_SENT_ON_RESUME), true) }
	}

	const setConnected = (code: string, seat: PlayerId, connected: boolean) => {
		const room = rooms.get(code)
		const entry = room?.seats[seat]
		if (!room || !entry) return
		entry.connected = connected
		broadcast(room, [])
	}

	const leaveSeat = (code: string, token: string) => {
		const room = rooms.get(code)
		if (!room) return
		const seat = getSeatOfToken(room, token)
		if (!room.state) {
			rooms.delete(code)
			return
		}
		setConnected(code, seat, false)
	}

	const makeMove = (code: string, token: string, picks: number[], promptId: number) => {
		const room = getRoom(code)
		const seat = getSeatOfToken(room, token)
		if (promptId !== room.promptId) throw new RoomError('That choice is out of date.')
		if (!room.state?.pending || room.state.pending.player !== seat) throw new RoomError('It is not your move.')
		let next: GameState
		try {
			next = applyAction(room.state, { player: seat, picks })
		} catch {
			throw new RoomError('That move is not allowed.')
		}
		record(room, next)
		scheduleBots(room)
	}

	const removeIdleRooms = (maxIdleMs: number) => {
		const removed: string[] = []
		for (const [code, room] of rooms) {
			if (now() - room.lastActive <= maxIdleMs) continue
			rooms.delete(code)
			removed.push(code)
		}
		return removed
	}

	return { createRoom, joinRoom, resumeSeat, setConnected, leaveSeat, makeMove, removeIdleRooms }
}
