import { motion } from 'motion/react'
import { type CSSProperties, useState } from 'react'
import { createPortal } from 'react-dom'
import type { View } from '../prompts.ts'
import { Card } from './Card.tsx'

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

const FaceDownCover = () => (
	<div className="absolute inset-x-0 top-8 bottom-0 flex items-center justify-center bg-face-down">
		<span className="rounded-sm border border-line bg-ink px-2 py-0.5 text-xs font-semibold">Face-down</span>
	</div>
)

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
	const [hoveredUid, setHoveredUid] = useState<string | null>(null)
	const [dragging, setDragging] = useState<{ uid: string; defId: string; point: Point } | null>(null)

	return (
		<section
			className="flex min-h-0 justify-center px-2 pt-4 @container lg:flex-1 lg:flex-col lg:justify-start lg:px-0 lg:pt-0 lg:[container-type:size]"
			aria-label={`Your hand, ${cards.length} cards`}
		>
			<div
				className="flex hand-fan lg:flex-col lg:items-center"
				style={{ '--hand-count': cards.length } as CSSProperties}
			>
				{cards.map((card, index) => {
					if (!card.defId) return null
					const defId = card.defId
					const playable = playUids.has(card.uid)
					const optionIndex = targets.get(card.uid)
					const flipped = flippedUids.has(card.uid)
					const isRaised = card.uid === activeUid || card.uid === hoveredUid
					const press = () => {
						if (playable) onSelect(card.uid)
						else if (optionIndex !== undefined) onPick(optionIndex)
					}
					return (
						<motion.div
							key={card.uid}
							className={`relative touch-none ${dragging?.uid === card.uid ? 'opacity-40' : ''}`}
							style={{ zIndex: isRaised ? 40 : index }}
							animate={{ y: isRaised ? -8 : 0, x: card.uid === activeUid ? -12 : 0 }}
							transition={{ type: 'spring', stiffness: 420, damping: 32 }}
							onHoverStart={() => setHoveredUid(card.uid)}
							onHoverEnd={() => setHoveredUid((current) => (current === card.uid ? null : current))}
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
							<Card
								defId={defId}
								selected={card.uid === activeUid || (optionIndex !== undefined && selected.includes(optionIndex))}
								targetable={(playable && !activeUid) || optionIndex !== undefined}
								dimmed={playUids.size > 0 && !playable}
							>
								{flipped && <FaceDownCover />}
								{playable && (
									<button
										type="button"
										onClick={() => onFlip(card.uid)}
										aria-pressed={flipped}
										className={`absolute top-1 right-1 rounded-sm border px-1.5 py-0.5 text-[10px] font-semibold ${flipped ? 'border-bone bg-bone text-ink' : 'border-line bg-ink/90 text-ash hover:border-ember hover:text-bone'}`}
									>
										{flipped ? 'Face-down ✓' : 'Face-down'}
									</button>
								)}
							</Card>
						</motion.div>
					)
				})}
			</div>
			{dragging &&
				createPortal(
					<div
						className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-6 rotate-2 opacity-95"
						style={{ left: toClientPoint(dragging.point).x, top: toClientPoint(dragging.point).y }}
					>
						<Card defId={dragging.defId}>{flippedUids.has(dragging.uid) && <FaceDownCover />}</Card>
					</div>,
					document.body,
				)}
		</section>
	)
}
