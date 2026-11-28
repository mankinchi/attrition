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
	onPick: (optionIndex: number) => void
	onOpenDetail: (defId: string) => void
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
					const isRaised = card.uid === hoveredUid || dragging?.uid === card.uid
					const press = () => (optionIndex === undefined ? onOpenDetail(defId) : onPick(optionIndex))
					const fanTransform = getFanTransform(index, cards.length)
					return (
						<div
							key={card.uid}
							className="relative shrink-0"
							style={{
								zIndex: isRaised ? 40 : index,
								transform: isFan ? `translateY(${fanTransform.y}px) rotate(${fanTransform.rotate}deg)` : undefined,
							}}
							onMouseEnter={() => setHoveredUid(card.uid)}
							onMouseLeave={() => setHoveredUid((current) => (current === card.uid ? null : current))}
						>
							<motion.div
								className={`${playable ? (isFan ? 'touch-none' : 'touch-pan-x') : ''} ${dragging?.uid === card.uid ? 'opacity-40' : ''}`}
								animate={
									isFan && isRaised
										? { y: -150 - fanTransform.y, rotate: -fanTransform.rotate, scale: 1.08 }
										: { y: 0, rotate: 0, scale: 1 }
								}
								transition={{ type: 'spring', stiffness: 420, damping: 32 }}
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
								tabIndex={0}
								onKeyDown={(event) => {
									if (event.key !== ' ') return
									event.preventDefault()
									press()
								}}
							>
								<Card
									defId={defId}
									selected={optionIndex !== undefined && selected.includes(optionIndex)}
									targetable={playable || optionIndex !== undefined}
									dimmed={playUids.size > 0 && !playable}
									onInfo={() => onOpenDetail(defId)}
								/>
							</motion.div>
						</div>
					)
				})}
			</div>
			{dragging &&
				createPortal(
					<div
						className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-6 rotate-2 opacity-95"
						style={{ left: toClientPoint(dragging.point).x, top: toClientPoint(dragging.point).y }}
					>
						<Card defId={dragging.defId} />
					</div>,
					document.body,
				)}
		</section>
	)
}
