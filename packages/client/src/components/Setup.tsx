import { CARDS, LANES, SPECIES, type SpeciesId } from '@attrition/engine'
import type { Snapshot } from '@attrition/server/protocol'
import { AnimatePresence, type HTMLMotionProps, motion } from 'motion/react'
import { type ReactNode, useState } from 'react'
import { getBattlefieldInfo, getSpeciesName, getSubfactionName, SPECIES_COLOR } from '../cards.ts'
import type { ConnectionApi } from '../connection.ts'
import { findLaneAt } from '../drag.ts'
import type { OptionView, View } from '../prompts.ts'
import { SPECIES_INFO } from '../species-info.ts'
import { Card } from './Card.tsx'
import { CardDetail } from './CardDetail.tsx'
import { HowToPlay } from './HowToPlay.tsx'

const PHASE_TITLE: Record<string, string> = {
	draft: 'Draft',
	subfactions: 'Sub-factions',
	banners: 'Banners',
	play: 'Banners',
}

const CONFIRM_BUTTON_CLASS =
	'self-center rounded-md bg-ember px-6 py-2.5 font-display text-xl font-extrabold tracking-wide text-ink hover:brightness-110'
const COLUMN_LABEL_CLASS = 'font-display text-sm tracking-widest text-ash uppercase'

const getSpeciesDef = (id: SpeciesId) => SPECIES.find((entry) => entry.id === id)

const SpeciesTag = ({
	species,
	caption,
	isSelected = false,
	className = '',
	...props
}: { species: SpeciesId; caption?: string; isSelected?: boolean } & HTMLMotionProps<'div'>) => (
	<motion.div
		layoutId={`species-${species}`}
		className={`flex flex-col rounded-md border-l-4 px-3 py-2 text-left ${isSelected ? 'bg-panel-raised ring-2 ring-ember' : 'bg-panel'} ${props.onTap && !props.drag ? 'cursor-pointer hover:bg-panel-raised' : ''} ${className}`}
		style={{ borderColor: SPECIES_COLOR[species] }}
		{...props}
	>
		<span
			className="font-display text-lg leading-tight font-semibold tracking-wide"
			style={{ color: SPECIES_COLOR[species] }}
		>
			{getSpeciesName(species)}
		</span>
		{caption && <span className="text-xs text-ash">{caption}</span>}
	</motion.div>
)

const EmptySlot = ({ label }: { label: string }) => (
	<div className="flex h-14 items-center justify-center rounded-md border border-dashed border-line text-xs text-ash">
		{label}
	</div>
)

const CardRow = ({
	species,
	group,
	onOpenDetail,
}: {
	species: SpeciesId
	group: string
	onOpenDetail: (defId: string) => void
}) => (
	<div className="flex flex-wrap gap-2">
		{CARDS.filter((card) => card.species === species && card.group === group).map((card) => (
			<Card key={card.id} defId={card.id} onClick={() => onOpenDetail(card.id)} />
		))}
	</div>
)

const SpeciesCards = ({
	species,
	subfactions,
	selectedSubfaction,
	onSelect,
	onOpenDetail,
}: {
	species: SpeciesId
	subfactions: string[]
	selectedSubfaction?: string
	onSelect?: (subfaction: string) => void
	onOpenDetail: (defId: string) => void
}) => {
	const info = SPECIES_INFO[species]
	return (
		<motion.div
			initial={{ opacity: 0, y: 8 }}
			animate={{ opacity: 1, y: 0 }}
			exit={{ opacity: 0, y: -8 }}
			className="flex flex-col gap-3"
		>
			<p className="text-sm text-ash italic">{info.tagline}</p>
			<p className="text-sm">{info.summary}</p>
			<div className="flex flex-col gap-1.5">
				<h3 className="font-display font-semibold tracking-wide">Core: in every deck</h3>
				<CardRow species={species} group="core" onOpenDetail={onOpenDetail} />
			</div>
			<div
				className="flex flex-col gap-3"
				role={onSelect ? 'radiogroup' : undefined}
				aria-label={onSelect ? `${getSpeciesName(species)} sub-faction` : undefined}
			>
				{subfactions.map((subfaction) => {
					const isDimmed = selectedSubfaction !== undefined && selectedSubfaction !== subfaction
					return (
						<div
							key={subfaction}
							onClick={(event) => {
								if (!onSelect || (event.target instanceof Element && event.target.closest('[role="button"]'))) return
								onSelect(subfaction)
							}}
							className={`flex flex-col gap-1.5 rounded-md border p-2 transition-[opacity,border-color] ${selectedSubfaction === subfaction ? 'border-ember bg-ember/5' : 'border-transparent'} ${isDimmed ? 'opacity-45 hover:opacity-80' : ''} ${onSelect ? 'cursor-pointer hover:border-ember/50' : ''}`}
						>
							{onSelect ? (
								<button
									type="button"
									role="radio"
									aria-checked={selectedSubfaction === subfaction}
									className="flex flex-col text-left"
								>
									<span className="font-display font-semibold tracking-wide">
										{selectedSubfaction === subfaction ? '◆ ' : '◇ '}
										{getSubfactionName(subfaction)}
									</span>
									<span className="text-sm text-ash">{info.subfactions[subfaction]}</span>
								</button>
							) : (
								<div className="flex flex-col">
									<span className="font-display font-semibold tracking-wide">{getSubfactionName(subfaction)}</span>
									<span className="text-sm text-ash">{info.subfactions[subfaction]}</span>
								</div>
							)}
							<CardRow species={species} group={subfaction} onOpenDetail={onOpenDetail} />
						</div>
					)
				})}
			</div>
		</motion.div>
	)
}

const Columns = ({
	mine,
	middle,
	theirs,
	opponentName,
}: {
	mine: ReactNode
	middle: ReactNode
	theirs: ReactNode
	opponentName: string
}) => (
	<div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)]">
		<section className="flex min-w-0 flex-col gap-3" aria-label="Your species">
			<h2 className={COLUMN_LABEL_CLASS}>You</h2>
			{mine}
		</section>
		<section className="flex min-w-0 flex-col gap-3">{middle}</section>
		<section className="flex min-w-0 flex-col gap-3" aria-label={`${opponentName}'s species`}>
			<h2 className={`${COLUMN_LABEL_CLASS} lg:text-right`}>{opponentName}</h2>
			{theirs}
		</section>
	</div>
)

const renderEmptySlots = (count: number, label: string) =>
	Array.from({ length: Math.max(0, LANES.length - count) }, (_unused, index) => (
		<EmptySlot key={`empty-${index}`} label={label} />
	))

const DraftStage = ({
	view,
	opponentName,
	onDraft,
	onOpenDetail,
}: {
	view: View
	opponentName: string
	onDraft: (optionIndex: number) => void
	onOpenDetail: (defId: string) => void
}) => {
	const mySpecies = view.players[view.viewer]?.species ?? []
	const theirSpecies = view.players[view.opponent]?.species ?? []
	const availableSpecies = SPECIES.filter(
		(species) => !mySpecies.includes(species.id) && !theirSpecies.includes(species.id),
	)
	const [inspected, setInspected] = useState<SpeciesId>(availableSpecies[0]?.id ?? SPECIES[0].id)
	const pending = view.pending
	const draftIndex =
		pending?.forViewer && pending.prompt === 'draftSpecies'
			? pending.options.findIndex((option) => option.kind === 'species' && option.species === inspected)
			: -1
	const renderRosterTag = (species: SpeciesId) => (
		<SpeciesTag
			key={species}
			species={species}
			isSelected={inspected === species}
			onTap={() => setInspected(species)}
			role="button"
			tabIndex={0}
		/>
	)
	return (
		<Columns
			opponentName={opponentName}
			mine={[...mySpecies.map(renderRosterTag), ...renderEmptySlots(mySpecies.length, 'Empty pick')]}
			theirs={[...theirSpecies.map(renderRosterTag), ...renderEmptySlots(theirSpecies.length, 'Empty pick')]}
			middle={
				<>
					<h2 className={`${COLUMN_LABEL_CLASS} text-center`}>Available</h2>
					<div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
						{availableSpecies.map((species) => (
							<SpeciesTag
								key={species.id}
								species={species.id}
								isSelected={inspected === species.id}
								onTap={() => setInspected(species.id)}
								role="button"
								tabIndex={0}
								aria-pressed={inspected === species.id}
							/>
						))}
					</div>
					<div
						className="flex flex-col gap-3 rounded-xl border-t-4 bg-panel p-4"
						style={{ borderColor: SPECIES_COLOR[inspected] }}
					>
						<header className="flex flex-wrap items-center justify-between gap-3">
							<h2
								className="font-display text-3xl font-extrabold tracking-wide"
								style={{ color: SPECIES_COLOR[inspected] }}
							>
								{getSpeciesName(inspected)}
							</h2>
							{draftIndex !== -1 && (
								<button type="button" onClick={() => onDraft(draftIndex)} className={CONFIRM_BUTTON_CLASS}>
									Draft {getSpeciesName(inspected).replace('The ', '')}
								</button>
							)}
						</header>
						<AnimatePresence mode="wait">
							<SpeciesCards
								key={inspected}
								species={inspected}
								subfactions={getSpeciesDef(inspected)?.subfactions ?? []}
								onOpenDetail={onOpenDetail}
							/>
						</AnimatePresence>
					</div>
				</>
			}
		/>
	)
}

// firstPlayer is the second drafter, who chooses sub-factions and Banners after the opponent
const hasOpponentConfirmed = (view: View) => view.pending?.player === view.viewer && view.firstPlayer === view.viewer

const FaceDownBattlefields = () =>
	LANES.map((lane) => (
		<div
			key={lane}
			className="flex h-24 items-center justify-center rounded-lg border border-line bg-face-down text-sm text-ash"
		>
			Revealed after sub-factions
		</div>
	))

const SubfactionStage = ({
	view,
	opponentName,
	onConfirm,
	onOpenDetail,
}: {
	view: View
	opponentName: string
	onConfirm: (picks: string[]) => void
	onOpenDetail: (defId: string) => void
}) => {
	const me = view.players[view.viewer]
	const mySpecies = me?.species ?? []
	const theirSpecies = view.players[view.opponent]?.species ?? []
	const isConfirmed = Object.keys(me?.subfactions ?? {}).length > 0
	const canConfirm = view.pending?.forViewer && view.pending.prompt === 'chooseSubfactions'
	const [picks, setPicks] = useState(() => mySpecies.map((id) => getSpeciesDef(id)?.subfactions[0] ?? ''))
	const opponentCaption = hasOpponentConfirmed(view) ? 'Ready' : 'Choosing a sub-faction…'
	return (
		<Columns
			opponentName={opponentName}
			mine={mySpecies.map((species, index) => {
				const chosenSubfaction = me?.subfactions[species]
				return (
					<div key={species} className="flex flex-col gap-3 rounded-lg bg-panel/60 p-3">
						<SpeciesTag
							species={species}
							caption={chosenSubfaction ? getSubfactionName(chosenSubfaction) : 'Pick a sub-faction'}
						/>
						<SpeciesCards
							species={species}
							subfactions={chosenSubfaction ? [chosenSubfaction] : (getSpeciesDef(species)?.subfactions ?? [])}
							selectedSubfaction={chosenSubfaction ? undefined : picks[index]}
							onSelect={
								isConfirmed
									? undefined
									: (subfaction) =>
											setPicks((current) => current.map((pick, slot) => (slot === index ? subfaction : pick)))
							}
							onOpenDetail={onOpenDetail}
						/>
					</div>
				)
			})}
			middle={
				<>
					<h2 className={`${COLUMN_LABEL_CLASS} text-center`}>Battlefields</h2>
					<FaceDownBattlefields />
					{canConfirm && !isConfirmed && (
						<button type="button" className={CONFIRM_BUTTON_CLASS} onClick={() => onConfirm(picks)}>
							Confirm sub-factions
						</button>
					)}
				</>
			}
			theirs={theirSpecies.map((species) => (
				<div key={species} className="flex flex-col gap-3 rounded-lg bg-panel/60 p-3">
					<SpeciesTag species={species} caption={opponentCaption} />
					<SpeciesCards
						species={species}
						subfactions={getSpeciesDef(species)?.subfactions ?? []}
						onOpenDetail={onOpenDetail}
					/>
				</div>
			))}
		/>
	)
}

const SpeciesBrief = ({
	species,
	subfaction,
	header,
	onOpenDetail,
}: {
	species: SpeciesId
	subfaction: string
	header: ReactNode
	onOpenDetail: (defId: string) => void
}) => {
	const [isExpanded, setExpanded] = useState(false)
	const info = SPECIES_INFO[species]
	return (
		<div className="flex flex-col gap-2 rounded-lg bg-panel/60 p-3">
			{header}
			<p className="text-sm">{info.summary}</p>
			<p className="text-sm text-ash">
				<span className="font-semibold text-bone">{getSubfactionName(subfaction)}:</span> {info.subfactions[subfaction]}
			</p>
			<button
				type="button"
				onClick={() => setExpanded(!isExpanded)}
				aria-expanded={isExpanded}
				className="self-start text-sm text-ember hover:brightness-110"
			>
				{isExpanded ? 'Hide cards' : 'Show cards'}
			</button>
			<AnimatePresence initial={false}>
				{isExpanded && (
					<motion.div
						initial={{ height: 0, opacity: 0 }}
						animate={{ height: 'auto', opacity: 1 }}
						exit={{ height: 0, opacity: 0 }}
						className="flex flex-col gap-2 overflow-hidden"
					>
						<CardRow species={species} group="core" onOpenDetail={onOpenDetail} />
						<CardRow species={species} group={subfaction} onOpenDetail={onOpenDetail} />
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	)
}

const PlacedHeader = ({ species, battlefield }: { species: SpeciesId; battlefield: string }) => (
	<div className="flex items-baseline justify-between gap-2 px-1">
		<span className="font-display text-lg font-semibold tracking-wide" style={{ color: SPECIES_COLOR[species] }}>
			{getSpeciesName(species)}
		</span>
		<span className="text-xs text-ash">on {getBattlefieldInfo(battlefield).name}</span>
	</div>
)

const Countdown = ({ onDone }: { onDone: () => void }) => {
	const [count, setCount] = useState(3)
	return (
		<div className="flex flex-col items-center gap-1" aria-live="polite">
			<span className="text-sm text-ash">Battle begins in</span>
			<AnimatePresence mode="wait">
				<motion.span
					key={count}
					initial={{ opacity: 0, scale: 1.8 }}
					animate={{ opacity: 1, scale: 1 }}
					exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.25 } }}
					transition={{ duration: 0.75, delay: count === 3 ? 1.2 : 0 }}
					onAnimationComplete={() => (count > 1 ? setCount(count - 1) : onDone())}
					className="font-display text-7xl font-extrabold text-ember tabular-nums"
				>
					{count}
				</motion.span>
			</AnimatePresence>
		</div>
	)
}

const BannerStage = ({
	view,
	opponentName,
	onConfirm,
	onRevealDone,
	onOpenDetail,
}: {
	view: View
	opponentName: string
	onConfirm: (order: SpeciesId[]) => void
	onRevealDone: () => void
	onOpenDetail: (defId: string) => void
}) => {
	const me = view.players[view.viewer]
	const them = view.players[view.opponent]
	const isRevealing = view.phase !== 'banners'
	const isConfirmed = (me?.banners.length ?? 0) > 0
	const canConfirm = view.pending?.forViewer && view.pending.prompt === 'assignBanners'
	const [order, setOrder] = useState<(SpeciesId | null)[]>(() => LANES.map(() => null))
	const [selectedSpecies, setSelectedSpecies] = useState<SpeciesId | null>(null)
	const [hoveredLane, setHoveredLane] = useState<number | null>(null)
	const placedSpecies = isConfirmed ? (me?.banners ?? []) : order
	const assignSpeciesToLane = (lane: number, species: SpeciesId) => {
		setSelectedSpecies(null)
		setOrder((current) => {
			const next = [...current]
			const previousLane = next.indexOf(species)
			if (previousLane !== -1) next[previousLane] = next[lane] ?? null
			next[lane] = species
			return next
		})
	}
	const tapSpecies = (species: SpeciesId, lane: number | null) => {
		if (selectedSpecies && selectedSpecies !== species && lane !== null) assignSpeciesToLane(lane, selectedSpecies)
		else setSelectedSpecies(selectedSpecies === species ? null : species)
	}
	const renderDraggableTag = (species: SpeciesId, lane: number | null) => (
		<SpeciesTag
			key={species}
			species={species}
			caption={getSubfactionName(me?.subfactions[species] ?? '')}
			isSelected={selectedSpecies === species}
			drag={!isConfirmed}
			dragSnapToOrigin
			whileDrag={{ scale: 1.05, zIndex: 10 }}
			onDragStart={() => setSelectedSpecies(null)}
			onDrag={(_event, info) => setHoveredLane(findLaneAt(info.point))}
			onDragEnd={(_event, info) => {
				const target = findLaneAt(info.point)
				setHoveredLane(null)
				if (target !== null) assignSpeciesToLane(target, species)
			}}
			onTap={isConfirmed ? undefined : () => tapSpecies(species, lane)}
			role={isConfirmed ? undefined : 'button'}
			tabIndex={isConfirmed ? undefined : 0}
			aria-pressed={isConfirmed ? undefined : selectedSpecies === species}
			className={isConfirmed ? '' : 'cursor-grab touch-none active:cursor-grabbing'}
		/>
	)
	const opponentCaption = hasOpponentConfirmed(view) ? 'Ready' : 'Placing Banners…'
	const isOrderComplete = order.every((species): species is SpeciesId => species !== null)
	return (
		<Columns
			opponentName={opponentName}
			mine={
				<>
					<p className="text-sm text-ash">
						{isConfirmed
							? 'Banners locked in.'
							: 'Drag each species onto a battlefield, or tap a species then a slot. Face-up cards can only be played in the battlefield carrying their species.'}
					</p>
					{(me?.species ?? []).map((species) => {
						const lane = placedSpecies.indexOf(species)
						return (
							<SpeciesBrief
								key={species}
								species={species}
								subfaction={me?.subfactions[species] ?? ''}
								onOpenDetail={onOpenDetail}
								header={
									lane === -1 ? (
										renderDraggableTag(species, null)
									) : (
										<PlacedHeader species={species} battlefield={view.lanes[lane]?.battlefield ?? ''} />
									)
								}
							/>
						)
					})}
				</>
			}
			middle={
				<>
					<h2 className={`${COLUMN_LABEL_CLASS} text-center`}>Battlefields</h2>
					{view.lanes.map((lane, index) => {
						const battlefield = getBattlefieldInfo(lane.battlefield ?? '')
						const myBanner = placedSpecies[index]
						const theirBanner = them?.banners[index]
						return (
							<motion.div
								key={lane.battlefield}
								initial={{ opacity: 0, rotateX: 80 }}
								animate={{ opacity: 1, rotateX: 0 }}
								transition={{ duration: 0.5, delay: index * 0.15 }}
								className="flex flex-col gap-2 rounded-lg border border-line bg-panel bg-cover bg-center p-3"
								style={{ backgroundImage: `url(/art/${lane.battlefield}.png)` }}
							>
								<div className="min-h-14">
									{theirBanner ? (
										<SpeciesTag
											species={theirBanner}
											caption={getSubfactionName(them?.subfactions[theirBanner] ?? '')}
										/>
									) : (
										<div className="flex h-14 items-center justify-center rounded-md bg-face-down text-xs text-ash">
											{opponentName}'s Banner
										</div>
									)}
								</div>
								<div className="rounded-md bg-ink/75 px-2 py-1.5 text-center backdrop-blur-[2px]">
									<h3 className="font-display text-xl font-semibold tracking-wide">{battlefield.name}</h3>
									<p className="text-sm text-ash">{battlefield.rule}</p>
								</div>
								<div
									data-lane={index}
									className={`min-h-14 rounded-md transition-colors ${hoveredLane === index ? 'bg-ember/15 ring-2 ring-ember' : ''}`}
								>
									{myBanner ? (
										renderDraggableTag(myBanner, index)
									) : selectedSpecies ? (
										<button
											type="button"
											onClick={() => assignSpeciesToLane(index, selectedSpecies)}
											className="flex h-14 w-full items-center justify-center rounded-md border border-dashed border-ember text-sm text-ember"
										>
											Place {getSpeciesName(selectedSpecies)} here
										</button>
									) : (
										<EmptySlot label="Your Banner" />
									)}
								</div>
							</motion.div>
						)
					})}
					{canConfirm && !isConfirmed && (
						<button
							type="button"
							disabled={!isOrderComplete}
							className={`${CONFIRM_BUTTON_CLASS} disabled:opacity-50`}
							onClick={() => {
								if (isOrderComplete) onConfirm(order)
							}}
						>
							Confirm Banners
						</button>
					)}
					{isRevealing && <Countdown onDone={onRevealDone} />}
				</>
			}
			theirs={
				isRevealing
					? null
					: (them?.species ?? []).map((species) => (
							<SpeciesBrief
								key={species}
								species={species}
								subfaction={them?.subfactions[species] ?? ''}
								onOpenDetail={onOpenDetail}
								header={<SpeciesTag species={species} caption={opponentCaption} />}
							/>
						))
			}
		/>
	)
}

export const Setup = ({
	snapshot,
	view,
	connection,
	onRevealDone,
}: {
	snapshot: Snapshot
	view: View
	connection: ConnectionApi
	onRevealDone: () => void
}) => {
	const opponentName = snapshot.seats[view.opponent]?.name ?? 'Opponent'
	const [detailDefId, setDetailDefId] = useState<string | null>(null)
	const [isHowToPlayOpen, setHowToPlayOpen] = useState(false)
	const isRevealing = view.phase === 'play'
	const pending = isRevealing ? null : view.pending
	const myPrompt = pending?.forViewer ? pending.prompt : null

	const submitMatching = (matches: (option: OptionView) => boolean) => {
		const index = pending?.options.findIndex(matches) ?? -1
		if (index === -1) throw new Error('No engine option matches this choice')
		connection.sendMove([index])
	}

	return (
		<main className="flex flex-col gap-5 px-3 py-6 md:px-8 lg:px-12">
			<header className="flex flex-wrap items-baseline justify-between gap-2">
				<h1 className="font-display text-5xl font-extrabold tracking-wide">{PHASE_TITLE[view.phase] ?? 'Setup'}</h1>
				<span className="flex gap-4 text-sm text-ash">
					<button type="button" onClick={() => setHowToPlayOpen(true)} className="hover:text-bone">
						How to play
					</button>
					Room {snapshot.code}
				</span>
			</header>

			{pending && !pending.forViewer && (
				<p className="rounded-md border border-line bg-panel px-4 py-3 text-ash" aria-live="polite">
					Waiting for {opponentName}…
				</p>
			)}
			{myPrompt === 'draftSpecies' && (
				<p className="rounded-md border border-ember/60 bg-panel px-4 py-3 text-ember" aria-live="polite">
					Your pick. Choose a species, read its cards, then draft it.
				</p>
			)}
			{connection.error && <p className="text-sm text-blood">{connection.error}</p>}

			{view.phase === 'draft' && (
				<DraftStage
					view={view}
					opponentName={opponentName}
					onDraft={(optionIndex) => connection.sendMove([optionIndex])}
					onOpenDetail={setDetailDefId}
				/>
			)}
			{view.phase === 'subfactions' && (
				<SubfactionStage
					view={view}
					opponentName={opponentName}
					onOpenDetail={setDetailDefId}
					onConfirm={(picks) =>
						submitMatching(
							(option) => option.kind === 'subfactions' && option.picks.every((pick, index) => pick === picks[index]),
						)
					}
				/>
			)}
			{(view.phase === 'banners' || isRevealing) && (
				<BannerStage
					view={view}
					opponentName={opponentName}
					onRevealDone={onRevealDone}
					onOpenDetail={setDetailDefId}
					onConfirm={(order) =>
						submitMatching(
							(option) => option.kind === 'banners' && option.order.every((species, index) => species === order[index]),
						)
					}
				/>
			)}

			{detailDefId && <CardDetail defId={detailDefId} onClose={() => setDetailDefId(null)} />}
			{isHowToPlayOpen && <HowToPlay onClose={() => setHowToPlayOpen(false)} />}
		</main>
	)
}
