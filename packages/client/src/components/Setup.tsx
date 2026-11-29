import { CARDS, SPECIES, type SpeciesId } from '@attrition/engine'
import type { Snapshot } from '@attrition/server/protocol'
import { motion } from 'motion/react'
import { useState } from 'react'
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
}

const PANEL_CLASS = 'flex flex-col gap-3 rounded-lg border border-ember/60 bg-panel p-4'
const CONFIRM_BUTTON_CLASS = 'self-start rounded-md bg-ember px-4 py-2 text-sm font-semibold text-ink'

const getSpeciesDef = (id: SpeciesId) => SPECIES.find((entry) => entry.id === id)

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

const SpeciesDetail = ({
	species,
	chosenSubfaction,
	onDraft,
	onOpenDetail,
}: {
	species: SpeciesId
	chosenSubfaction: string | undefined
	onDraft: (() => void) | null
	onOpenDetail: (defId: string) => void
}) => {
	const definition = getSpeciesDef(species)
	const info = SPECIES_INFO[species]
	if (!definition) return null
	return (
		<section
			className="flex min-w-0 flex-col gap-5 rounded-xl border-t-4 bg-panel p-4 md:p-5"
			style={{ borderColor: SPECIES_COLOR[species] }}
			aria-label={`${definition.name} cards`}
		>
			<header className="flex flex-wrap items-end justify-between gap-3">
				<div className="flex flex-col gap-1">
					<h2 className="font-display text-4xl font-extrabold tracking-wide" style={{ color: SPECIES_COLOR[species] }}>
						{definition.name}
					</h2>
					<p className="text-ash italic">{info.tagline}</p>
					<p>{info.summary}</p>
				</div>
				{onDraft && (
					<button
						type="button"
						onClick={onDraft}
						className="rounded-md bg-ember px-6 py-2.5 font-display text-xl font-extrabold tracking-wide text-ink hover:brightness-110"
					>
						Draft {definition.name.replace('The ', '')}
					</button>
				)}
			</header>
			<div className="flex flex-col gap-2">
				<h3 className="font-display text-lg font-semibold tracking-wide">Core: in every deck</h3>
				<CardRow species={species} group="core" onOpenDetail={onOpenDetail} />
			</div>
			<div className="grid gap-5 xl:grid-cols-2">
				{(chosenSubfaction ? [chosenSubfaction] : definition.subfactions).map((subfaction) => (
					<div key={subfaction} className="flex flex-col gap-2">
						<h3 className="font-display text-lg font-semibold tracking-wide">{getSubfactionName(subfaction)}</h3>
						<p className="text-sm text-ash">{info.subfactions[subfaction]}</p>
						<CardRow species={species} group={subfaction} onOpenDetail={onOpenDetail} />
					</div>
				))}
			</div>
		</section>
	)
}

const SubfactionPicker = ({ view, onConfirm }: { view: View; onConfirm: (picks: string[]) => void }) => {
	const species = view.players[view.viewer]?.species ?? []
	const [picks, setPicks] = useState(() => species.map((id) => getSpeciesDef(id)?.subfactions[0] ?? ''))
	return (
		<section className={PANEL_CLASS} aria-label="Choose sub-factions">
			<h2 className="font-display text-ember">Choose a sub-faction for each species</h2>
			<div className="grid gap-3 lg:grid-cols-3">
				{species.map((id, index) => {
					const definition = getSpeciesDef(id)
					return (
						<div key={id} className="flex flex-col gap-2">
							<span className="font-display text-sm" style={{ color: SPECIES_COLOR[id] }}>
								{definition?.name}
							</span>
							<div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={`${definition?.name} sub-faction`}>
								{definition?.subfactions.map((subfaction) => (
									<button
										key={subfaction}
										type="button"
										role="radio"
										aria-checked={picks[index] === subfaction}
										onClick={() =>
											setPicks((current) => current.map((pick, slot) => (slot === index ? subfaction : pick)))
										}
										className={`flex flex-col gap-1 rounded-md border p-2 text-left text-xs ${
											picks[index] === subfaction ? 'border-ember bg-ember/10' : 'border-line hover:border-ash'
										}`}
									>
										<span className="font-semibold">{getSubfactionName(subfaction)}</span>
										<span className="text-ash">{SPECIES_INFO[id].subfactions[subfaction]}</span>
									</button>
								))}
							</div>
						</div>
					)
				})}
			</div>
			<button type="button" className={CONFIRM_BUTTON_CLASS} onClick={() => onConfirm(picks)}>
				Confirm sub-factions
			</button>
		</section>
	)
}

const BannerPicker = ({ view, onConfirm }: { view: View; onConfirm: (order: SpeciesId[]) => void }) => {
	const player = view.players[view.viewer]
	const [order, setOrder] = useState<SpeciesId[]>(player?.species ?? [])
	const [selectedSpecies, setSelectedSpecies] = useState<SpeciesId | null>(null)
	const [hoveredLane, setHoveredLane] = useState<number | null>(null)
	const assignSpeciesToLane = (lane: number, species: SpeciesId) =>
		setOrder((current) => {
			const next = [...current]
			const previousLane = next.indexOf(species)
			next[previousLane] = next[lane] ?? species
			next[lane] = species
			return next
		})
	const tapSpecies = (lane: number, species: SpeciesId) => {
		if (selectedSpecies === null) {
			setSelectedSpecies(species)
			return
		}
		if (selectedSpecies !== species) assignSpeciesToLane(lane, selectedSpecies)
		setSelectedSpecies(null)
	}
	return (
		<section className={PANEL_CLASS} aria-label="Assign Banners">
			<h2 className="font-display text-ember">Assign a Banner to each lane</h2>
			<p className="text-sm text-ash">
				Drag a species onto another lane, or tap two species, to swap them. Face-up cards can only be played in the lane
				carrying their species.
			</p>
			<div className="grid gap-3 md:grid-cols-3">
				{view.lanes.map((lane, index) => {
					const battlefield = getBattlefieldInfo(lane.battlefield ?? '')
					const species = order[index]
					return (
						<div
							key={lane.battlefield}
							data-lane={index}
							className={`flex flex-col gap-1 rounded-md border bg-ink/50 p-3 transition-colors ${hoveredLane === index ? 'border-ember bg-ember/10' : 'border-line'}`}
						>
							<span className="font-display">{battlefield.name}</span>
							<span className="text-xs text-ash">{battlefield.rule}</span>
							{species && (
								<motion.button
									key={species}
									type="button"
									drag
									dragSnapToOrigin
									onDragStart={() => setSelectedSpecies(null)}
									whileDrag={{ scale: 1.05, zIndex: 10 }}
									onDrag={(_event, info) => setHoveredLane(findLaneAt(info.point))}
									onDragEnd={(_event, info) => {
										const target = findLaneAt(info.point)
										setHoveredLane(null)
										if (target !== null) assignSpeciesToLane(target, species)
									}}
									onTap={() => tapSpecies(index, species)}
									aria-pressed={selectedSpecies === species}
									className={`relative mt-2 flex cursor-grab touch-none flex-col rounded-md border-2 bg-panel px-3 py-2 text-left active:cursor-grabbing ${selectedSpecies === species ? 'ring-2 ring-ember ring-offset-2 ring-offset-ink' : ''}`}
									style={{ borderColor: SPECIES_COLOR[species] }}
								>
									<span className="font-display text-lg font-semibold" style={{ color: SPECIES_COLOR[species] }}>
										{getSpeciesName(species)}
									</span>
									{player?.subfactions[species] && (
										<span className="text-xs text-ash">{getSubfactionName(player.subfactions[species] ?? '')}</span>
									)}
								</motion.button>
							)}
						</div>
					)
				})}
			</div>
			<button type="button" className={CONFIRM_BUTTON_CLASS} onClick={() => onConfirm(order)}>
				Confirm Banners
			</button>
		</section>
	)
}

export const Setup = ({
	snapshot,
	view,
	connection,
}: {
	snapshot: Snapshot
	view: View
	connection: ConnectionApi
}) => {
	const opponentName = snapshot.seats[view.opponent]?.name ?? 'your opponent'
	const [detailDefId, setDetailDefId] = useState<string | null>(null)
	const [inspected, setInspected] = useState<SpeciesId>(view.players[view.viewer]?.species[0] ?? 'indentured')
	const [isHowToPlayOpen, setHowToPlayOpen] = useState(false)
	const getOwnerOfSpecies = (species: SpeciesId) => view.players.findIndex((player) => player.species.includes(species))
	const getChosenSubfactionForSpecies = (species: SpeciesId) =>
		view.players[getOwnerOfSpecies(species)]?.subfactions[species]
	const listedSpecies =
		view.phase === 'banners' ? SPECIES.filter((species) => getOwnerOfSpecies(species.id) !== -1) : SPECIES
	const inspectedSpecies = listedSpecies.some((species) => species.id === inspected)
		? inspected
		: (listedSpecies[0]?.id ?? inspected)
	const pending = view.pending
	const myPrompt = pending?.forViewer ? pending.prompt : null

	const submitMatching = (matches: (option: OptionView) => boolean) => {
		const index = pending?.options.findIndex(matches) ?? -1
		if (index === -1) throw new Error('No engine option matches this choice')
		connection.sendMove([index])
	}
	const draftIndex =
		myPrompt === 'draftSpecies'
			? (pending?.options.findIndex((option) => option.kind === 'species' && option.species === inspectedSpecies) ?? -1)
			: -1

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
					Your pick. Choose a species from the list, read its cards, then draft it.
				</p>
			)}
			{myPrompt === 'chooseSubfactions' && (
				<SubfactionPicker
					view={view}
					onConfirm={(picks) =>
						submitMatching(
							(option) => option.kind === 'subfactions' && option.picks.every((pick, index) => pick === picks[index]),
						)
					}
				/>
			)}
			{myPrompt === 'assignBanners' && (
				<BannerPicker
					view={view}
					onConfirm={(order) =>
						submitMatching(
							(option) => option.kind === 'banners' && option.order.every((species, index) => species === order[index]),
						)
					}
				/>
			)}
			{connection.error && <p className="text-sm text-blood">{connection.error}</p>}

			<div className="grid gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
				<nav className="grid grid-cols-2 gap-1.5 self-start sm:grid-cols-3 lg:grid-cols-1" aria-label="Species">
					{listedSpecies.map((species) => {
						const owner = getOwnerOfSpecies(species.id)
						const chosenSubfaction = getChosenSubfactionForSpecies(species.id)
						const isInspected = inspectedSpecies === species.id
						return (
							<button
								key={species.id}
								type="button"
								onClick={() => setInspected(species.id)}
								aria-pressed={isInspected}
								className={`flex flex-col gap-0.5 rounded-lg border-l-4 px-3 py-2 text-left transition-colors ${isInspected ? 'bg-panel-raised' : 'bg-panel/60 hover:bg-panel'} ${owner !== -1 && owner !== view.viewer ? 'opacity-55' : ''}`}
								style={{ borderColor: SPECIES_COLOR[species.id] }}
							>
								<span
									className="font-display text-lg leading-tight font-semibold tracking-wide"
									style={{ color: SPECIES_COLOR[species.id] }}
								>
									{species.name}
								</span>
								<span className="text-xs text-ash">
									{owner === -1 ? 'Available' : owner === view.viewer ? 'Yours' : `Taken by ${opponentName}`}
									{chosenSubfaction ? `, ${getSubfactionName(chosenSubfaction)}` : ''}
								</span>
							</button>
						)
					})}
				</nav>
				<SpeciesDetail
					onOpenDetail={setDetailDefId}
					species={inspectedSpecies}
					chosenSubfaction={getChosenSubfactionForSpecies(inspectedSpecies)}
					onDraft={draftIndex === -1 ? null : () => connection.sendMove([draftIndex])}
				/>
			</div>

			{view.lanes.length > 0 && myPrompt !== 'assignBanners' && (
				<section className="grid gap-3 md:grid-cols-3" aria-label="Battlefields">
					{view.lanes.map((lane) => {
						const battlefield = getBattlefieldInfo(lane.battlefield ?? '')
						return (
							<div key={lane.battlefield} className="rounded-lg border border-line bg-panel p-3">
								<h2 className="font-display">{battlefield.name}</h2>
								<p className="text-sm text-ash">{battlefield.rule}</p>
							</div>
						)
					})}
				</section>
			)}
			{detailDefId && <CardDetail defId={detailDefId} onClose={() => setDetailDefId(null)} />}
			{isHowToPlayOpen && <HowToPlay onClose={() => setHowToPlayOpen(false)} />}
		</main>
	)
}
