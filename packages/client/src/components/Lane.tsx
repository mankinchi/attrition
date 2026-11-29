import { BATTLEFIELDS, type BattlefieldRule, type PlayerId, type SpeciesId } from '@attrition/engine'
import { AnimatePresence, motion } from 'motion/react'
import { getBattlefieldInfo, getCardInfo, getSpeciesName, SPECIES_COLOR } from '../cards.ts'
import type { View } from '../prompts.ts'
import { BoardCard, PowerBadge, type SlotKind } from './Card.tsx'
import type { LaneRule } from './CardDetail.tsx'
import { type ValueBreakdown, ValueTip } from './ValueTip.tsx'

export type PlayPreview = 'up' | 'down' | 'blocked'

type LaneProps = {
	view: View
	lane: number
	targets: Map<string, number>
	selected: number[]
	laneOptionIndex: number | undefined
	isWinPrompt: boolean
	dragPreview: PlayPreview | null
	canChoosePlay: boolean
	onChoosePlay: () => void
	onPick: (optionIndex: number) => void
	onOpenDetail: (defId: string, breakdown?: ValueBreakdown, laneRule?: LaneRule) => void
}

type StackProps = Pick<LaneProps, 'view' | 'lane' | 'targets' | 'selected' | 'onPick' | 'onOpenDetail'> & {
	side: PlayerId
	ghost: PlayPreview | null
}

type LaneView = View['lanes'][number]
type StackCard = LaneView['stacks'][number][number]
type ValuePartView = StackCard['parts'][number]

const PREVIEW_LABEL: Record<PlayPreview, string> = {
	up: 'Drop here',
	down: 'Face-down',
	blocked: 'Can’t play here',
}

const OFF_SLOT_FOR_RULE: Partial<Record<BattlefieldRule['kind'], SlotKind>> = {
	noPresence: 'presence',
	noStance: 'stance',
}

const formatModifier = (amount: number) => (amount < 0 ? `−${-amount}` : `+${amount}`)

const getLabelForModifier = (part: Exclude<ValuePartView, { source: 'base' }>, view: View, laneView: LaneView) => {
	if (part.source === 'card') return `${getCardInfo(part.defId).card.name}${part.side === view.viewer ? '' : ' (opp)'}`
	return `${getBattlefieldInfo(laneView.battlefield ?? '').name} (field)`
}

const getBreakdownForCard = (view: View, laneView: LaneView, card: StackCard): ValueBreakdown => ({
	title: card.faceUp && card.defId ? getCardInfo(card.defId).card.name : 'Face-down card',
	rows: card.parts.map((part) =>
		part.source === 'base'
			? { label: card.faceUp ? 'Printed' : 'Face-down', amount: `${part.amount}` }
			: { label: getLabelForModifier(part, view, laneView), amount: formatModifier(part.amount) },
	),
	total: card.value,
})

const getLabelForStackCard = (card: StackCard) => {
	if (!card.defId) return 'Face-down card'
	const { name } = getCardInfo(card.defId).card
	return card.faceUp ? name : `Face-down (${name})`
}

const getBreakdownForLane = (view: View, laneView: LaneView, side: PlayerId): ValueBreakdown => ({
	title: `${side === view.viewer ? 'Your' : 'Their'} score in ${getBattlefieldInfo(laneView.battlefield ?? '').name}`,
	rows: [
		...(laneView.stacks[side] ?? []).map((card) => ({ label: getLabelForStackCard(card), amount: `${card.value}` })),
		...(laneView.laneParts[side] ?? []).map((part) => ({
			label: getLabelForModifier(part, view, laneView),
			amount: formatModifier(part.amount),
		})),
	],
	total: laneView.totals[side] ?? 0,
})

const Stack = ({ view, lane, side, targets, selected, ghost, onPick, onOpenDetail }: StackProps) => {
	const laneView = view.lanes[lane]
	if (!laneView) return null
	const stack = laneView.stacks[side] ?? []
	const boardUids = new Set(view.lanes.flatMap((entry) => entry.stacks.flat().map((card) => card.uid)))
	const enterFrom = side === view.viewer ? 1 : -1
	const battlefield = BATTLEFIELDS.find((entry) => entry.id === laneView.battlefield)
	const offSlot = battlefield && OFF_SLOT_FOR_RULE[battlefield.rule.kind]
	const laneRule = battlefield && offSlot && { offSlot, battlefield: battlefield.name }
	return (
		<div
			className="relative flex min-h-16 flex-col items-center"
			role="group"
			aria-label={side === view.viewer ? 'Your stack' : 'Enemy stack'}
		>
			<AnimatePresence initial={false} mode="popLayout" custom={boardUids}>
				{stack.map((card, index) => {
					const { uid } = card
					const optionIndex = targets.get(uid) ?? targets.get(`hidden:${side}:${lane}:${index}`)
					const breakdown = getBreakdownForCard(view, laneView, card)
					const openDetail = card.defId ? () => onOpenDetail(card.defId ?? '', breakdown, laneRule) : undefined
					return (
						<motion.div
							key={uid}
							layout
							layoutId={uid}
							variants={{
								hidden: { opacity: 0, y: enterFrom * 60, scale: 0.85 },
								shown: { opacity: 1, y: 0, scale: 1 },
								gone: (currentBoardUids: Set<string>) =>
									currentBoardUids.has(uid)
										? { opacity: 0, transition: { duration: 0 } }
										: {
												opacity: 0,
												scale: 0.5,
												rotate: enterFrom * 12,
												filter: 'brightness(2.5) saturate(0)',
												transition: { duration: 0.35 },
											},
							}}
							initial="hidden"
							animate="shown"
							exit="gone"
							transition={{ type: 'spring', stiffness: 380, damping: 30 }}
							className={`relative ${index > 0 ? 'rounded-t-md shadow-[0_-6px_10px_-3px] shadow-black/85' : ''}`}
						>
							<AnimatePresence initial={false} mode="wait">
								<motion.div
									key={String(card.faceUp)}
									initial={{ rotateY: 90 }}
									animate={{ rotateY: 0 }}
									exit={{ rotateY: -90 }}
									transition={{ duration: 0.18 }}
								>
									<BoardCard
										defId={card.defId}
										faceUp={card.faceUp}
										breakdown={breakdown}
										covered={index < stack.length - 1}
										offSlot={offSlot}
										targetable={optionIndex !== undefined}
										selected={optionIndex !== undefined && selected.includes(optionIndex)}
										onClick={optionIndex !== undefined ? () => onPick(optionIndex) : openDetail}
										onInfo={optionIndex !== undefined ? openDetail : undefined}
									/>
								</motion.div>
							</AnimatePresence>
						</motion.div>
					)
				})}
			</AnimatePresence>
			{ghost && (
				<div
					className={`flex h-16 w-(--board-card-w) items-center justify-center rounded-md border-2 border-dashed bg-ink/85 px-1 text-center text-xs font-semibold ${ghost === 'blocked' ? 'border-blood/70 text-blood' : 'border-ember text-ember'}`}
				>
					{PREVIEW_LABEL[ghost]}
				</div>
			)}
		</div>
	)
}

const Banner = ({ species, isMarked }: { species: SpeciesId | undefined; isMarked: boolean }) => (
	<AnimatePresence initial={false} mode="wait">
		<motion.div
			key={String(isMarked)}
			initial={isMarked ? { scale: 1.25, opacity: 0 } : false}
			animate={{ scale: 1, opacity: 1 }}
			transition={{ type: 'spring', stiffness: 300, damping: 15 }}
			className={`flex items-center justify-between gap-2 rounded-sm px-1.5 py-0.5 text-xs ${isMarked ? 'border border-ember bg-ember/20' : ''}`}
		>
			{species ? (
				<span className="font-semibold" style={{ color: SPECIES_COLOR[species] }}>
					{getSpeciesName(species).replace('The ', '')}
				</span>
			) : (
				<span className="text-ash">No Banner yet</span>
			)}
			{isMarked ? (
				<span className="font-display font-extrabold tracking-wider text-ember uppercase">◆ Claimed</span>
			) : (
				<span className="text-line" title="Not claimed">
					◇
				</span>
			)}
		</motion.div>
	</AnimatePresence>
)

const Score = ({
	breakdown,
	label,
	className,
	isInsideButton,
}: {
	breakdown: ValueBreakdown
	label: string
	className: string
	isInsideButton: boolean
}) => {
	const content = (
		<>
			<AnimatePresence initial={false} mode="wait">
				<motion.span
					key={breakdown.total}
					initial={{ scale: 1.5, opacity: 0.4 }}
					animate={{ scale: 1, opacity: 1 }}
					transition={{ type: 'spring', stiffness: 400, damping: 18 }}
					className={`font-display text-3xl font-extrabold tabular-nums md:text-4xl ${className}`}
				>
					{breakdown.total}
				</motion.span>
			</AnimatePresence>
			<span className="text-[10px] text-ash">{label}</span>
		</>
	)
	return isInsideButton ? (
		<span className="flex flex-col items-center leading-none">{content}</span>
	) : (
		<ValueTip breakdown={breakdown} className="flex flex-col items-center rounded-md px-1 leading-none hover:bg-ink/60">
			{content}
		</ValueTip>
	)
}

export const Lane = ({
	view,
	lane,
	targets,
	selected,
	laneOptionIndex,
	isWinPrompt,
	dragPreview,
	canChoosePlay,
	onChoosePlay,
	onPick,
	onOpenDetail,
}: LaneProps) => {
	const laneView = view.lanes[lane]
	if (!laneView) return <div className="row-span-3" />
	const battlefield = getBattlefieldInfo(laneView.battlefield ?? '')
	const { viewer, opponent } = view
	const [ownTotal, theirTotal] = [laneView.totals[viewer] ?? 0, laneView.totals[opponent] ?? 0]
	const ownMarked = view.players[viewer]?.marks[lane] ?? false
	const stackProps = { view, lane, targets, selected, onPick, onOpenDetail }
	const isLaneOption = laneOptionIndex !== undefined
	const canPlay = dragPreview === 'up' || dragPreview === 'down' || canChoosePlay
	const isPlateButton = isLaneOption || canChoosePlay
	const plateAction = isWinPrompt ? (ownMarked ? 'Breach' : 'Claim') : 'Choose'
	const isPlateSelected = isLaneOption && selected.includes(laneOptionIndex)

	const plateBackground = laneView.battlefield
		? `linear-gradient(rgb(20 25 28 / 0.6), rgb(20 25 28 / 0.92)), url(/art/${laneView.battlefield}.png)`
		: undefined

	const plate = (
		<>
			<span className="font-display text-sm leading-tight font-semibold tracking-wide md:text-lg">
				{battlefield.name}
			</span>
			<p className="text-[10px] leading-snug text-ash md:text-xs">{battlefield.rule}</p>
			<div className="mt-1 flex items-center justify-around">
				<Score
					breakdown={getBreakdownForLane(view, laneView, opponent)}
					label="them"
					className={theirTotal > ownTotal ? 'text-blood' : 'text-ash'}
					isInsideButton={isPlateButton}
				/>
				<span className="flex flex-col items-center gap-0.5" title={`Win with ${laneView.threshold} or more`}>
					<PowerBadge value={laneView.threshold} color="var(--color-ember)" large />
					<span className="text-[10px] text-ash">to win</span>
				</span>
				<Score
					breakdown={getBreakdownForLane(view, laneView, viewer)}
					label="you"
					className={ownTotal > theirTotal ? 'text-verdant' : 'text-bone'}
					isInsideButton={isPlateButton}
				/>
			</div>
			{isPlateButton && (
				<span className="mt-1 self-center rounded-sm bg-ember px-3 py-0.5 font-display text-sm font-extrabold tracking-wider text-ink">
					{canChoosePlay ? 'Play here' : plateAction}
				</span>
			)}
		</>
	)

	return (
		<section
			data-lane={lane}
			className={`row-span-3 grid min-w-0 grid-rows-subgrid gap-2 rounded-xl border p-2 transition-colors ${canPlay ? 'border-ember/80 bg-ember/5' : 'border-line/60 bg-panel/40'}`}
			aria-label={battlefield.name}
		>
			<div className="flex flex-col justify-end gap-2">
				<Banner
					species={view.players[opponent]?.banners[lane]}
					isMarked={view.players[opponent]?.marks[lane] ?? false}
				/>
				<Stack {...stackProps} side={opponent} ghost={null} />
			</div>
			{isPlateButton ? (
				<button
					type="button"
					onClick={() => (isLaneOption ? onPick(laneOptionIndex) : onChoosePlay())}
					aria-pressed={isPlateSelected}
					className={`flex flex-col gap-0.5 rounded-lg border-2 border-ember bg-panel bg-cover bg-center p-2 text-left shadow-[0_0_24px_-6px] shadow-ember/60 ${isPlateSelected ? 'ring-2 ring-ember' : ''}`}
					style={{ backgroundImage: plateBackground }}
				>
					{plate}
				</button>
			) : (
				<div
					className={`flex flex-col gap-0.5 rounded-lg border bg-panel bg-cover bg-center p-2 ${canPlay ? 'border-ember' : 'border-line'}`}
					style={{ backgroundImage: plateBackground }}
				>
					{plate}
				</div>
			)}
			<div className="flex flex-col justify-start gap-2">
				<Stack {...stackProps} side={viewer} ghost={dragPreview} />
				<Banner species={view.players[viewer]?.banners[lane]} isMarked={ownMarked} />
			</div>
		</section>
	)
}
