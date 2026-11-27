import type { PlayerId } from '@attrition/engine'
import type { Snapshot } from '@attrition/server/protocol'
import { useEffect, useMemo, useRef, useState } from 'react'
import { getBattlefieldInfo, getSpeciesName, getSubfactionName, SPECIES_COLOR } from '../cards.ts'
import type { ConnectionApi } from '../connection.ts'
import { formatLogEntry } from '../events.ts'
import { getLaneNames, type OptionView, type View } from '../prompts.ts'
import { Card } from './Card.tsx'
import { type DropZones, Lane } from './Lane.tsx'
import { PromptBar } from './PromptBar.tsx'

type TableProps = { snapshot: Snapshot; view: View; connection: ConnectionApi }

const getCardKeyForOption = (option: OptionView) => {
	if (option.kind === 'card') return option.uid
	if (option.kind === 'hiddenCard') return `hidden:${option.side}:${option.lane}:${option.index}`
	return null
}

const PlayerBar = ({ snapshot, view, side }: { snapshot: Snapshot; view: View; side: PlayerId }) => {
	const player = view.players[side]
	const seat = snapshot.seats[side]
	if (!player) return null
	return (
		<div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border border-line bg-panel px-3 py-2 text-sm">
			<span className="font-display text-base">
				{seat?.name ?? 'Opponent'}
				{side === view.viewer ? ' (you)' : ''}
			</span>
			{seat && !seat.connected && <span className="text-xs text-blood">disconnected</span>}
			<span className="text-ash">
				Marks <span className="font-display text-bone">{player.marks.filter(Boolean).length}/3</span>
			</span>
			<span className="text-ash">Hand {player.handCount}</span>
			<span className="text-ash">Deck {player.deckCount}</span>
			<span className="text-ash">Scrap {player.scrap.length}</span>
			<span className="flex flex-wrap gap-1.5">
				{player.species.map((species) => (
					<span key={species} className="text-xs" style={{ color: SPECIES_COLOR[species] }}>
						{getSpeciesName(species).replace('The ', '')}
						{player.subfactions[species] ? ` · ${getSubfactionName(player.subfactions[species] ?? '')}` : ''}
					</span>
				))}
			</span>
		</div>
	)
}

const EventLog = ({ snapshot, view, connection }: TableProps) => {
	const endRef = useRef<HTMLLIElement>(null)
	const context = {
		viewer: view.viewer,
		names: snapshot.seats.map((seat) => seat?.name ?? 'Opponent'),
		laneNames: view.lanes.map((lane) => getBattlefieldInfo(lane.battlefield ?? '').name),
		known: connection.knownCards,
	}
	const lines = connection.log.flatMap((entry) => {
		const text = formatLogEntry(entry, context)
		return text ? [{ id: entry.id, text }] : []
	})
	const lastLineId = lines.at(-1)?.id
	useEffect(() => {
		endRef.current?.scrollIntoView({ block: 'nearest' })
	}, [lastLineId])

	return (
		<section className="flex min-h-0 flex-1 flex-col gap-2 rounded-md border border-line bg-panel p-3">
			<h2 className="font-display text-sm text-ash">Battle log</h2>
			<ol className="flex min-h-40 flex-1 flex-col gap-1 overflow-y-auto text-xs leading-relaxed">
				{lines.map((line) => (
					<li key={line.id} className={line.text.startsWith('—') ? 'pt-1 text-ash' : ''}>
						{line.text}
					</li>
				))}
				<li ref={endRef} />
			</ol>
		</section>
	)
}

export const Table = ({ snapshot, view, connection }: TableProps) => {
	const [selected, setSelected] = useState<number[]>([])
	const [selectedHandUid, setSelectedHandUid] = useState<string | null>(null)
	const [inspected, setInspected] = useState<string | null>(null)
	const [draggingUid, setDraggingUid] = useState<string | null>(null)
	const pending = view.pending
	const laneNames = getLaneNames(view)

	useEffect(() => {
		setSelected([])
		setSelectedHandUid(null)
	}, [snapshot.promptId])

	const isMainAction = pending?.forViewer && pending.prompt === 'mainAction'

	const targets = useMemo(() => {
		const map = new Map<string, number>()
		if (!pending?.forViewer || isMainAction) return map
		pending.options.forEach((option, index) => {
			const key = getCardKeyForOption(option)
			if (key) map.set(key, index)
		})
		return map
	}, [pending, isMainAction])

	const activeHandUid = isMainAction ? (draggingUid ?? selectedHandUid) : null
	const getDropZonesForLane = (lane: number): DropZones | null => {
		if (!pending || !isMainAction) return null
		const findPlay = (faceUp: boolean) => {
			const index = pending.options.findIndex(
				(option) =>
					option.kind === 'play' && option.uid === activeHandUid && option.lane === lane && option.faceUp === faceUp,
			)
			return index === -1 ? undefined : index
		}
		return { faceUp: findPlay(true), faceDown: findPlay(false) }
	}

	const highlightedLanes = new Set<number>()
	pending?.options.forEach((option) => {
		if (!pending.forViewer) return
		if (option.kind === 'lane') highlightedLanes.add(option.lane)
		if (option.kind === 'play' && option.uid === activeHandUid) highlightedLanes.add(option.lane)
	})

	const submit = (picks: number[]) => {
		connection.sendMove(picks)
		setSelected([])
		setSelectedHandUid(null)
	}

	const toggle = (index: number) => {
		if (!pending) return
		if (pending.min === 1 && pending.max === 1) {
			submit([index])
			return
		}
		setSelected((current) =>
			current.includes(index)
				? current.filter((entry) => entry !== index)
				: current.length < pending.max
					? [...current, index]
					: current,
		)
	}

	const hand = view.players[view.viewer]?.hand ?? []
	const winner = view.winner
	const opponentName = snapshot.seats[view.opponent]?.name ?? 'your opponent'

	return (
		<div className="grid min-h-screen gap-4 p-3 lg:grid-cols-[minmax(0,1fr)_20rem]">
			<main className="flex min-w-0 flex-col gap-3">
				<PlayerBar snapshot={snapshot} view={view} side={view.opponent} />
				<div className="overflow-x-auto">
					<div className="grid min-w-150 grid-cols-3 gap-3">
						{view.lanes.map((_lane, lane) => (
							<Lane
								key={lane}
								view={view}
								lane={lane}
								laneName={laneNames[lane] ?? ''}
								targets={targets}
								selected={selected}
								highlighted={highlightedLanes.has(lane)}
								dropZones={getDropZonesForLane(lane)}
								onPick={toggle}
								onInspect={setInspected}
							/>
						))}
					</div>
				</div>
				<PlayerBar snapshot={snapshot} view={view} side={view.viewer} />
				{pending && winner === null && (
					<PromptBar
						pending={pending}
						laneNames={laneNames}
						selected={selected}
						selectedHandUid={selectedHandUid}
						waitingFor={opponentName}
						onToggle={toggle}
						onSubmit={submit}
					/>
				)}
				{connection.error && <p className="text-sm text-blood">{connection.error}</p>}
				<div className="flex flex-wrap justify-center gap-2" aria-label="Your hand">
					{hand.map((card) => {
						const optionIndex = targets.get(card.uid)
						const onClick = isMainAction
							? () => setSelectedHandUid(card.uid === selectedHandUid ? null : card.uid)
							: optionIndex === undefined
								? undefined
								: () => toggle(optionIndex)
						return (
							<Card
								key={card.uid}
								defId={card.defId}
								faceUp
								targetable={optionIndex !== undefined}
								selected={card.uid === activeHandUid || (optionIndex !== undefined && selected.includes(optionIndex))}
								draggable={Boolean(isMainAction)}
								onDragStart={(event) => {
									event.dataTransfer.setData('text/plain', card.uid)
									event.dataTransfer.effectAllowed = 'move'
									setDraggingUid(card.uid)
								}}
								onDragEnd={() => setDraggingUid(null)}
								onClick={onClick}
								onInspect={setInspected}
							/>
						)
					})}
				</div>
			</main>

			<aside className="flex flex-col gap-3 lg:sticky lg:top-3 lg:h-[calc(100vh-1.5rem)]">
				<div className="flex min-h-64 items-start justify-center rounded-md border border-line bg-panel p-3">
					{inspected ? (
						<Card defId={inspected} faceUp size="lg" />
					) : (
						<p className="self-center text-center text-xs text-ash">Point at a card to read it here.</p>
					)}
				</div>
				<EventLog snapshot={snapshot} view={view} connection={connection} />
			</aside>

			{winner !== null && (
				<div className="fixed inset-0 z-10 flex items-center justify-center bg-ink/80 p-4">
					<div className="flex flex-col items-center gap-4 rounded-lg border border-ember bg-panel px-8 py-6 text-center">
						<h2 className="font-display text-3xl">
							{winner === 'draw' ? 'Stalemate' : winner === view.viewer ? 'Victory' : 'Defeat'}
						</h2>
						<p className="text-ash">
							{winner === 'draw'
								? 'The turn limit ended the war.'
								: winner === view.viewer
									? 'All three lanes are yours.'
									: `${opponentName} holds all three lanes.`}
						</p>
						<button
							type="button"
							className="rounded-md bg-ember px-4 py-2 font-semibold text-ink"
							onClick={connection.leaveRoom}
						>
							Back to the lobby
						</button>
					</div>
				</div>
			)}
		</div>
	)
}
