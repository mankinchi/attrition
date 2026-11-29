import type { Action, GameState, PlayerId } from '@attrition/engine'
import type { BotName } from '@attrition/sim/bots'
import { randomInt } from 'node:crypto'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { Worker } from 'node:worker_threads'
import sirv from 'sirv'
import { Server } from 'socket.io'
import type { AckResult, ClientToServer, Joined, ServerToClient } from './protocol.ts'
import { createRoomManager, type GameLog, RoomError } from './rooms.ts'

/* oxlint-disable eslint(no-magic-numbers) -- port and timings */
const PORT = Number(process.env.PORT ?? 3001)
const BOT_DELAY_MS = 700
const IDLE_ROOM_MS = 12 * 60 * 60 * 1000
const CLEANUP_EVERY_MS = 10 * 60 * 1000
/* oxlint-enable eslint(no-magic-numbers) */

const gamesDir = new URL('../data/games/', import.meta.url)
mkdirSync(gamesDir, { recursive: true })
const saveGameLog = (log: GameLog) => {
	const fileName = `${log.startedAt.replaceAll(':', '-').slice(0, 19)}-${log.code}.json`
	writeFileSync(new URL(fileName, gamesDir), JSON.stringify(log))
}

const clientDir = fileURLToPath(new URL('../../client/dist/', import.meta.url))
const serveClient = existsSync(clientDir) ? sirv(clientDir, { single: true }) : null

const httpServer = createServer((request, response) => {
	if (serveClient) {
		serveClient(request, response, () => {
			response.statusCode = 404
			response.end()
		})
		return
	}
	response.end('Attrition server is running. Build the client with `corepack pnpm build` to play from this address.')
})

const io = new Server<ClientToServer, ServerToClient>(httpServer, { cors: { origin: true } })

const botWorker = new Worker(new URL('./bot-worker.ts', import.meta.url))
const botRequests = new Map<number, { resolve: (action: Action) => void; reject: (error: Error) => void }>()
let nextBotRequest = 0
botWorker.on('message', ({ id, action, error }: { id: number; action?: Action; error?: string }) => {
	const request = botRequests.get(id)
	botRequests.delete(id)
	if (error || !action) request?.reject(new Error(error ?? 'Bot returned no action'))
	else request?.resolve(action)
})

const chooseBotAction = (state: GameState, bot: BotName) =>
	new Promise<Action>((resolve, reject) => {
		const id = nextBotRequest++
		botRequests.set(id, { resolve, reject })
		// oxlint-disable-next-line unicorn/require-post-message-target-origin -- worker_threads port, not window.postMessage
		botWorker.postMessage({ id, state, bot, seed: randomInt(2 ** 31) })
	})

const getSeatChannel = (code: string, seat: PlayerId) => `${code}:${seat}`

const rooms = createRoomManager({
	botDelayMs: BOT_DELAY_MS,
	chooseBotAction,
	onGameLog: saveGameLog,
	onUpdate: ({ code, seat, snapshot }) => {
		io.to(getSeatChannel(code, seat)).emit('game:update', snapshot)
	},
})

const answer = <T>(ack: (result: AckResult<T>) => void, run: () => T) => {
	try {
		ack({ ok: true, value: run() })
	} catch (error) {
		if (!(error instanceof RoomError)) console.error(error)
		ack({ ok: false, error: error instanceof RoomError ? error.message : 'Something went wrong on the server.' })
	}
}

const markDisconnectedIfEmpty = async (seated: Joined) => {
	const sockets = await io.in(getSeatChannel(seated.code, seated.seat)).fetchSockets()
	if (sockets.length === 0) rooms.setConnected(seated.code, seated.seat, false)
}

io.on('connection', (socket) => {
	let seated: Joined | null = null

	const leaveCurrentSeat = () => {
		if (!seated) return
		const previousSeat = seated
		seated = null
		socket.leave(getSeatChannel(previousSeat.code, previousSeat.seat))
		void markDisconnectedIfEmpty(previousSeat)
	}

	const takeSeat = (code: string, token: string) => {
		const { joined, snapshot } = rooms.resumeSeat(code, token)
		leaveCurrentSeat()
		seated = joined
		socket.join(getSeatChannel(joined.code, joined.seat))
		socket.emit('game:update', snapshot)
		return joined
	}

	socket.on('room:create', ({ name, difficulty, setup }, ack) => {
		answer(ack, () => {
			const { code, token } = rooms.createRoom(name, difficulty, setup)
			return takeSeat(code, token)
		})
	})

	socket.on('room:join', ({ code, name }, ack) => {
		answer(ack, () => {
			const joined = rooms.joinRoom(code, name)
			return takeSeat(joined.code, joined.token)
		})
	})

	socket.on('room:resume', ({ code, token }, ack) => {
		answer(ack, () => takeSeat(code, token))
	})

	socket.on('room:leave', (_request, ack) => {
		answer(ack, () => {
			const previousSeat = seated
			leaveCurrentSeat()
			if (previousSeat) rooms.leaveSeat(previousSeat.code, previousSeat.token)
			return null
		})
	})

	socket.on('game:move', ({ picks, promptId }, ack) => {
		answer(ack, () => {
			if (!seated) throw new RoomError('Join a room first.')
			rooms.makeMove(seated.code, seated.token, picks, promptId)
			return null
		})
	})

	socket.on('disconnect', () => {
		if (seated) void markDisconnectedIfEmpty(seated)
	})
})

setInterval(() => {
	for (const code of rooms.removeIdleRooms(IDLE_ROOM_MS)) {
		io.in(getSeatChannel(code, 0)).socketsLeave(getSeatChannel(code, 0))
		io.in(getSeatChannel(code, 1)).socketsLeave(getSeatChannel(code, 1))
	}
}, CLEANUP_EVERY_MS)
httpServer.listen(PORT, () => console.log(`Attrition server on http://localhost:${PORT}`))
