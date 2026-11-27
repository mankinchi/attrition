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
	const listRef = useRef<HTMLOListElement>(null)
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
		const list = listRef.current
		if (list) list.scrollTop = list.scrollHeight
	}, [lastLineId])

	return (
		<section className="flex min-h-0 flex-1 flex-col gap-2 rounded-md border border-line bg-panel p-3">
			<h2 className="font-display text-sm text-ash">Battle log</h2>
			<ol ref={listRef} className="flex h-64 flex-col gap-1 overflow-y-auto text-xs leading-relaxed">
				{lines.map((line) => (
					<li key={line.id} className={line.text.startsWith('—') ? 'pt-1 text-ash' : ''}>
						{line.text}
					</li>
				))}
			</ol>
		</section>
	)
}

export const Table = ({ snapshot, view, connection }: TableProps) => {
	const [selected, setSelected] = useState<number[]>([])
	const [selectedPlayUid, setSelectedPlayUid] = useState<string | null>(null)
	const [inspected, setInspected] = useState<string | null>(null)
	const [draggingUid, setDraggingUid] = useState<string | null>(null)
	const dragFrame = useRef(0)
	const pending = view.pending
	const laneNames = getLaneNames(view)

	useEffect(() => {
		setSelected([])
		setSelectedPlayUid(null)
		setDraggingUid(null)
	}, [snapshot.promptId])

	const myPending = pending?.forViewer ? pending : null
	const isPlayChoice = Boolean(myPending?.options.some((option) => option.kind === 'play'))
	const playUids = new Set(myPending?.options.flatMap((option) => (option.kind === 'play' ? [option.uid] : [])) ?? [])
	const activePlayUid = isPlayChoice ? (draggingUid ?? selectedPlayUid) : null
	const hand = view.players[view.viewer]?.hand ?? []

	const targets = useMemo(() => {
		const map = new Map<string, number>()
		myPending?.options.forEach((option, index) => {
			const key = getCardKeyForOption(option)
			if (key) map.set(key, index)
		})
		return map
	}, [myPending])

	const getDropZonesForLane = (lane: number): DropZones | null => {
		if (!myPending || !isPlayChoice) return null
		const findPlay = (faceUp: boolean) => {
			if (!activePlayUid) return undefined
			const index = myPending.options.findIndex(
				(option) =>
					option.kind === 'play' && option.uid === activePlayUid && option.lane === lane && option.faceUp === faceUp,
			)
			return index === -1 ? undefined : index
		}
		return { faceUp: findPlay(true), faceDown: findPlay(false) }
	}

	const getLaneOptionIndex = (lane: number) => {
		const index = myPending?.options.findIndex((option) => option.kind === 'lane' && option.lane === lane) ?? -1
		return index === -1 ? undefined : index
	}

	const highlightedLanes = new Set<number>()
	myPending?.options.forEach((option) => {
		if (option.kind === 'lane') highlightedLanes.add(option.lane)
		if (option.kind === 'play' && option.uid === activePlayUid) highlightedLanes.add(option.lane)
	})

	const submit = (picks: number[]) => {
		connection.sendMove(picks)
		setSelected([])
		setSelectedPlayUid(null)
	}

	const toggle = (index: number) => {
		if (!myPending) return
		if (myPending.min === 1 && myPending.max === 1) {
			submit([index])
			return
		}
		setSelected((current) =>
			current.includes(index)
				? current.filter((entry) => entry !== index)
				: current.length < myPending.max
					? [...current, index]
					: current,
		)
	}

	const inspectCard = (defId: string | null) => {
		if (defId) setInspected(defId)
	}
	const selectPlayCard = (uid: string) => setSelectedPlayUid((current) => (current === uid ? null : uid))
	const winner = view.winner
	const opponentName = snapshot.seats[view.opponent]?.name ?? 'your opponent'

	return (
		<div className="grid min-h-screen lg:h-screen lg:grid-cols-[minmax(0,1fr)_24rem]">
			<main className="flex min-w-0 flex-col gap-3 p-3 lg:overflow-y-auto">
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
								laneOptionIndex={getLaneOptionIndex(lane)}
								dropZones={getDropZonesForLane(lane)}
								onPick={toggle}
								onInspect={inspectCard}
							/>
						))}
					</div>
				</div>
				<PlayerBar snapshot={snapshot} view={view} side={view.viewer} />
			</main>

			<aside className="flex min-h-0 flex-col gap-3 border-line bg-ink/40 p-3 lg:overflow-y-auto lg:border-l">
				{pending && winner === null && (
					<PromptBar
						view={view}
						pending={pending}
						laneNames={laneNames}
						selected={selected}
						activePlayUid={activePlayUid}
						waitingFor={opponentName}
						onToggle={toggle}
						onSubmit={submit}
						onSelectPlayCard={selectPlayCard}
					/>
				)}
				{connection.error && <p className="text-sm text-blood">{connection.error}</p>}
				<section className="flex flex-col gap-2" aria-label="Your hand">
					<h2 className="font-display text-sm text-ash">Your hand · {hand.length}</h2>
					<div className="grid grid-cols-2 justify-items-center gap-2">
						{hand.map((card) => {
							const optionIndex = targets.get(card.uid)
							const playable = playUids.has(card.uid)
							const onClick = playable
								? () => selectPlayCard(card.uid)
								: optionIndex === undefined
									? undefined
									: () => toggle(optionIndex)
							return (
								<Card
									key={card.uid}
									defId={card.defId}
									faceUp
									targetable={optionIndex !== undefined || (playable && !activePlayUid)}
									selected={card.uid === activePlayUid || (optionIndex !== undefined && selected.includes(optionIndex))}
									draggable={playable}
									onDragStart={(event) => {
										event.dataTransfer.setData('text/plain', card.uid)
										event.dataTransfer.effectAllowed = 'move'
										dragFrame.current = requestAnimationFrame(() => setDraggingUid(card.uid))
									}}
									onDragEnd={() => {
										cancelAnimationFrame(dragFrame.current)
										setDraggingUid(null)
									}}
									onClick={onClick}
									onInspect={inspectCard}
								/>
							)
						})}
					</div>
				</section>
				<section
					className="flex min-h-64 justify-center rounded-md border border-line bg-panel p-3"
					aria-label="Card detail"
				>
					{inspected ? (
						<Card defId={inspected} faceUp size="lg" />
					) : (
						<p className="self-center text-center text-xs text-ash">Point at a card to read it here.</p>
					)}
				</section>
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
