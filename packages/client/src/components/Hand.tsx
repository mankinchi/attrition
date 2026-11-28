import { motion } from 'motion/react'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import type { View } from '../prompts.ts'
import { BoardCard } from './Card.tsx'

type HandCard = NonNullable<View['players'][number]['hand']>[number]

type HandProps = {
	cards: HandCard[]
	playUids: Set<string>
	targets: Map<string, number>
	selected: number[]
	activeUid: string | null
	flippedUids: Set<string>
	onSelect: (uid: string) => void
	onFlip: (uid: string) => void
	onPick: (optionIndex: number) => void
	onDrag: (uid: string, lane: number | null) => void
	onDrop: (uid: string, lane: number | null) => void
}

type Point = { x: number; y: number }

const toClientPoint = (point: Point) => ({ x: point.x - window.scrollX, y: point.y - window.scrollY })

const findLaneAt = (point: Point) => {
	const { x, y } = toClientPoint(point)
	const lane = document
		.elementsFromPoint(x, y)
		.find((element): element is HTMLElement => element instanceof HTMLElement && element.dataset.lane !== undefined)
	return lane ? Number(lane.dataset.lane) : null
}

export const Hand = ({
	cards,
	playUids,
	targets,
	selected,
	activeUid,
	flippedUids,
	onSelect,
	onFlip,
	onPick,
	onDrag,
	onDrop,
}: HandProps) => {
	const [dragging, setDragging] = useState<{ uid: string; defId: string; point: Point } | null>(null)

	return (
		<section
			className="flex min-h-0 gap-2 overflow-x-auto p-2 lg:flex-1 lg:flex-col lg:overflow-x-visible lg:overflow-y-auto lg:p-0"
			aria-label={`Your hand, ${cards.length} cards`}
		>
			{cards.map((card) => {
				if (!card.defId) return null
				const defId = card.defId
				const playable = playUids.has(card.uid)
				const optionIndex = targets.get(card.uid)
				const flipped = flippedUids.has(card.uid)
				const press = () => {
					if (playable) onSelect(card.uid)
					else if (optionIndex !== undefined) onPick(optionIndex)
				}
				return (
					<motion.div
						key={card.uid}
						className={`relative w-40 shrink-0 touch-pan-x lg:w-full lg:touch-none ${dragging?.uid === card.uid ? 'opacity-40' : ''}`}
						animate={{ x: card.uid === activeUid ? -12 : 0 }}
						onPanStart={(_event, info) => playable && setDragging({ uid: card.uid, defId, point: info.point })}
						onPan={(_event, info) => {
							if (!playable) return
							setDragging({ uid: card.uid, defId, point: info.point })
							onDrag(card.uid, findLaneAt(info.point))
						}}
						onPanEnd={(_event, info) => {
							if (!playable) return
							setDragging(null)
							onDrop(card.uid, findLaneAt(info.point))
						}}
						onTap={(event) => {
							if (event.target instanceof Element && event.target.closest('button')) return
							press()
						}}
						onContextMenu={(event) => {
							if (!playable) return
							event.preventDefault()
							onFlip(card.uid)
						}}
						tabIndex={playable || optionIndex !== undefined ? 0 : -1}
						onKeyDown={(event) => {
							if (event.key === ' ') {
								event.preventDefault()
								press()
							}
							const hasModifier = event.ctrlKey || event.metaKey || event.altKey
							if (playable && !hasModifier && event.key.toLowerCase() === 'f') onFlip(card.uid)
						}}
					>
						<BoardCard
							defId={defId}
							faceUp
							covered={false}
							wide
							selected={card.uid === activeUid || (optionIndex !== undefined && selected.includes(optionIndex))}
							targetable={(playable && !activeUid) || optionIndex !== undefined}
							dimmed={playUids.size > 0 && !playable}
						>
							{playable && (
								<button
									type="button"
									onClick={() => onFlip(card.uid)}
									aria-pressed={flipped}
									className={`absolute top-0.5 right-0.5 rounded-sm border px-1.5 py-0.5 text-[10px] font-semibold ${flipped ? 'border-bone bg-bone text-ink' : 'border-line bg-ink/90 text-ash hover:border-ember hover:text-bone'}`}
								>
									{flipped ? 'Face-down ✓' : 'Face-down'}
								</button>
							)}
						</BoardCard>
					</motion.div>
				)
			})}
			{dragging &&
				createPortal(
					<div
						className="pointer-events-none fixed z-50 w-56 -translate-x-1/2 -translate-y-4 rotate-2 opacity-95"
						style={{ left: toClientPoint(dragging.point).x, top: toClientPoint(dragging.point).y }}
					>
						<BoardCard defId={dragging.defId} faceUp={!flippedUids.has(dragging.uid)} covered={false} wide />
					</div>,
					document.body,
				)}
		</section>
	)
}
