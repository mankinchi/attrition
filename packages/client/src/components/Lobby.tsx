import type { SetupMode } from '@attrition/engine'
import { CODE_LENGTH, type Difficulty, NAME_LIMIT } from '@attrition/server/protocol'
import { useState } from 'react'
import type { ConnectionApi } from '../connection.ts'
import { HowToPlay } from './HowToPlay.tsx'

const DIFFICULTIES: { id: Difficulty; label: string; hint: string }[] = [
	{ id: 'easy', label: 'Easy', hint: 'Plays the best move it sees right now' },
	{ id: 'normal', label: 'Normal', hint: 'Weights tuned by thousands of games' },
	{ id: 'hard', label: 'Hard', hint: 'Searches ahead; thinks for about a second' },
]

const SETUPS: { id: SetupMode; label: string; hint: string }[] = [
	{ id: 'draft', label: 'Draft', hint: 'Take turns drafting species, then choose sub-factions' },
	{ id: 'randomSpecies', label: 'Random species', hint: 'Species are dealt at random; you still choose sub-factions' },
	{ id: 'randomAll', label: 'Random all', hint: 'Species and sub-factions are dealt at random' },
]

const BUTTON = 'rounded-md px-4 py-2 font-semibold transition disabled:opacity-40'

export const Lobby = ({ connection }: { connection: ConnectionApi }) => {
	const [name, setName] = useState('')
	const [code, setCode] = useState('')
	const [difficulty, setDifficulty] = useState<Difficulty>('normal')
	const [setup, setSetup] = useState<SetupMode>('draft')
	const [isHowToPlayOpen, setHowToPlayOpen] = useState(false)

	return (
		<main className="mx-auto flex w-full flex-col gap-8 px-4 py-12 sm:w-128">
			<header className="flex flex-col items-center gap-2 text-center">
				<h1 className="font-display text-5xl font-bold tracking-widest text-bone">ATTRITION</h1>
				<p className="text-ash">Three battlefields. One dying world. Hold the line.</p>
				<button
					type="button"
					className="text-sm text-ember underline-offset-4 hover:underline"
					onClick={() => setHowToPlayOpen(true)}
				>
					How to play
				</button>
			</header>

			<label className="flex flex-col gap-1">
				<span className="text-sm text-ash">Your name</span>
				<input
					id="player-name"
					value={name}
					onChange={(event) => setName(event.target.value)}
					maxLength={NAME_LIMIT}
					placeholder="Commander"
					className="rounded-md border border-line bg-panel px-3 py-2 outline-none focus:border-ember"
				/>
			</label>

			<div className="flex flex-col gap-1">
				<span className="text-sm text-ash">Species setup</span>
				<div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Species setup">
					{SETUPS.map((option) => (
						<button
							key={option.id}
							type="button"
							role="radio"
							aria-checked={setup === option.id}
							onClick={() => setSetup(option.id)}
							className={`rounded-md border px-2 py-2 text-sm ${setup === option.id ? 'border-ember text-ember' : 'border-line text-ash'}`}
						>
							{option.label}
						</button>
					))}
				</div>
				<p className="text-xs text-ash">{SETUPS.find((option) => option.id === setup)?.hint}</p>
			</div>

			<section className="flex flex-col gap-3 rounded-lg border border-line bg-panel p-5">
				<h2 className="font-display text-lg">Play a friend</h2>
				<button
					type="button"
					className={`${BUTTON} bg-ember text-ink hover:brightness-110`}
					disabled={!connection.connected}
					onClick={() => connection.createRoom(name, null, setup)}
				>
					Create a room
				</button>
				<div className="flex gap-2">
					<input
						id="room-code"
						value={code}
						onChange={(event) => setCode(event.target.value.toUpperCase())}
						maxLength={CODE_LENGTH}
						placeholder="Room code"
						className="min-w-0 flex-1 rounded-md border border-line bg-ink px-3 py-2 font-display tracking-widest uppercase outline-none focus:border-ember"
					/>
					<button
						type="button"
						className={`${BUTTON} border border-ember text-ember hover:bg-ember/10`}
						disabled={!connection.connected || code.trim().length !== CODE_LENGTH}
						onClick={() => connection.joinRoom(code, name)}
					>
						Join
					</button>
				</div>
			</section>

			<section className="flex flex-col gap-3 rounded-lg border border-line bg-panel p-5">
				<h2 className="font-display text-lg">Play the AI</h2>
				<div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Difficulty">
					{DIFFICULTIES.map((option) => (
						<button
							key={option.id}
							type="button"
							role="radio"
							aria-checked={difficulty === option.id}
							onClick={() => setDifficulty(option.id)}
							className={`rounded-md border px-2 py-2 text-sm ${difficulty === option.id ? 'border-ember text-ember' : 'border-line text-ash'}`}
						>
							{option.label}
						</button>
					))}
				</div>
				<p className="text-xs text-ash">{DIFFICULTIES.find((option) => option.id === difficulty)?.hint}</p>
				<button
					type="button"
					className={`${BUTTON} bg-bone text-ink hover:brightness-110`}
					disabled={!connection.connected}
					onClick={() => connection.createRoom(name, difficulty, setup)}
				>
					Start a game against the AI
				</button>
			</section>

			{!connection.connected && <p className="text-center text-sm text-ash">Connecting to the server…</p>}
			{connection.error && <p className="text-center text-sm text-blood">{connection.error}</p>}
			{isHowToPlayOpen && <HowToPlay onClose={() => setHowToPlayOpen(false)} />}
		</main>
	)
}

export const WaitingRoom = ({ code, onLeave }: { code: string; onLeave: () => void }) => {
	const [copied, setCopied] = useState(false)
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(code)
			setCopied(true)
		} catch {
			setCopied(false)
		}
	}

	return (
		<main className="flex flex-col items-center gap-6 px-4 py-20 text-center">
			<h1 className="font-display text-2xl">Waiting for your opponent</h1>
			<p className="text-ash">Send them this room code. They enter it under Play a friend.</p>
			<div className="font-display text-6xl font-bold tracking-[0.3em] text-ember select-all">{code}</div>
			<div className="flex gap-3">
				<button type="button" className={`${BUTTON} border border-line hover:border-ember`} onClick={copy}>
					{copied ? 'Copied' : 'Copy code'}
				</button>
				<button type="button" className={`${BUTTON} text-ash hover:text-bone`} onClick={onLeave}>
					Leave
				</button>
			</div>
		</main>
	)
}
