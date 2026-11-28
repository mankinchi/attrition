import { type KeyboardEvent, type ReactNode, useState } from 'react'
import { getCardInfo, SPECIES_COLOR } from '../cards.ts'

type SlotKind = 'presence' | 'surge' | 'stance'

const SLOT_ICON: Record<SlotKind, { icon: string; label: string }> = {
	presence: { icon: '◈', label: 'Presence' },
	surge: { icon: '⚡', label: 'Surge' },
	stance: { icon: '⛨', label: 'Stance' },
}

const SLOT_KINDS: SlotKind[] = ['presence', 'surge', 'stance']

const tint = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, transparent)`

const pressOnKey = (onClick: (() => void) | undefined) => (event: KeyboardEvent) => {
	if (onClick && (event.key === 'Enter' || event.key === ' ')) {
		event.preventDefault()
		onClick()
	}
}

const getRingClass = (selected?: boolean, targetable?: boolean) => {
	if (selected) return 'ring-2 ring-ember ring-offset-2 ring-offset-ink'
	if (targetable) return 'ring-2 ring-ember/60 hover:ring-ember'
	return ''
}

const CardArt = ({ defId, color, className }: { defId: string; color: string; className: string }) => {
	const [missing, setMissing] = useState(false)
	return missing ? (
		<div className={className} style={{ background: `linear-gradient(160deg, ${tint(color, 40)}, transparent 70%)` }} />
	) : (
		<img
			src={`/art/${defId}.png`}
			alt=""
			className={`object-cover ${className}`}
			onError={() => setMissing(true)}
			draggable={false}
		/>
	)
}

const ValueBadge = ({ value, color, large }: { value: number | string; color: string; large?: boolean }) => (
	<span
		className={`flex shrink-0 items-center justify-center rounded-sm font-display leading-none font-extrabold text-ink tabular-nums ${large ? 'size-8 text-2xl' : 'size-5 text-sm'}`}
		style={{ background: color, clipPath: 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)' }}
	>
		{value}
	</span>
)

type CardProps = {
	defId: string
	size?: 'md' | 'lg'
	selected?: boolean
	targetable?: boolean
	dimmed?: boolean
	children?: ReactNode
	onClick?: () => void
	onInspect?: (defId: string) => void
}

export const Card = ({ defId, size = 'md', selected, targetable, dimmed, children, onClick, onInspect }: CardProps) => {
	const { card, text } = getCardInfo(defId)
	const color = SPECIES_COLOR[card.species]
	const large = size === 'lg'
	const slots = SLOT_KINDS.flatMap((kind) => (text[kind] ? [{ kind, text: text[kind] }] : []))

	return (
		<div
			role={onClick ? 'button' : undefined}
			tabIndex={onClick ? 0 : undefined}
			aria-label={card.name}
			onClick={onClick}
			onKeyDown={pressOnKey(onClick)}
			onMouseEnter={() => onInspect?.(defId)}
			className={`relative flex shrink-0 flex-col overflow-hidden rounded-lg border-2 bg-panel-raised text-left shadow-xl shadow-black/60 outline-none select-none focus-visible:ring-2 focus-visible:ring-bone ${large ? 'w-72' : 'aspect-5/7 w-(--hand-card-w)'} ${onClick ? 'cursor-pointer' : ''} ${dimmed ? 'opacity-55 saturate-50' : ''} ${getRingClass(selected, targetable)}`}
			style={{ borderColor: color }}
		>
			<div className="flex items-center gap-1.5 px-1.5 py-1" style={{ background: tint(color, 22) }}>
				<ValueBadge value={card.value} color={color} large={large} />
				<span className={`truncate font-display font-semibold tracking-wide ${large ? 'text-xl' : 'text-[13px]'}`}>
					{card.name}
				</span>
			</div>
			<CardArt defId={card.id} color={color} className={`w-full shrink-0 ${large ? 'aspect-4/3' : 'aspect-16/10'}`} />
			<div className={`flex min-h-0 flex-1 flex-col gap-1 overflow-hidden ${large ? 'p-3' : 'p-1.5'}`}>
				{slots.map((slot) => (
					<p key={slot.kind} className={`flex gap-1 leading-snug ${large ? 'text-sm' : 'text-[10px]'}`}>
						<span className="shrink-0 text-ember" role="img" aria-label={SLOT_ICON[slot.kind].label}>
							{SLOT_ICON[slot.kind].icon}
						</span>
						<span>{slot.text}</span>
					</p>
				))}
				{text.restriction && (
					<p className={`leading-snug text-ash italic ${large ? 'text-sm' : 'text-[10px]'}`}>{text.restriction}</p>
				)}
			</div>
			{children}
		</div>
	)
}

type BoardCardProps = {
	defId?: string
	faceUp: boolean
	value?: number
	covered?: boolean
	targetable?: boolean
	selected?: boolean
	onClick?: () => void
	onInspect?: (defId: string) => void
}

export const BoardCard = ({
	defId,
	faceUp,
	value,
	covered,
	targetable,
	selected,
	onClick,
	onInspect,
}: BoardCardProps) => {
	const info = defId ? getCardInfo(defId) : null
	const color = info && faceUp ? SPECIES_COLOR[info.card.species] : 'var(--color-ash)'
	const slotKinds = info && faceUp ? SLOT_KINDS.filter((kind) => info.text[kind]) : []

	return (
		<div
			role={onClick ? 'button' : undefined}
			tabIndex={onClick ? 0 : undefined}
			aria-label={info ? `${info.card.name}${faceUp ? '' : ', face-down'}` : 'Face-down card'}
			onClick={onClick}
			onKeyDown={pressOnKey(onClick)}
			onMouseEnter={() => defId && onInspect?.(defId)}
			className={`relative flex h-(--board-card-h) w-(--board-card-w) shrink-0 flex-col overflow-hidden rounded-md border bg-panel-raised shadow-lg shadow-black/70 outline-none select-none focus-visible:ring-2 focus-visible:ring-bone ${onClick ? 'cursor-pointer' : ''} ${getRingClass(selected, targetable)}`}
			style={{ borderColor: color }}
		>
			<div
				className="flex h-(--board-reveal) shrink-0 items-center gap-1 px-1"
				style={{ background: faceUp ? tint(color, 30) : 'var(--color-panel)' }}
			>
				<ValueBadge value={value ?? info?.card.value ?? '?'} color={faceUp ? color : 'var(--color-ash)'} />
				<span className="truncate font-display text-xs leading-none font-semibold tracking-wide">
					{faceUp ? info?.card.name : info ? `(${info.card.name})` : ''}
				</span>
			</div>
			{faceUp && info ? (
				<>
					<CardArt defId={info.card.id} color={color} className="min-h-0 w-full flex-1" />
					{!covered && slotKinds.length > 0 && (
						<div className="absolute right-1 bottom-1 flex gap-0.5">
							{slotKinds.map((kind) => (
								<span
									key={kind}
									className="flex size-4 items-center justify-center rounded-sm bg-ink/80 text-[10px] text-ember"
									role="img"
									aria-label={SLOT_ICON[kind].label}
								>
									{SLOT_ICON[kind].icon}
								</span>
							))}
						</div>
					)}
				</>
			) : (
				<div className="min-h-0 flex-1 bg-face-down" />
			)}
		</div>
	)
}

export const CardBack = () => (
	<div className="h-10 w-7 shrink-0 rounded-sm border border-ash/40 bg-face-down shadow-[-2px_0_4px] shadow-black/70" />
)
