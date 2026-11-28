import { motion } from 'motion/react'
import { type CSSProperties, useState } from 'react'
import { createPortal } from 'react-dom'
import type { View } from '../prompts.ts'
import { Card } from './Card.tsx'

type HandCard = NonNullable<View['players'][number]['hand']>[number]

type HandProps = {
	cards: HandCard[]
	layout: 'fan' | 'row'
	playUids: Set<string>
	targets: Map<string, number>
	selected: number[]
	activeUid: string | null
	flippedUids: Set<string>
	onSelect: (uid: string) => void
	onFlip: (uid: string) => void
	onPick: (optionIndex: number) => void
	onOpenDetail: (defId: string) => void
	onDrag?: (uid: string, lane: number | null) => void
	onDrop?: (uid: string, lane: number | null) => void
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

/* oxlint-disable eslint(no-magic-numbers) -- fan geometry in degrees and px */
const getFanTransform = (index: number, count: number) => {
	const offset = index - (count - 1) / 2
	return { rotate: offset * 3, y: Math.abs(offset) ** 1.6 * 4 }
}
/* oxlint-enable eslint(no-magic-numbers) */

export const Hand = ({
	cards,
	layout,
	playUids,
	targets,
	selected,
	activeUid,
	flippedUids,
	onSelect,
	onFlip,
	onPick,
	onOpenDetail,
	onDrag,
	onDrop,
}: HandProps) => {
	const [hoveredUid, setHoveredUid] = useState<string | null>(null)
	const [dragging, setDragging] = useState<{ uid: string; defId: string; point: Point } | null>(null)
	const isFan = layout === 'fan'

	return (
		<section
			className={isFan ? 'relative h-44 shrink-0 @container' : 'overflow-x-auto'}
			aria-label={`Your hand, ${cards.length} cards`}
		>
			<div
				className={isFan ? 'flex hand-fan justify-center' : 'flex gap-2 pt-2 pb-1'}
				style={{ '--hand-count': cards.length, '--hand-gaps': Math.max(1, cards.length - 1) } as CSSProperties}
			>
				{cards.map((card, index) => {
					if (!card.defId) return null
					const defId = card.defId
					const playable = playUids.has(card.uid)
					const optionIndex = targets.get(card.uid)
					const flipped = flippedUids.has(card.uid)
					const isRaised = card.uid === activeUid || card.uid === hoveredUid || dragging?.uid === card.uid
					const canDrag = isFan && playable
					const press = () => {
						if (playable) onSelect(card.uid)
						else if (optionIndex !== undefined) onPick(optionIndex)
						else onOpenDetail(defId)
					}
					return (
						<motion.div
							key={card.uid}
							className={`relative shrink-0 ${canDrag ? 'touch-none' : ''} ${dragging?.uid === card.uid ? 'opacity-40' : ''}`}
							style={{ zIndex: isRaised ? 40 : index }}
							animate={
								isFan
									? {
											rotate: isRaised ? 0 : getFanTransform(index, cards.length).rotate,
											y: isRaised ? -150 : getFanTransform(index, cards.length).y,
											scale: isRaised ? 1.08 : 1,
										}
									: { y: card.uid === activeUid ? -6 : 0 }
							}
							transition={{ type: 'spring', stiffness: 420, damping: 32 }}
							onHoverStart={() => setHoveredUid(card.uid)}
							onHoverEnd={() => setHoveredUid((current) => (current === card.uid ? null : current))}
							onPanStart={(_event, info) => canDrag && setDragging({ uid: card.uid, defId, point: info.point })}
							onPan={(_event, info) => {
								if (!canDrag) return
								setDragging({ uid: card.uid, defId, point: info.point })
								onDrag?.(card.uid, findLaneAt(info.point))
							}}
							onPanEnd={(_event, info) => {
								if (!canDrag) return
								setDragging(null)
								onDrop?.(card.uid, findLaneAt(info.point))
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
							tabIndex={0}
							onKeyDown={(event) => {
								if (event.target !== event.currentTarget) return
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
								isFaceDown={flipped}
							>
								<div className="absolute top-9 right-1 flex gap-1">
									{playable && (
										<button
											type="button"
											onClick={() => onFlip(card.uid)}
											aria-pressed={flipped}
											className={`rounded-sm border px-1.5 py-0.5 text-[10px] font-semibold ${flipped ? 'border-bone bg-bone text-ink' : 'border-line bg-ink/90 text-ash hover:border-ember hover:text-bone'}`}
										>
											{flipped ? 'Face-down ✓' : 'Face-down'}
										</button>
									)}
									<button
										type="button"
										onClick={() => onOpenDetail(defId)}
										aria-label="Open full card"
										className="rounded-sm border border-line bg-ink/90 px-1.5 py-0.5 text-[10px] font-semibold text-ash hover:border-ember hover:text-bone"
									>
										⤢
									</button>
								</div>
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
						<Card defId={dragging.defId} isFaceDown={flippedUids.has(dragging.uid)} />
					</div>,
					document.body,
				)}
		</section>
	)
}
