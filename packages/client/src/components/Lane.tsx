import type { PlayerId, SpeciesId } from '@attrition/engine'
import { getBattlefieldInfo, getSpeciesName, SPECIES_COLOR } from '../cards.ts'
import type { View } from '../prompts.ts'
import { BoardCard, PowerBadge } from './Card.tsx'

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
	onShowScore: (side: PlayerId) => void
	onPick: (optionIndex: number) => void
	onOpenDetail: (defId: string) => void
}

type StackProps = Pick<LaneProps, 'view' | 'lane' | 'targets' | 'selected' | 'onPick' | 'onOpenDetail'> & {
	side: PlayerId
	ghost: PlayPreview | null
}

const PREVIEW_LABEL: Record<PlayPreview, string> = {
	up: 'Drop here',
	down: 'Face-down',
	blocked: 'Can’t play here',
}

const Stack = ({ view, lane, side, targets, selected, ghost, onPick, onOpenDetail }: StackProps) => {
	const stack = view.lanes[lane]?.stacks[side] ?? []
	return (
		<div
			className="flex min-h-16 flex-col items-center"
			role="group"
			aria-label={side === view.viewer ? 'Your stack' : 'Opposing stack'}
		>
			{stack.map((card, index) => {
				const key = card.uid ?? `hidden:${side}:${lane}:${index}`
				const optionIndex = targets.get(key)
				return (
					<div key={key} className="relative">
						<BoardCard
							defId={card.defId}
							faceUp={card.faceUp}
							value={card.value}
							covered={index < stack.length - 1}
							targetable={optionIndex !== undefined}
							selected={optionIndex !== undefined && selected.includes(optionIndex)}
							onClick={
								optionIndex !== undefined
									? () => onPick(optionIndex)
									: card.defId
										? () => onOpenDetail(card.defId ?? '')
										: undefined
							}
							onInfo={card.defId && optionIndex !== undefined ? () => onOpenDetail(card.defId ?? '') : undefined}
						/>
					</div>
				)
			})}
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
	<div className="flex items-center justify-between gap-2 px-1 text-xs">
		{species ? (
			<span className="font-semibold" style={{ color: SPECIES_COLOR[species] }}>
				{getSpeciesName(species).replace('The ', '')}
			</span>
		) : (
			<span className="text-ash">No Banner yet</span>
		)}
		<span className={isMarked ? 'text-ember' : 'text-line'} title={isMarked ? 'Lane marked' : 'Lane not marked'}>
			{isMarked ? '◆' : '◇'}
		</span>
	</div>
)

const Score = ({
	total,
	label,
	className,
	onShow,
}: {
	total: number
	label: string
	className: string
	onShow: (() => void) | undefined
}) => {
	const content = (
		<>
			<span className={`font-display text-3xl font-extrabold tabular-nums md:text-4xl ${className}`}>{total}</span>
			<span className="text-[10px] text-ash">{label}</span>
		</>
	)
	return onShow ? (
		<button
			type="button"
			onClick={onShow}
			aria-label={`Show how ${label === 'you' ? 'your' : 'their'} ${total} is counted`}
			className="flex flex-col items-center rounded-md px-1 leading-none hover:bg-ink/60"
		>
			{content}
		</button>
	) : (
		<span className="flex flex-col items-center leading-none">{content}</span>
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
	onShowScore,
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
					total={theirTotal}
					label="them"
					className={theirTotal > ownTotal ? 'text-blood' : 'text-ash'}
					onShow={isPlateButton ? undefined : () => onShowScore(opponent)}
				/>
				<span className="flex flex-col items-center gap-0.5" title={`Win with ${laneView.threshold} or more`}>
					<PowerBadge value={laneView.threshold} color="var(--color-ember)" large />
					<span className="text-[10px] text-ash">to win</span>
				</span>
				<Score
					total={ownTotal}
					label="you"
					className={ownTotal > theirTotal ? 'text-verdant' : 'text-bone'}
					onShow={isPlateButton ? undefined : () => onShowScore(viewer)}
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
