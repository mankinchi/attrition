import type { PlayerId, SpeciesId } from '@attrition/engine'
import { getBattlefieldInfo, getSpeciesName, SPECIES_COLOR } from '../cards.ts'
import type { View } from '../prompts.ts'
import { BoardCard } from './Card.tsx'

export type PlayPreview = 'up' | 'down' | 'blocked'

type LaneProps = {
	view: View
	lane: number
	laneName: string
	targets: Map<string, number>
	selected: number[]
	laneOptionIndex: number | undefined
	isWinPrompt: boolean
	dragPreview: PlayPreview | null
	playChoices: { up: number | undefined; down: number | undefined } | null
	onPlay: (optionIndex: number) => void
	onPick: (optionIndex: number) => void
	onInspect: (defId: string) => void
	onOpenDetail: (defId: string) => void
}

type StackProps = Pick<
	LaneProps,
	'view' | 'lane' | 'targets' | 'selected' | 'onPick' | 'onInspect' | 'onOpenDetail'
> & {
	side: PlayerId
	ghost: PlayPreview | null
}

const PREVIEW_LABEL: Record<PlayPreview, string> = {
	up: 'Face-up',
	down: 'Face-down',
	blocked: 'Can’t play here',
}

const Stack = ({ view, lane, side, targets, selected, ghost, onPick, onInspect, onOpenDetail }: StackProps) => {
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
							onInspect={onInspect}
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

const TallyBar = ({
	total,
	threshold,
	color,
	label,
}: {
	total: number
	threshold: number
	color: string
	label: string
}) => (
	<div className="flex items-center gap-1.5 md:gap-2" aria-label={`${label} ${total} of ${threshold}`}>
		<span
			className="w-6 text-right font-display text-2xl leading-none font-extrabold tabular-nums md:w-8 md:text-3xl"
			style={{ color }}
		>
			{total}
		</span>
		<div className="h-2 flex-1 overflow-hidden rounded-full bg-ink/80">
			<div
				className="h-full rounded-full transition-[width] duration-500"
				style={{ width: `${Math.min(100, (total / threshold) * 100)}%`, background: color }}
			/>
		</div>
	</div>
)

export const Lane = ({
	view,
	lane,
	laneName,
	targets,
	selected,
	laneOptionIndex,
	isWinPrompt,
	dragPreview,
	playChoices,
	onPlay,
	onPick,
	onInspect,
	onOpenDetail,
}: LaneProps) => {
	const laneView = view.lanes[lane]
	if (!laneView) return null
	const battlefield = getBattlefieldInfo(laneView.battlefield ?? '')
	const { viewer, opponent } = view
	const [ownTotal, theirTotal] = [laneView.totals[viewer] ?? 0, laneView.totals[opponent] ?? 0]
	const ownMarked = view.players[viewer]?.marks[lane] ?? false
	const stackProps = { view, lane, targets, selected, onPick, onInspect, onOpenDetail }
	const isLaneOption = laneOptionIndex !== undefined
	const canPlay =
		dragPreview === 'up' ||
		dragPreview === 'down' ||
		(playChoices !== null && (playChoices.up !== undefined || playChoices.down !== undefined))
	const plateAction = isWinPrompt ? (ownMarked ? 'Breach' : 'Claim') : 'Choose'
	const isPlateSelected = isLaneOption && selected.includes(laneOptionIndex)
	const facingButtons = playChoices && (
		<div className="mt-1 grid grid-cols-2 gap-1">
			{(['up', 'down'] as const).map((facing) => {
				const optionIndex = playChoices[facing]
				return (
					<button
						key={facing}
						type="button"
						disabled={optionIndex === undefined}
						onClick={() => optionIndex !== undefined && onPlay(optionIndex)}
						className="rounded-sm bg-ember px-1 py-1 font-display text-sm font-extrabold tracking-wide text-ink hover:brightness-110 disabled:bg-line disabled:text-ash"
					>
						{facing === 'up' ? 'Face-up' : 'Face-down'}
					</button>
				)
			})}
		</div>
	)

	const plate = (
		<>
			<div className="flex flex-wrap items-baseline justify-between gap-x-2">
				<span className="font-display text-sm leading-tight font-semibold tracking-wide md:text-lg">
					{battlefield.name}
				</span>
				<span className="text-[10px] text-ash md:text-xs">needs {laneView.threshold}</span>
			</div>
			<p className="text-[10px] leading-snug text-ash md:text-xs">{battlefield.rule}</p>
			<div className="mt-1 flex flex-col gap-1">
				<TallyBar total={theirTotal} threshold={laneView.threshold} color="var(--color-blood)" label="Opponent" />
				<TallyBar total={ownTotal} threshold={laneView.threshold} color="var(--color-verdant)" label="You" />
			</div>
			{isLaneOption && (
				<span className="mt-1 self-center rounded-sm bg-ember px-3 py-0.5 font-display text-sm font-extrabold tracking-wider text-ink">
					{plateAction} {laneName}
				</span>
			)}
		</>
	)

	return (
		<section
			data-lane={lane}
			className={`flex min-w-0 flex-col gap-2 rounded-xl border p-2 transition-colors ${canPlay ? 'border-ember/80 bg-ember/5' : 'border-line/60 bg-panel/40'}`}
			aria-label={`${laneName} lane, ${battlefield.name}`}
		>
			<Banner species={view.players[opponent]?.banners[lane]} isMarked={view.players[opponent]?.marks[lane] ?? false} />
			<Stack {...stackProps} side={opponent} ghost={null} />
			{isLaneOption ? (
				<button
					type="button"
					onClick={() => onPick(laneOptionIndex)}
					aria-pressed={isPlateSelected}
					className={`flex flex-col gap-0.5 rounded-lg border-2 border-ember p-2 text-left shadow-[0_0_24px_-6px] shadow-ember/60 ${isPlateSelected ? 'bg-ember/18' : 'bg-panel'}`}
				>
					{plate}
				</button>
			) : (
				<div
					className={`flex flex-col gap-0.5 rounded-lg border bg-panel p-2 ${canPlay ? 'border-ember' : 'border-line'}`}
				>
					{plate}
					{facingButtons}
				</div>
			)}
			<Stack {...stackProps} side={viewer} ghost={dragPreview} />
			<Banner species={view.players[viewer]?.banners[lane]} isMarked={ownMarked} />
		</section>
	)
}
