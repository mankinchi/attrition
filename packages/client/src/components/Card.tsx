import { type KeyboardEvent, type MouseEvent, type ReactNode, useState } from 'react'
import { getCardInfo, SPECIES_COLOR, splitKeywords } from '../cards.ts'
import { type ValueBreakdown, ValueTip } from './ValueTip.tsx'

export type SlotKind = 'presence' | 'surge' | 'stance'

export const SLOT_ICON: Record<SlotKind, { icon: string; label: string }> = {
	presence: { icon: '◈', label: 'Presence' },
	surge: { icon: '⚡', label: 'Surge' },
	stance: { icon: '⛨', label: 'Stance' },
}

const SLOT_CLASS: Record<SlotKind, string> = {
	presence: 'border-l-[3px] border-line',
	surge: 'bg-ember/10',
	stance: 'border-t border-line bg-ink/60',
}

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

export const PowerBadge = ({
	value,
	color,
	large,
	dimmed,
}: {
	value: number | string
	color: string
	large?: boolean
	dimmed?: boolean
}) => (
	<span
		className={`flex shrink-0 items-center justify-center rounded-sm font-display leading-none font-extrabold text-ink tabular-nums ${large ? 'size-8 text-2xl' : 'size-5 text-sm'} ${dimmed ? 'opacity-35 saturate-50' : ''}`}
		style={{ background: color, clipPath: 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)' }}
	>
		{value}
	</span>
)

const KeywordText = ({ text }: { text: string }) =>
	splitKeywords(text).map((part, index) =>
		index % 2 === 1 ? (
			<strong key={index} className="font-semibold text-bone">
				{part}
			</strong>
		) : (
			part
		),
	)

const Slot = ({
	kind,
	text,
	color,
	className,
	isOff = false,
}: {
	kind: SlotKind
	text: string | null
	color: string
	className: string
	isOff?: boolean
}) => (
	<div
		className={`flex gap-1 overflow-hidden px-1.5 py-1 ${SLOT_CLASS[kind]} ${isOff && text ? 'line-through opacity-40 grayscale' : ''} ${className}`}
		title={isOff && text ? `${SLOT_ICON[kind].label} is off on this battlefield` : undefined}
		style={kind === 'presence' && text ? { borderColor: color, background: tint(color, 14) } : undefined}
	>
		<span
			className={`shrink-0 ${text ? 'text-ember' : 'text-ash/40'}`}
			role={text ? 'img' : undefined}
			aria-label={text ? SLOT_ICON[kind].label : undefined}
			aria-hidden={!text}
		>
			{SLOT_ICON[kind].icon}
		</span>
		<p className={`leading-snug ${text ? '' : 'text-ash/40'}`}>{text ? <KeywordText text={text} /> : '—'}</p>
	</div>
)

const InfoButton = ({ onInfo }: { onInfo: () => void }) => (
	<button
		type="button"
		aria-label="Open full card"
		onPointerDown={(event) => event.stopPropagation()}
		onClick={(event) => {
			event.stopPropagation()
			onInfo()
		}}
		className="ml-auto flex size-5 shrink-0 items-center justify-center rounded-full border border-line bg-ink/90 text-[11px] font-semibold text-bone hover:border-ember"
	>
		i
	</button>
)

const openInfoOnContextMenu = (onInfo: (() => void) | undefined) => (event: MouseEvent) => {
	if (!onInfo) return
	event.preventDefault()
	onInfo()
}

type CardProps = {
	defId: string
	value?: number
	size?: 'md' | 'lg'
	selected?: boolean
	targetable?: boolean
	dimmed?: boolean
	isFaceDown?: boolean
	offSlot?: SlotKind
	children?: ReactNode
	onClick?: () => void
	onInfo?: () => void
}

export const Card = ({
	defId,
	value,
	size = 'md',
	selected,
	targetable,
	dimmed,
	isFaceDown,
	offSlot,
	children,
	onClick,
	onInfo,
}: CardProps) => {
	const { card, text } = getCardInfo(defId)
	const color = SPECIES_COLOR[card.species]
	const large = size === 'lg'
	const textSize = large ? 'text-sm' : 'text-(length:--hand-text)'

	return (
		<div
			role={onClick ? 'button' : undefined}
			tabIndex={onClick ? 0 : undefined}
			aria-label={card.name}
			onClick={onClick}
			onContextMenu={openInfoOnContextMenu(onInfo)}
			onKeyDown={pressOnKey(onClick)}
			className={`relative flex shrink-0 flex-col overflow-hidden rounded-lg border-2 bg-panel-raised text-left shadow-xl shadow-black/60 outline-none select-none focus-visible:ring-2 focus-visible:ring-bone ${large ? 'w-72' : 'aspect-5/7 w-(--hand-card-w)'} ${onClick ? 'cursor-pointer' : ''} ${dimmed ? 'opacity-55 saturate-50' : ''} ${getRingClass(selected, targetable)}`}
			style={{ borderColor: color }}
		>
			<div className="flex shrink-0 items-center gap-1.5 px-1.5 py-1" style={{ background: tint(color, 22) }}>
				<PowerBadge value={value ?? '–'} color={color} large={large} dimmed={value === undefined} />
				<span
					className={`min-w-0 flex-1 truncate text-right font-display font-semibold tracking-wide ${large ? 'text-xl' : 'text-[13px]'}`}
				>
					{card.name}
				</span>
				<PowerBadge value={card.value} color={color} large={large} dimmed={value !== undefined} />
				{onInfo && <InfoButton onInfo={onInfo} />}
			</div>
			<div className="relative flex min-h-0 flex-1 flex-col">
				<CardArt defId={card.id} color={color} className={`w-full shrink-0 ${large ? 'aspect-16/9' : 'aspect-2/1'}`} />
				<Slot
					kind="presence"
					text={text.presence}
					color={color}
					className={`shrink-0 ${textSize}`}
					isOff={offSlot === 'presence'}
				/>
				<Slot kind="surge" text={text.surge} color={color} className={`min-h-0 flex-1 ${textSize}`} />
				<Slot
					kind="stance"
					text={text.stance}
					color={color}
					className={`shrink-0 ${textSize}`}
					isOff={offSlot === 'stance'}
				/>
				{text.restriction && (
					<p className={`px-1.5 pb-1 leading-snug text-ash italic ${textSize}`}>
						<KeywordText text={text.restriction} />
					</p>
				)}
				{isFaceDown && (
					<div className="absolute inset-0 flex items-center justify-center bg-face-down">
						<span className="rounded-sm border border-line bg-ink px-2 py-0.5 text-xs font-semibold">Face-down</span>
					</div>
				)}
			</div>
			{children}
		</div>
	)
}

type BoardCardProps = {
	defId?: string
	faceUp: boolean
	breakdown: ValueBreakdown
	covered: boolean
	targetable?: boolean
	selected?: boolean
	onClick?: () => void
	onInfo?: () => void
	offSlot?: SlotKind
}

export const BoardCard = ({
	defId,
	faceUp,
	breakdown,
	covered,
	offSlot,
	targetable,
	selected,
	onClick,
	onInfo,
}: BoardCardProps) => {
	const info = defId ? getCardInfo(defId) : null
	const color = info && faceUp ? SPECIES_COLOR[info.card.species] : 'var(--color-ash)'
	const slotText = 'text-(length:--board-text)'

	return (
		<div
			role={onClick ? 'button' : undefined}
			tabIndex={onClick ? 0 : undefined}
			aria-label={info ? `${info.card.name}${faceUp ? '' : ', face-down'}` : 'Face-down card'}
			onClick={onClick}
			onContextMenu={openInfoOnContextMenu(onInfo)}
			onKeyDown={pressOnKey(onClick)}
			className={`relative flex shrink-0 flex-col overflow-hidden border bg-panel-raised shadow-lg shadow-black/70 outline-none select-none focus-visible:ring-2 focus-visible:ring-bone w-(--board-card-w) ${covered ? 'rounded-t-md border-b-0' : 'rounded-md'} ${onClick ? 'cursor-pointer' : ''} ${getRingClass(selected, targetable)}`}
			style={{ borderColor: color }}
		>
			<div
				className="flex h-(--board-header-h) shrink-0 items-center gap-1 px-1"
				style={{ background: faceUp ? tint(color, 30) : 'var(--color-panel)' }}
			>
				<ValueTip breakdown={breakdown} className="rounded-sm">
					<PowerBadge value={breakdown.total} color={faceUp ? color : 'var(--color-ash)'} />
				</ValueTip>
				<span className="min-w-0 flex-1 truncate text-right font-display text-xs leading-none font-semibold tracking-wide">
					{faceUp ? info?.card.name : info ? `(${info.card.name})` : ''}
				</span>
				<PowerBadge
					value={info?.card.value ?? '?'}
					color={info ? SPECIES_COLOR[info.card.species] : 'var(--color-ash)'}
					dimmed
				/>
				{onInfo && <InfoButton onInfo={onInfo} />}
			</div>
			{faceUp && info ? (
				<>
					{!covered && (
						<CardArt defId={info.card.id} color={color} className="aspect-3/1 w-full shrink-0 max-md:hidden" />
					)}
					{(!covered || info.text.presence) && (
						<Slot
							kind="presence"
							text={info.text.presence}
							color={color}
							className={slotText}
							isOff={offSlot === 'presence'}
						/>
					)}
					{!covered && (
						<>
							<Slot kind="surge" text={info.text.surge} color={color} className={slotText} />
							<Slot
								kind="stance"
								text={info.text.stance}
								color={color}
								className={slotText}
								isOff={offSlot === 'stance'}
							/>
							{info.text.restriction && (
								<p className={`px-1.5 pb-1 leading-snug text-ash italic ${slotText}`}>
									<KeywordText text={info.text.restriction} />
								</p>
							)}
						</>
					)}
				</>
			) : (
				!covered && <div className="h-16 bg-face-down" />
			)}
		</div>
	)
}

export const CardBack = () => (
	<div className="h-10 w-7 shrink-0 rounded-sm border border-ash/40 bg-face-down shadow-[-2px_0_4px] shadow-black/70" />
)
