import type { SetupMode } from '@attrition/engine'
import type {
	AckResult,
	ClientToServer,
	Difficulty,
	Joined,
	ServerToClient,
	Snapshot,
} from '@attrition/server/protocol'
import { useCallback, useEffect, useRef, useState } from 'react'
import { io, type Socket } from 'socket.io-client'

type Connection = Socket<ServerToClient, ClientToServer>

const SEAT_KEY = 'attrition-seat'
const LOG_LIMIT = 300

export type LogEntry = Snapshot['events'][number] & { id: number }

const readSavedSeat = () => {
	try {
		const raw = localStorage.getItem(SEAT_KEY)
		return raw ? (JSON.parse(raw) as Joined) : null
	} catch {
		return null
	}
}

const saveSeat = (joined: Joined | null) => {
	try {
		if (joined) localStorage.setItem(SEAT_KEY, JSON.stringify(joined))
		else localStorage.removeItem(SEAT_KEY)
	} catch {
		// storage is unavailable in some private windows
	}
}

const collectKnownCards = (snapshot: Snapshot, known: Map<string, string>) => {
	const remember = (entry: { uid?: string; defId?: string } | null | undefined) => {
		if (entry?.uid && entry.defId) known.set(entry.uid, entry.defId)
	}
	for (const player of snapshot.view?.players ?? []) {
		player.hand?.forEach(remember)
		player.scrap.forEach(remember)
	}
	for (const lane of snapshot.view?.lanes ?? []) for (const stack of lane.stacks) stack.forEach(remember)
	for (const option of snapshot.view?.pending?.options ?? []) if ('uid' in option) remember(option)
	for (const event of snapshot.events) {
		const data = event.data ?? {}
		remember(data.card as { uid?: string; defId?: string })
		for (const card of (data.cards as { uid?: string; defId?: string }[] | undefined) ?? []) remember(card)
		if (typeof data.uid === 'string' && typeof data.defId === 'string') known.set(data.uid, data.defId)
	}
}

export const useConnection = () => {
	const socketRef = useRef<Connection | null>(null)
	const knownCards = useRef(new Map<string, string>())
	const nextLogId = useRef(0)
	const promptIdRef = useRef(0)
	const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
	const [log, setLog] = useState<LogEntry[]>([])
	const [error, setError] = useState<string | null>(null)
	const [connected, setConnected] = useState(false)
	const [moveInFlight, setMoveInFlight] = useState(false)

	const resetGame = () => {
		knownCards.current.clear()
		setSnapshot(null)
		setLog([])
		setMoveInFlight(false)
	}

	useEffect(() => {
		const socket: Connection = io()
		socketRef.current = socket
		socket.on('connect', () => {
			setConnected(true)
			const saved = readSavedSeat()
			if (!saved) return
			socket.emit('room:resume', { code: saved.code, token: saved.token }, (result) => {
				if (result.ok) return
				saveSeat(null)
				resetGame()
				setError(result.error)
			})
		})
		socket.on('disconnect', () => setConnected(false))
		socket.on('game:update', (next) => {
			collectKnownCards(next, knownCards.current)
			promptIdRef.current = next.promptId
			setSnapshot(next)
			setMoveInFlight(false)
			const entries = next.events.map((event) => ({ ...event, id: nextLogId.current++ }))
			if (next.replaceLog) setLog(entries.slice(-LOG_LIMIT))
			else if (entries.length > 0) setLog((previous) => [...previous, ...entries].slice(-LOG_LIMIT))
		})
		return () => {
			socket.disconnect()
		}
	}, [])

	const handleJoined = (result: AckResult<Joined>) => {
		if (result.ok) {
			saveSeat(result.value)
			setError(null)
		} else {
			setError(result.error)
		}
	}

	const createRoom = useCallback((name: string, difficulty: Difficulty | null, setup: SetupMode) => {
		resetGame()
		socketRef.current?.emit('room:create', { name, difficulty, setup }, handleJoined)
	}, [])

	const joinRoom = useCallback((code: string, name: string) => {
		resetGame()
		socketRef.current?.emit('room:join', { code, name }, handleJoined)
	}, [])

	const sendMove = useCallback(
		(picks: number[]) => {
			if (moveInFlight) return
			setMoveInFlight(true)
			socketRef.current?.emit('game:move', { picks, promptId: promptIdRef.current }, (result) => {
				if (result.ok) return
				setMoveInFlight(false)
				setError(result.error)
			})
		},
		[moveInFlight],
	)

	const leaveRoom = useCallback(() => {
		socketRef.current?.emit('room:leave', {}, () => {})
		saveSeat(null)
		resetGame()
	}, [])

	return {
		snapshot,
		log,
		error,
		connected,
		moveInFlight,
		knownCards: knownCards.current,
		createRoom,
		joinRoom,
		sendMove,
		leaveRoom,
	}
}

export type ConnectionApi = ReturnType<typeof useConnection>
