import type { PlayerId, SpeciesId } from '@attrition/engine'
import { useState } from 'react'
import { getBattlefieldInfo, getSpeciesName, SPECIES_COLOR } from '../cards.ts'
import type { View } from '../prompts.ts'
import { Card, CARD_HEIGHT, COVERED_REVEAL } from './Card.tsx'

const PANEL_CLASS = 'flex flex-col items-center gap-0.5 rounded-md border bg-ink/70 px-2 py-1.5 text-center'

export type DropZones = { faceUp: number | undefined; faceDown: number | undefined }

type LaneProps = {
	view: View
	lane: number
	laneName: string
	targets: Map<string, number>
	selected: number[]
	highlighted: boolean
	laneOptionIndex: number | undefined
	dropZones: DropZones | null
	onPick: (optionIndex: number) => void
	onInspect: (defId: string | null) => void
}

type StackProps = Pick<LaneProps, 'view' | 'lane' | 'targets' | 'selected' | 'onPick' | 'onInspect'> & {
	side: PlayerId
}

const Stack = ({ view, lane, side, targets, selected, onPick, onInspect }: StackProps) => {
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
					<div
						key={key}
						className="relative"
						style={{ marginTop: index === 0 ? 0 : COVERED_REVEAL - CARD_HEIGHT, zIndex: index }}
					>
						<Card
							defId={card.defId}
							faceUp={card.faceUp}
							value={card.value}
							targetable={optionIndex !== undefined}
							selected={optionIndex !== undefined && selected.includes(optionIndex)}
							onClick={optionIndex === undefined ? undefined : () => onPick(optionIndex)}
							onInspect={onInspect}
						/>
					</div>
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

const DropZone = ({
	label,
	laneName,
	optionIndex,
	onPick,
}: {
	label: string
	laneName: string
	optionIndex: number | undefined
	onPick: (index: number) => void
}) => {
	const [over, setOver] = useState(false)
	const enabled = optionIndex !== undefined
	return (
		<button
			type="button"
			disabled={!enabled}
			aria-label={`Play ${label.toLowerCase()} in ${laneName}`}
			onClick={() => enabled && onPick(optionIndex)}
			onDragOver={(event) => {
				if (!enabled) return
				event.preventDefault()
				setOver(true)
			}}
			onDragLeave={() => setOver(false)}
			onDrop={(event) => {
				event.preventDefault()
				setOver(false)
				if (enabled) onPick(optionIndex)
			}}
			className={`flex-1 rounded-md border-2 border-dashed px-2 py-3 text-xs font-semibold transition ${
				!enabled
					? 'border-line text-ash/40'
					: over
						? 'border-ember bg-ember/20 text-bone'
						: 'border-ember/60 text-ember hover:bg-ember/10'
			}`}
		>
			{label}
		</button>
	)
}

export const Lane = ({
	view,
	lane,
	laneName,
	targets,
	selected,
	highlighted,
	laneOptionIndex,
	dropZones,
	onPick,
	onInspect,
}: LaneProps) => {
	const laneView = view.lanes[lane]
	if (!laneView) return null
	const battlefield = getBattlefieldInfo(laneView.battlefield ?? '')
	const { viewer, opponent } = view
	const [ownTotal, theirTotal] = [laneView.totals[viewer] ?? 0, laneView.totals[opponent] ?? 0]
	const getMarkSymbol = (side: PlayerId) => (view.players[side]?.marks[lane] ? '◆' : '◇')
	const stackProps = { view, lane, targets, selected, onPick, onInspect }
	const battlefieldPanel = (
		<>
			<span className="text-[10px] tracking-widest text-ash uppercase">{laneName}</span>
			<span className="font-display text-sm">{battlefield.name}</span>
			<span className="text-[11px] leading-snug text-ash">{battlefield.rule}</span>
			<span className="mt-1 font-display text-lg tabular-nums">
				<span className={theirTotal > ownTotal ? 'text-blood' : 'text-ash'}>{theirTotal}</span>
				<span className="mx-2 text-xs text-ash">vs</span>
				<span className={ownTotal > theirTotal ? 'text-verdant' : 'text-bone'}>{ownTotal}</span>
				<span className="ml-2 text-xs text-ash">/ {laneView.threshold}</span>
			</span>
		</>
	)

	return (
		<section
			className={`flex min-w-48 flex-col items-stretch gap-2 rounded-lg border p-2 transition ${highlighted ? 'border-ember bg-ember/5' : 'border-line bg-panel/60'}`}
			aria-label={`${laneName} lane, ${battlefield.name}`}
		>
			<div className="flex items-center justify-between text-xs text-ash">
				<Banner species={view.players[opponent]?.banners[lane]} />
				<span title="Opponent's mark">{getMarkSymbol(opponent)}</span>
			</div>
			<Stack {...stackProps} side={opponent} />
			{laneOptionIndex === undefined ? (
				<div className={`${PANEL_CLASS} border-line`}>{battlefieldPanel}</div>
			) : (
				<button
					type="button"
					onClick={() => onPick(laneOptionIndex)}
					aria-pressed={selected.includes(laneOptionIndex)}
					className={`${PANEL_CLASS} cursor-pointer ${
						selected.includes(laneOptionIndex) ? 'border-ember bg-ember/20' : 'border-ember hover:bg-ember/10'
					}`}
				>
					{battlefieldPanel}
				</button>
			)}
			{dropZones && (
				<div className="flex gap-2">
					<DropZone label="Face-up" laneName={laneName} optionIndex={dropZones.faceUp} onPick={onPick} />
					<DropZone label="Face-down" laneName={laneName} optionIndex={dropZones.faceDown} onPick={onPick} />
				</div>
			)}
			<Stack {...stackProps} side={viewer} />
			<div className="flex items-center justify-between text-xs text-ash">
				<Banner species={view.players[viewer]?.banners[lane]} />
				<span title="Your mark">{getMarkSymbol(viewer)}</span>
			</div>
		</section>
	)
}
