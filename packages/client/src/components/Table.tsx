import type { PlayerId } from '@attrition/engine'
import type { Snapshot } from '@attrition/server/protocol'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { getBattlefieldInfo, getCardInfo, getSpeciesName, getSubfactionName, SPECIES_COLOR } from '../cards.ts'
import type { ConnectionApi } from '../connection.ts'
import { formatLogEntry } from '../events.ts'
import type { OptionView, View } from '../prompts.ts'
import { Card, CardBack } from './Card.tsx'
import { Modal } from './Modal.tsx'
import { CardDetail } from './CardDetail.tsx'
import { Hand } from './Hand.tsx'
import { Lane, type PlayPreview } from './Lane.tsx'
import { PromptBar } from './PromptBar.tsx'

type TableProps = { snapshot: Snapshot; view: View; connection: ConnectionApi }

const getCardKeyForOption = (option: OptionView) => {
	if (option.kind === 'card') return option.uid
	if (option.kind === 'hiddenCard') return `hidden:${option.side}:${option.lane}:${option.index}`
	return null
}

const PlayerBar = ({
	snapshot,
	view,
	side,
	action,
	onLeave,
}: {
	snapshot: Snapshot
	view: View
	side: PlayerId
	action?: ReactNode
	onLeave?: () => void
}) => {
	const player = view.players[side]
	const seat = snapshot.seats[side]
	if (!player) return null
	const isViewer = side === view.viewer
	const isActive = view.active === side && view.winner === null
	return (
		<div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 text-sm">
			{action}
			<span className={`font-display text-xl font-semibold tracking-wide ${isActive ? 'text-ember' : ''}`}>
				{seat?.name ?? 'Opponent'}
				{isViewer ? ' (you)' : ''}
			</span>
			{isActive && (
				<span className="rounded-sm bg-ember px-2 py-0.5 text-xs font-semibold text-ink" aria-live="polite">
					{isViewer ? 'Your turn' : 'Their turn'}
				</span>
			)}
			{seat && !seat.connected && <span className="text-xs text-blood">disconnected</span>}
			<span className="flex gap-1" aria-label={`${player.marks.filter(Boolean).length} of 3 lanes marked`}>
				{player.marks.map((marked, lane) => (
					<span key={lane} className={marked ? 'text-ember' : 'text-line'}>
						◆
					</span>
				))}
			</span>
			{!isViewer && (
				<span
					className="flex -space-x-4"
					aria-label={`${player.handCount} cards in hand`}
					title={`${player.handCount} cards in hand`}
				>
					{Array.from({ length: player.handCount }, (_card, index) => (
						<CardBack key={index} />
					))}
				</span>
			)}
			<span className="text-ash">Deck {player.deckCount}</span>
			<span className="text-ash">Scrap {player.scrap.length}</span>
			<span className="hidden flex-wrap gap-2 md:flex">
				{player.species.map((species) => (
					<span key={species} className="text-xs" style={{ color: SPECIES_COLOR[species] }}>
						{getSpeciesName(species).replace('The ', '')}
						{player.subfactions[species] ? `: ${getSubfactionName(player.subfactions[species] ?? '')}` : ''}
					</span>
				))}
			</span>
			{onLeave && (
				<button type="button" onClick={onLeave} className="ml-auto text-xs text-ash hover:text-bone">
					Leave game
				</button>
			)}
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
		<section className="flex min-h-0 flex-1 flex-col gap-2" aria-label="Battle log">
			<h2 className="font-display text-base font-semibold tracking-wide text-ash">Battle log</h2>
			<ol ref={listRef} className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto text-xs leading-relaxed">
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
	const [activeUid, setActiveUid] = useState<string | null>(null)
	const [dragTarget, setDragTarget] = useState<{ uid: string; lane: number | null } | null>(null)
	const [flippedUids, setFlippedUids] = useState<Set<string>>(new Set())
	const [detailDefId, setDetailDefId] = useState<string | null>(null)
	const [isHandOpen, setHandOpen] = useState(false)
	const [facingLane, setFacingLane] = useState<number | null>(null)
	const [scoreView, setScoreView] = useState<{ lane: number; side: PlayerId } | null>(null)
	const findLatestLook = () =>
		connection.log.findLast((entry) => entry.kind === 'look' && entry.player === view.viewer && entry.secret?.cards)
	const [seenLookId, setSeenLookId] = useState(() => findLatestLook()?.id ?? -1)
	const latestLook = findLatestLook()
	const pending = view.pending

	useEffect(() => {
		setSelected([])
		setActiveUid(null)
		setDragTarget(null)
		setFlippedUids(new Set())
		setFacingLane(null)
	}, [snapshot.promptId])

	const handUids = new Set((view.players[view.viewer]?.hand ?? []).map((card) => card.uid))
	const isHandPrompt = Boolean(
		pending?.forViewer && pending.options.some((option) => option.kind === 'card' && handUids.has(option.uid)),
	)
	useEffect(() => {
		setHandOpen(isHandPrompt)
	}, [snapshot.promptId, isHandPrompt])

	const myPending = pending?.forViewer ? pending : null
	const isPlayChoice = Boolean(myPending?.options.some((option) => option.kind === 'play'))
	const playUids = new Set(myPending?.options.flatMap((option) => (option.kind === 'play' ? [option.uid] : [])) ?? [])
	const hand = view.players[view.viewer]?.hand ?? []
	const resupplyIndex = myPending?.options.findIndex((option) => option.kind === 'resupply') ?? -1

	const targets = useMemo(() => {
		const map = new Map<string, number>()
		myPending?.options.forEach((option, index) => {
			const key = getCardKeyForOption(option)
			if (key) map.set(key, index)
		})
		return map
	}, [myPending])

	const findPlayIndex = (uid: string, lane: number, faceUp: boolean) => {
		const index =
			myPending?.options.findIndex(
				(option) => option.kind === 'play' && option.uid === uid && option.lane === lane && option.faceUp === faceUp,
			) ?? -1
		return index === -1 ? undefined : index
	}

	const resolvePlay = (uid: string, lane: number): { preview: PlayPreview; index?: number } => {
		const up = flippedUids.has(uid) ? undefined : findPlayIndex(uid, lane, true)
		if (up !== undefined) return { preview: 'up', index: up }
		const down = findPlayIndex(uid, lane, false)
		if (down !== undefined) return { preview: 'down', index: down }
		return { preview: 'blocked' }
	}

	const getDragPreviewForLane = (lane: number) =>
		dragTarget && dragTarget.lane === lane ? resolvePlay(dragTarget.uid, lane).preview : null

	const getPlayChoicesForLane = (lane: number) => {
		if (!isPlayChoice || !activeUid || dragTarget) return null
		const up = flippedUids.has(activeUid) ? undefined : findPlayIndex(activeUid, lane, true)
		const down = findPlayIndex(activeUid, lane, false)
		return up === undefined && down === undefined ? null : { up, down }
	}

	const getLaneOptionIndex = (lane: number) => {
		const index = myPending?.options.findIndex((option) => option.kind === 'lane' && option.lane === lane) ?? -1
		return index === -1 ? undefined : index
	}

	const submit = (picks: number[]) => {
		connection.sendMove(picks)
		setSelected([])
		setActiveUid(null)
	}

	const playIn = (uid: string, lane: number | null) => {
		if (lane === null) return
		const { index } = resolvePlay(uid, lane)
		if (index !== undefined) submit([index])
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

	const flip = (uid: string) =>
		setFlippedUids((current) => {
			const next = new Set(current)
			if (!next.delete(uid)) next.add(uid)
			return next
		})

	const winner = view.winner
	const handProps = {
		cards: hand,
		playUids,
		targets,
		selected,
		activeUid,
		flippedUids,
		onFlip: flip,
		onPick: toggle,
		onOpenDetail: setDetailDefId,
	}
	const opponentName = snapshot.seats[view.opponent]?.name ?? 'your opponent'
	const promptBar = pending && winner === null && (
		<PromptBar
			view={view}
			pending={pending}
			selected={selected}
			activePlayUid={isPlayChoice ? activeUid : null}
			onToggle={toggle}
			onSubmit={submit}
			onSelectPlayCard={(uid) => setActiveUid((current) => (current === uid ? null : uid))}
		/>
	)

	return (
		<div className="flex h-dvh flex-col overflow-hidden lg:grid lg:grid-cols-[minmax(0,1fr)_26rem]">
			<div className="flex min-h-0 flex-1 flex-col">
				<PlayerBar snapshot={snapshot} view={view} side={view.opponent} onLeave={connection.leaveRoom} />
				{promptBar && (
					<div className="pointer-events-none fixed inset-x-0 top-14 z-40 flex justify-center px-2 lg:right-[26rem]">
						<div className="pointer-events-auto">{promptBar}</div>
					</div>
				)}
				<main className="min-h-0 flex-1 overflow-y-auto px-2 md:px-3">
					<div className="grid min-h-full grid-cols-3 grid-rows-[1fr_auto_1fr] gap-x-1.5 gap-y-2 py-2 md:grid-cols-[repeat(3,minmax(0,16rem))] md:justify-center md:gap-x-4">
						{view.lanes.map((_lane, lane) => (
							<Lane
								key={lane}
								view={view}
								lane={lane}
								targets={targets}
								selected={selected}
								laneOptionIndex={getLaneOptionIndex(lane)}
								isWinPrompt={myPending?.prompt === 'winLane'}
								dragPreview={getDragPreviewForLane(lane)}
								canChoosePlay={getPlayChoicesForLane(lane) !== null}
								onChoosePlay={() => setFacingLane(lane)}
								onShowScore={(side) => setScoreView({ lane, side })}
								onPick={toggle}
								onOpenDetail={setDetailDefId}
							/>
						))}
					</div>
				</main>
				<PlayerBar
					snapshot={snapshot}
					view={view}
					side={view.viewer}
					action={
						resupplyIndex !== -1 &&
						winner === null && (
							<button
								type="button"
								onClick={() => submit([resupplyIndex])}
								className="rounded-lg border-2 border-ember bg-panel px-4 py-1.5 font-display text-xl leading-none font-extrabold tracking-wide text-ember hover:bg-ember/15"
							>
								Resupply
							</button>
						)
					}
				/>
			</div>

			<aside className="hidden min-h-0 flex-col gap-3 border-l border-line/60 bg-ink/60 p-3 lg:flex">
				{connection.error && <p className="text-sm text-blood">{connection.error}</p>}
				<EventLog snapshot={snapshot} view={view} connection={connection} />
				<Hand
					{...handProps}
					layout="fan"
					onSelect={(uid) => setActiveUid((current) => (current === uid ? null : uid))}
					onDrag={(uid, lane) =>
						setDragTarget((current) => (current?.uid === uid && current.lane === lane ? current : { uid, lane }))
					}
					onDrop={(uid, lane) => {
						setDragTarget(null)
						playIn(uid, lane)
					}}
				/>
			</aside>

			{winner === null && (
				<button
					type="button"
					onClick={() => setHandOpen(true)}
					className="fixed right-3 bottom-16 z-30 rounded-full border-2 border-ember bg-panel px-4 py-2 font-display text-lg font-extrabold tracking-wide text-ember shadow-xl shadow-black/60 lg:hidden"
				>
					Hand · {hand.length}
				</button>
			)}
			{isHandOpen && winner === null && (
				<div className="fixed inset-x-0 bottom-0 z-40 flex flex-col gap-2 border-t border-line bg-ink/95 p-3 lg:hidden">
					<div className="flex items-center justify-between">
						<h2 className="font-display text-lg font-semibold tracking-wide">Your hand</h2>
						<button type="button" onClick={() => setHandOpen(false)} className="text-sm text-ash hover:text-bone">
							Close
						</button>
					</div>
					<Hand
						{...handProps}
						layout="row"
						onSelect={(uid) => {
							setActiveUid((current) => (current === uid ? null : uid))
							setHandOpen(false)
						}}
					/>
				</div>
			)}

			{detailDefId && <CardDetail defId={detailDefId} onClose={() => setDetailDefId(null)} />}

			{facingLane !== null && activeUid && getPlayChoicesForLane(facingLane) && (
				<Modal
					title={`Play ${getCardInfo(hand.find((card) => card.uid === activeUid)?.defId ?? '').card.name} in ${getBattlefieldInfo(view.lanes[facingLane]?.battlefield ?? '').name}`}
					onClose={() => setFacingLane(null)}
				>
					<div className="grid grid-cols-2 gap-2">
						{(['up', 'down'] as const).map((facing) => {
							const optionIndex = getPlayChoicesForLane(facingLane)?.[facing]
							return (
								<button
									key={facing}
									type="button"
									disabled={optionIndex === undefined}
									onClick={() => optionIndex !== undefined && submit([optionIndex])}
									className="rounded-md bg-ember px-6 py-3 font-display text-xl font-extrabold tracking-wide text-ink hover:brightness-110 disabled:bg-line disabled:text-ash"
								>
									{facing === 'up' ? 'Face-up' : 'Face-down'}
								</button>
							)
						})}
					</div>
				</Modal>
			)}

			{scoreView && (
				<Modal
					title={`${scoreView.side === view.viewer ? 'Your' : 'Their'} score in ${getBattlefieldInfo(view.lanes[scoreView.lane]?.battlefield ?? '').name}`}
					onClose={() => setScoreView(null)}
				>
					<ul className="flex flex-col gap-1 text-sm">
						{(view.lanes[scoreView.lane]?.stacks[scoreView.side] ?? []).map((card, index) => {
							const printed = card.faceUp && card.defId ? getCardInfo(card.defId).card.value : null
							const change = printed === null ? 0 : (card.value ?? 0) - printed
							return (
								<li key={card.uid ?? index} className="flex items-baseline justify-between gap-6">
									<span>
										{card.faceUp && card.defId ? getCardInfo(card.defId).card.name : 'Face-down card'}
										<span className="text-ash">
											{printed === null
												? ' (face-down base)'
												: change === 0
													? ` (printed ${printed})`
													: ` (printed ${printed}, ${change > 0 ? '+' : ''}${change} from effects)`}
										</span>
									</span>
									<span className="font-display text-lg font-extrabold tabular-nums">{card.value ?? 0}</span>
								</li>
							)
						})}
						{(() => {
							const laneView = view.lanes[scoreView.lane]
							const total = laneView?.totals[scoreView.side] ?? 0
							const sum = (laneView?.stacks[scoreView.side] ?? []).reduce((acc, card) => acc + (card.value ?? 0), 0)
							return (
								<>
									{total !== sum && (
										<li className="flex items-baseline justify-between gap-6 text-ash">
											<span>Battlefield-wide bonus</span>
											<span className="font-display text-lg font-extrabold tabular-nums">
												{total - sum > 0 ? '+' : ''}
												{total - sum}
											</span>
										</li>
									)}
									<li className="mt-1 flex items-baseline justify-between gap-6 border-t border-line pt-1 font-semibold">
										<span>Total</span>
										<span className="font-display text-2xl font-extrabold tabular-nums">{total}</span>
									</li>
								</>
							)
						})()}
					</ul>
				</Modal>
			)}

			{latestLook && latestLook.id > seenLookId && (
				<Modal title="You looked at" onClose={() => setSeenLookId(latestLook.id)}>
					<div className="flex flex-wrap justify-center gap-2">
						{((latestLook.secret?.cards ?? []) as { uid?: string; defId?: string }[]).map((card, index) =>
							card.defId ? <Card key={card.uid ?? index} defId={card.defId} /> : null,
						)}
					</div>
				</Modal>
			)}

			{winner !== null && (
				<div className="fixed inset-0 z-40 flex items-center justify-center bg-ink/80 p-4">
					<div className="flex flex-col items-center gap-4 rounded-xl border border-ember bg-panel px-10 py-8 text-center">
						<h2 className="font-display text-5xl font-extrabold tracking-wide">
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
							className="rounded-md bg-ember px-5 py-2 font-semibold text-ink"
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
