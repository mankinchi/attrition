import { motion } from 'motion/react'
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
	onInspect: (defId: string) => void
}

const findLaneAt = (point: { x: number; y: number }) => {
	const lane = document
		.elementsFromPoint(point.x - window.scrollX, point.y - window.scrollY)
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
	onInspect,
}: HandProps) => (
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
					className="relative w-40 shrink-0 touch-pan-x lg:w-full lg:touch-none"
					animate={{ x: card.uid === activeUid ? -12 : 0 }}
					whileDrag={{ scale: 1.04, zIndex: 50 }}
					drag={playable}
					dragSnapToOrigin
					dragMomentum={false}
					onDrag={(_event, info) => onDrag(card.uid, findLaneAt(info.point))}
					onDragEnd={(_event, info) => onDrop(card.uid, findLaneAt(info.point))}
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
					<BoardCard
						defId={defId}
						faceUp
						covered={false}
						wide
						selected={card.uid === activeUid || (optionIndex !== undefined && selected.includes(optionIndex))}
						targetable={(playable && !activeUid) || optionIndex !== undefined}
						dimmed={playUids.size > 0 && !playable}
						onInspect={onInspect}
					>
						{playable && (
							<button
								type="button"
								onClick={() => onFlip(card.uid)}
								aria-pressed={flipped}
								className={`absolute top-0.5 right-0.5 rounded-sm border px-1.5 py-0.5 text-[10px] font-semibold ${flipped ? 'border-bone bg-bone text-ink' : 'border-line bg-ink/90 text-ash hover:border-ember hover:text-bone'}`}
							>
								Face-down
							</button>
						)}
					</BoardCard>
				</motion.div>
			)
		})}
	</section>
)
