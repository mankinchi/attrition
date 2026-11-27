import type { PlayerId, SpeciesId } from '@attrition/engine'
import { getBattlefieldInfo, getSpeciesName, SPECIES_COLOR } from '../cards.ts'
import type { View } from '../prompts.ts'
import { Card } from './Card.tsx'

type LaneProps = {
	view: View
	lane: number
	laneName: string
	targets: Map<string, number>
	selected: number[]
	highlighted: boolean
	onPick: (optionIndex: number) => void
	onInspect: (defId: string | null) => void
}

const Stack = ({
	view,
	lane,
	side,
	targets,
	selected,
	onPick,
	onInspect,
}: Omit<LaneProps, 'laneName' | 'highlighted'> & { side: PlayerId }) => {
	const stack = view.lanes[lane]?.stacks[side] ?? []
	const ordered = side === view.viewer ? stack.toReversed() : stack
	return (
		<div className={`flex min-h-24 flex-col items-center gap-1 ${side === view.viewer ? '' : 'justify-end'}`}>
			{ordered.map((card) => {
				const index = stack.indexOf(card)
				const key = card.uid ?? `hidden:${side}:${lane}:${index}`
				const optionIndex = targets.get(key)
				return (
					<Card
						key={key}
						defId={card.defId}
						faceUp={card.faceUp}
						value={card.value}
						covered={card.covered}
						targetable={optionIndex !== undefined}
						selected={optionIndex !== undefined && selected.includes(optionIndex)}
						onClick={optionIndex === undefined ? undefined : () => onPick(optionIndex)}
						onInspect={onInspect}
					/>
				)
			})}
		</div>
	)
}

const Banner = ({ species }: { species: SpeciesId | undefined }) =>
	species ? (
		<span
			className="rounded-sm px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-ink uppercase"
			style={{ background: SPECIES_COLOR[species] }}
		>
			{getSpeciesName(species).replace('The ', '')}
		</span>
	) : null

export const Lane = ({ view, lane, laneName, targets, selected, highlighted, onPick, onInspect }: LaneProps) => {
	const laneView = view.lanes[lane]
	if (!laneView) return null
	const battlefield = getBattlefieldInfo(laneView.battlefield ?? '')
	const viewer = view.viewer
	const opponent = view.opponent
	const [ownTotal, theirTotal] = [laneView.totals[viewer] ?? 0, laneView.totals[opponent] ?? 0]
	const getMarkSymbol = (side: PlayerId) => (view.players[side]?.marks[lane] ? '◆' : '◇')

	return (
		<section
			className={`flex min-w-40 flex-col gap-2 rounded-lg border p-2 transition ${highlighted ? 'border-ember bg-ember/5' : 'border-line bg-panel/60'}`}
			aria-label={`${laneName} lane, ${battlefield.name}`}
		>
			<div className="flex items-center justify-between text-xs text-ash">
				<Banner species={view.players[opponent]?.banners[lane]} />
				<span title="Opponent's mark">{getMarkSymbol(opponent)}</span>
			</div>
			<Stack
				view={view}
				lane={lane}
				side={opponent}
				targets={targets}
				selected={selected}
				onPick={onPick}
				onInspect={onInspect}
			/>
			<div className="flex flex-col items-center gap-0.5 rounded-md border border-line bg-ink/70 px-2 py-1.5 text-center">
				<span className="text-[10px] tracking-widest text-ash uppercase">{laneName}</span>
				<span className="font-display text-sm">{battlefield.name}</span>
				<span className="text-[11px] leading-snug text-ash">{battlefield.rule}</span>
				<span className="mt-1 font-display text-lg tabular-nums">
					<span className={theirTotal > ownTotal ? 'text-blood' : 'text-ash'}>{theirTotal}</span>
					<span className="mx-2 text-xs text-ash">vs</span>
					<span className={ownTotal > theirTotal ? 'text-verdant' : 'text-bone'}>{ownTotal}</span>
					<span className="ml-2 text-xs text-ash">/ {laneView.threshold}</span>
				</span>
			</div>
			<Stack
				view={view}
				lane={lane}
				side={viewer}
				targets={targets}
				selected={selected}
				onPick={onPick}
				onInspect={onInspect}
			/>
			<div className="flex items-center justify-between text-xs text-ash">
				<Banner species={view.players[viewer]?.banners[lane]} />
				<span title="Your mark">{getMarkSymbol(viewer)}</span>
			</div>
		</section>
	)
}
