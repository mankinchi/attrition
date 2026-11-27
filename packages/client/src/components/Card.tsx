import { motion } from 'motion/react'
import { type DragEvent, useState } from 'react'
import { getCardInfo, SPECIES_COLOR } from '../cards.ts'

/* oxlint-disable eslint(no-magic-numbers) -- card geometry in px */
export const CARD_HEIGHT = 256
const BORDER = 1
const HEADER_HEIGHT = 28
const PRESENCE_HEIGHT = 44
export const COVERED_REVEAL = BORDER + HEADER_HEIGHT + PRESENCE_HEIGHT
/* oxlint-enable eslint(no-magic-numbers) */

type CardProps = {
	defId?: string
	faceUp: boolean
	value?: number
	size?: 'sm' | 'lg'
	targetable?: boolean
	selected?: boolean
	draggable?: boolean
	onDragStart?: (event: DragEvent) => void
	onDragEnd?: () => void
	onClick?: () => void
	onInspect?: (defId: string | null) => void
}

type SlotKind = 'presence' | 'surge' | 'stance'

const SLOTS: Record<SlotKind, { icon: string; label: string; className: string }> = {
	presence: { icon: '◈', label: 'Presence', className: 'border-l-2' },
	surge: { icon: '⚡', label: 'Surge', className: 'bg-ember/10' },
	stance: { icon: '⛨', label: 'Stance', className: 'bg-ink/50' },
}

const Slot = ({
	kind,
	text,
	color,
	clamp,
	grow,
}: {
	kind: SlotKind
	text: string | null
	color: string
	clamp: boolean
	grow?: boolean
}) => {
	const slot = SLOTS[kind]
	return (
		<div
			className={`flex shrink-0 gap-1.5 px-2 py-1 ${slot.className} ${grow ? 'min-h-0 flex-1 shrink overflow-hidden' : ''}`}
			style={{
				...(kind === 'presence' ? { borderColor: color, background: `${color}1f` } : {}),
				...(clamp && !grow ? { height: PRESENCE_HEIGHT } : {}),
			}}
		>
			<span className="shrink-0 text-xs leading-4 text-ember" role="img" aria-label={slot.label}>
				{slot.icon}
			</span>
			<p
				className={`text-[10px] leading-snug ${text ? 'text-bone' : 'text-ash/50'} ${clamp ? (grow ? 'line-clamp-4' : 'line-clamp-2') : ''}`}
			>
				{text ?? '—'}
			</p>
		</div>
	)
}

const CardArt = ({ defId, color, fixed }: { defId: string; color: string; fixed: boolean }) => {
	const [missing, setMissing] = useState(false)
	const sizing = fixed ? 'h-17 shrink-0' : 'aspect-4/3'
	return missing ? (
		<div
			className={`w-full ${sizing}`}
			style={{ background: `linear-gradient(160deg, ${color}55, transparent 70%)` }}
		/>
	) : (
		<img
			src={`/art/${defId}.png`}
			alt=""
			className={`w-full object-cover ${sizing}`}
			onError={() => setMissing(true)}
			draggable={false}
		/>
	)
}

export const Card = ({
	defId,
	faceUp,
	value,
	size = 'sm',
	targetable,
	selected,
	draggable,
	onDragStart,
	onDragEnd,
	onClick,
	onInspect,
}: CardProps) => {
	const info = defId ? getCardInfo(defId) : null
	const color = info ? SPECIES_COLOR[info.card.species] : 'var(--color-line)'
	const fixed = size === 'sm'
	const ring = selected ? 'ring-2 ring-ember' : targetable ? 'ring-2 ring-ember/50 hover:ring-ember' : ''

	return (
		<motion.div
			layout
			initial={{ opacity: 0, y: 12 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.3 }}
			className={`relative shrink-0 ${fixed ? 'w-44' : 'w-72'} ${onClick || draggable ? 'cursor-pointer' : ''}`}
			style={fixed ? { height: CARD_HEIGHT } : undefined}
		>
			<div
				role={onClick ? 'button' : undefined}
				tabIndex={onClick ? 0 : undefined}
				draggable={draggable}
				onDragStart={onDragStart}
				onDragEnd={onDragEnd}
				onKeyDown={(event) => {
					if (onClick && (event.key === 'Enter' || event.key === ' ')) {
						event.preventDefault()
						onClick()
					}
				}}
				onClick={onClick}
				onMouseEnter={() => onInspect?.(defId ?? null)}
				className={`flex h-full flex-col overflow-hidden rounded-md border text-left shadow-lg shadow-black/50 outline-none focus-visible:ring-2 focus-visible:ring-bone ${ring}`}
				style={{ borderColor: color, background: 'var(--color-panel-raised)' }}
			>
				<div
					className="flex shrink-0 items-center justify-between gap-1 px-2"
					style={{ background: `${color}2a`, height: HEADER_HEIGHT }}
				>
					<span className="truncate font-display text-[11px] font-bold">{info?.card.name ?? ''}</span>
					<span
						className="flex size-6 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-ink tabular-nums"
						style={{ background: faceUp ? color : 'var(--color-ash)' }}
					>
						{value ?? info?.card.value ?? '?'}
					</span>
				</div>
				{faceUp && info ? (
					<>
						<Slot kind="presence" text={info.text.presence} color={color} clamp={fixed} />
						<CardArt defId={info.card.id} color={color} fixed={fixed} />
						<Slot kind="surge" text={info.text.surge} color={color} clamp={fixed} grow={fixed} />
						<Slot kind="stance" text={info.text.stance} color={color} clamp={fixed} />
						{info.text.restriction && (
							<p className="px-2 pb-1 text-[10px] leading-snug text-ash italic">{info.text.restriction}</p>
						)}
					</>
				) : (
					<div
						className="flex flex-1 items-center justify-center"
						style={{ background: 'repeating-linear-gradient(45deg, #1b1d22 0 6px, #23262d 6px 12px)' }}
					>
						<span className="rounded-full border border-line px-3 py-1 font-display text-xs tracking-widest text-ash uppercase">
							Face-down
						</span>
					</div>
				)}
			</div>
		</motion.div>
	)
}
