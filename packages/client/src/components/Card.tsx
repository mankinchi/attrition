import { motion } from 'motion/react'
import { useState } from 'react'
import { getCardInfo, SPECIES_COLOR } from '../cards.ts'

type CardProps = {
	defId?: string
	faceUp: boolean
	value?: number
	covered?: boolean
	size?: 'sm' | 'lg'
	targetable?: boolean
	selected?: boolean
	onClick?: () => void
	onInspect?: (defId: string | null) => void
}

const WIDTH = { sm: 'w-36', lg: 'w-72' }

const Slot = ({ label, text, muted }: { label: string; text: string | null; muted?: boolean }) =>
	text ? (
		<p className={`text-[11px] leading-snug ${muted ? 'text-ash' : 'text-bone'}`}>
			<span className="mr-1 font-semibold tracking-wide text-ember uppercase">{label}</span>
			{text}
		</p>
	) : null

const CardArt = ({ defId, color }: { defId: string; color: string }) => {
	const [missing, setMissing] = useState(false)
	return missing ? (
		<div className="aspect-4/3 w-full" style={{ background: `linear-gradient(160deg, ${color}55, transparent 70%)` }} />
	) : (
		<img
			src={`/art/${defId}.png`}
			alt=""
			className="aspect-4/3 w-full object-cover"
			onError={() => setMissing(true)}
			draggable={false}
		/>
	)
}

export const Card = ({
	defId,
	faceUp,
	value,
	covered = false,
	size = 'sm',
	targetable,
	selected,
	onClick,
	onInspect,
}: CardProps) => {
	const info = defId ? getCardInfo(defId) : null
	const color = info ? SPECIES_COLOR[info.card.species] : 'var(--color-line)'
	const ring = selected ? 'ring-2 ring-ember' : targetable ? 'ring-2 ring-ember/50 hover:ring-ember' : ''
	const interactive = onClick ? 'cursor-pointer' : ''

	return (
		<motion.div
			role={onClick ? 'button' : undefined}
			tabIndex={onClick ? 0 : undefined}
			onKeyDown={(event) => {
				if (onClick && (event.key === 'Enter' || event.key === ' ')) {
					event.preventDefault()
					onClick()
				}
			}}
			layout
			initial={{ opacity: 0, y: 12 }}
			animate={{ opacity: 1, y: 0, rotateY: faceUp ? 0 : 180 }}
			transition={{ duration: 0.35 }}
			onClick={onClick}
			onMouseEnter={() => onInspect?.(defId ?? null)}
			className={`relative ${WIDTH[size]} overflow-hidden rounded-md border text-left shadow-lg shadow-black/40 outline-none focus-visible:ring-2 focus-visible:ring-bone ${ring} ${interactive}`}
			style={{ borderColor: color, background: 'var(--color-panel-raised)' }}
		>
			<div style={{ transform: faceUp ? undefined : 'rotateY(180deg)' }}>
				<div className="flex items-center justify-between gap-1 px-2 py-1" style={{ background: `${color}22` }}>
					<span className="truncate font-display text-[11px] font-bold">
						{faceUp || info ? (info?.card.name ?? 'Unknown') : 'Face-down'}
					</span>
					<span
						className="flex size-6 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-ink tabular-nums"
						style={{ background: faceUp ? color : 'var(--color-ash)' }}
					>
						{value ?? info?.card.value ?? '?'}
					</span>
				</div>
				{faceUp && info && info.text.presence && (
					<div className="px-2 pt-1">
						<Slot label="Presence" text={info.text.presence} />
					</div>
				)}
				{faceUp && info && !covered && (
					<div className="flex flex-col gap-1 pb-2">
						<CardArt defId={info.card.id} color={color} />
						<div className="flex flex-col gap-1 px-2">
							<Slot label="Surge" text={info.text.surge} />
							<Slot label="Stance" text={info.text.stance} />
							<Slot label="Rule" text={info.text.restriction} muted />
						</div>
					</div>
				)}
				{!faceUp && !covered && (
					<div
						className="flex aspect-4/3 items-center justify-center"
						style={{ background: 'repeating-linear-gradient(45deg, #1b1d22 0 6px, #22252c 6px 12px)' }}
					>
						{info && <span className="px-2 text-center text-[11px] text-ash">{info.card.name}</span>}
					</div>
				)}
			</div>
		</motion.div>
	)
}
