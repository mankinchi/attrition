import type { getEventsForViewer, getView, PlayerId, SetupMode } from '@attrition/engine'

export const NAME_LIMIT = 24
export const CODE_LENGTH = 5

export type Difficulty = 'easy' | 'normal' | 'hard'

export type Snapshot = {
	code: string
	seat: PlayerId
	seats: ({ name: string; connected: boolean; isBot: boolean } | null)[]
	view: ReturnType<typeof getView> | null
	events: ReturnType<typeof getEventsForViewer>
	/** Changes with every game state; a move must echo the one it answers. */
	promptId: number
	/** True when `events` is the room's recent history rather than new events. */
	replaceLog: boolean
}

export type Joined = { code: string; seat: PlayerId; token: string }

export type AckResult<T> = { ok: true; value: T } | { ok: false; error: string }

type Ack<T> = (result: AckResult<T>) => void

export type ClientToServer = {
	'room:create': (request: { name: string; difficulty: Difficulty | null; setup: SetupMode }, ack: Ack<Joined>) => void
	'room:join': (request: { code: string; name: string }, ack: Ack<Joined>) => void
	'room:resume': (request: { code: string; token: string }, ack: Ack<Joined>) => void
	'room:leave': (request: Record<string, never>, ack: Ack<null>) => void
	'game:move': (request: { picks: number[]; promptId: number }, ack: Ack<null>) => void
}

export type ServerToClient = {
	'game:update': (snapshot: Snapshot) => void
}
