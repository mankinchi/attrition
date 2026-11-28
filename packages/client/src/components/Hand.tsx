import { motion } from 'motion/react'
import { useState } from 'react'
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
	onInspect: (defId: string) => void
}

const findLaneAt = (point: { x: number; y: number }) => {
	const lane = document
		.elementsFromPoint(point.x - window.scrollX, point.y - window.scrollY)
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
	onInspect,
}: HandProps) => {
	const [hoveredUid, setHoveredUid] = useState<string | null>(null)
	const [draggingUid, setDraggingUid] = useState<string | null>(null)

	return (
		<section
			className="pointer-events-none relative flex h-36 shrink-0 items-start justify-center md:h-48"
			aria-label={`Your hand, ${cards.length} cards`}
		>
			<div className="pointer-events-auto flex w-full justify-center px-2 @container">
				{cards.map((card, index) => {
					if (!card.defId) return null
					const defId = card.defId
					const playable = playUids.has(card.uid)
					const optionIndex = targets.get(card.uid)
					const isActive = card.uid === activeUid
					const isRaised = isActive || hoveredUid === card.uid || draggingUid === card.uid
					const flipped = flippedUids.has(card.uid)
					const fan = getFanTransform(index, cards.length)
					const press = () => {
						if (playable) onSelect(card.uid)
						else if (optionIndex !== undefined) onPick(optionIndex)
					}
					return (
						<motion.div
							key={card.uid}
							className="relative touch-none"
							style={{
								zIndex: isRaised ? 40 : index,
								marginLeft:
									index === 0
										? 0
										: `min(-2rem, calc((100cqw - var(--hand-card-w) * ${cards.length}) / ${cards.length - 1}))`,
							}}
							animate={{
								rotate: isRaised ? 0 : fan.rotate,
								y: isRaised ? -96 : fan.y,
								scale: isRaised ? 1.12 : 1,
							}}
							transition={{ type: 'spring', stiffness: 420, damping: 32 }}
							drag={playable}
							dragSnapToOrigin
							dragMomentum={false}
							onHoverStart={() => setHoveredUid(card.uid)}
							onHoverEnd={() => setHoveredUid((current) => (current === card.uid ? null : current))}
							onDragStart={() => setDraggingUid(card.uid)}
							onDrag={(_event, info) => onDrag(card.uid, findLaneAt(info.point))}
							onDragEnd={(_event, info) => {
								setDraggingUid(null)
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
							onFocus={() => onInspect(defId)}
						>
							<Card
								defId={defId}
								selected={isActive || (optionIndex !== undefined && selected.includes(optionIndex))}
								targetable={(playable && !activeUid) || optionIndex !== undefined}
								dimmed={playUids.size > 0 && !playable}
								onInspect={onInspect}
							>
								{flipped && (
									<div className="absolute inset-x-0 top-8 bottom-0 flex items-center justify-center bg-face-down">
										<span className="rounded-sm border border-line bg-ink px-2 py-0.5 text-xs font-semibold">
											Face-down
										</span>
									</div>
								)}
								{playable && isRaised && (
									<button
										type="button"
										onClick={() => onFlip(card.uid)}
										className="absolute right-1 bottom-1 rounded-sm border border-line bg-ink/90 px-1.5 py-0.5 text-[10px] font-semibold text-bone hover:border-ember"
									>
										{flipped ? 'Play face-up' : 'Play face-down'}
									</button>
								)}
							</Card>
						</motion.div>
					)
				})}
			</div>
		</section>
	)
}
