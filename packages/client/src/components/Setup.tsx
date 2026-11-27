import { CARDS, SPECIES, type SpeciesId } from '@attrition/engine'
import type { Snapshot } from '@attrition/server/protocol'
import { useState } from 'react'
import { getBattlefieldInfo, getSpeciesName, getSubfactionName, SPECIES_COLOR } from '../cards.ts'
import type { ConnectionApi } from '../connection.ts'
import { getLaneNames, type OptionView, type View } from '../prompts.ts'
import { SPECIES_INFO } from '../species-info.ts'
import { Card } from './Card.tsx'

const PHASE_TITLE: Record<string, string> = {
	draft: 'Draft',
	subfactions: 'Sub-factions',
	banners: 'Banners',
}

const PANEL_CLASS = 'flex flex-col gap-3 rounded-lg border border-ember/60 bg-panel p-4'
const CONFIRM_BUTTON_CLASS = 'self-start rounded-md bg-ember px-4 py-2 text-sm font-semibold text-ink'

const getSpeciesDef = (id: SpeciesId) => SPECIES.find((entry) => entry.id === id)

const CardRow = ({ species, group }: { species: SpeciesId; group: string }) => (
	<div className="flex flex-wrap gap-2">
		{CARDS.filter((card) => card.species === species && card.group === group).map((card) => (
			<Card key={card.id} defId={card.id} faceUp />
		))}
	</div>
)

const SpeciesDetail = ({ species }: { species: SpeciesId }) => {
	const definition = getSpeciesDef(species)
	const info = SPECIES_INFO[species]
	if (!definition) return null
	return (
		<section
			className="flex flex-col gap-4 rounded-lg border bg-panel p-4"
			style={{ borderColor: SPECIES_COLOR[species] }}
			aria-label={`${definition.name} cards`}
		>
			<header className="flex flex-col gap-1">
				<h2 className="font-display text-xl" style={{ color: SPECIES_COLOR[species] }}>
					{definition.name}
				</h2>
				<p className="text-sm text-ash italic">{info.tagline}</p>
				<p className="text-sm">{info.summary}</p>
			</header>
			<div className="flex flex-col gap-2">
				<h3 className="text-xs tracking-widest text-ash uppercase">Core · always in the deck</h3>
				<CardRow species={species} group="core" />
			</div>
			<div className="grid gap-4 xl:grid-cols-2">
				{definition.subfactions.map((subfaction) => (
					<div key={subfaction} className="flex flex-col gap-2">
						<h3 className="text-xs tracking-widest text-ash uppercase">{getSubfactionName(subfaction)}</h3>
						<p className="text-sm">{info.subfactions[subfaction]}</p>
						<CardRow species={species} group={subfaction} />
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

const BannerPicker = ({
	view,
	laneNames,
	onConfirm,
}: {
	view: View
	laneNames: string[]
	onConfirm: (order: SpeciesId[]) => void
}) => {
	const player = view.players[view.viewer]
	const [order, setOrder] = useState<SpeciesId[]>(player?.species ?? [])
	const assignSpeciesToLane = (lane: number, species: SpeciesId) =>
		setOrder((current) => {
			const next = [...current]
			const previousLane = next.indexOf(species)
			next[previousLane] = next[lane] ?? species
			next[lane] = species
			return next
		})
	return (
		<section className={PANEL_CLASS} aria-label="Assign Banners">
			<h2 className="font-display text-ember">Assign a Banner to each lane</h2>
			<p className="text-sm text-ash">Face-up cards can only be played in the lane carrying their species.</p>
			<div className="grid gap-3 md:grid-cols-3">
				{view.lanes.map((lane, index) => {
					const battlefield = getBattlefieldInfo(lane.battlefield ?? '')
					const species = order[index]
					return (
						<label key={lane.battlefield} className="flex flex-col gap-1 rounded-md border border-line bg-ink/50 p-3">
							<span className="text-[10px] tracking-widest text-ash uppercase">{laneNames[index]}</span>
							<span className="font-display">{battlefield.name}</span>
							<span className="text-xs text-ash">{battlefield.rule}</span>
							<select
								value={species}
								onChange={(event) => assignSpeciesToLane(index, event.target.value as SpeciesId)}
								className="mt-2 rounded-md border bg-panel px-2 py-1.5 text-sm"
								style={{ borderColor: species ? SPECIES_COLOR[species] : undefined }}
							>
								{(player?.species ?? []).map((id) => (
									<option key={id} value={id}>
										{getSpeciesName(id)}
										{player?.subfactions[id] ? ` · ${getSubfactionName(player.subfactions[id] ?? '')}` : ''}
									</option>
								))}
							</select>
						</label>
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
	const laneNames = getLaneNames(view)
	const opponentName = snapshot.seats[view.opponent]?.name ?? 'your opponent'
	const [inspected, setInspected] = useState<SpeciesId>(view.players[view.viewer]?.species[0] ?? 'indentured')
	const getOwnerOfSpecies = (species: SpeciesId) => view.players.findIndex((player) => player.species.includes(species))
	const pending = view.pending
	const myPrompt = pending?.forViewer ? pending.prompt : null

	const submitMatching = (matches: (option: OptionView) => boolean) => {
		const index = pending?.options.findIndex(matches) ?? -1
		if (index === -1) throw new Error('No engine option matches this choice')
		connection.sendMove([index])
	}
	const getDraftIndexForSpecies = (species: SpeciesId) =>
		myPrompt === 'draftSpecies'
			? (pending?.options.findIndex((option) => option.kind === 'species' && option.species === species) ?? -1)
			: -1

	return (
		<main className="flex flex-col gap-6 px-4 py-8 lg:px-16">
			<header className="flex flex-wrap items-baseline justify-between gap-2">
				<h1 className="font-display text-3xl">{PHASE_TITLE[view.phase] ?? 'Setup'}</h1>
				<span className="text-sm text-ash">Room {snapshot.code}</span>
			</header>

			{pending && !pending.forViewer && (
				<p className="rounded-md border border-line bg-panel px-4 py-3 text-ash" aria-live="polite">
					Waiting for {opponentName}…
				</p>
			)}
			{myPrompt === 'draftSpecies' && (
				<p className="rounded-md border border-ember/60 bg-panel px-4 py-3 text-ember" aria-live="polite">
					Your pick. Read a species below, then press Draft on its tile.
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
					laneNames={laneNames}
					onConfirm={(order) =>
						submitMatching(
							(option) => option.kind === 'banners' && option.order.every((species, index) => species === order[index]),
						)
					}
				/>
			)}
			{connection.error && <p className="text-sm text-blood">{connection.error}</p>}

			<section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6" aria-label="Species">
				{SPECIES.map((species) => {
					const owner = getOwnerOfSpecies(species.id)
					const chosenSubfaction = owner === -1 ? undefined : view.players[owner]?.subfactions[species.id]
					const draftIndex = getDraftIndexForSpecies(species.id)
					return (
						<div
							key={species.id}
							className={`flex flex-col gap-2 rounded-lg border bg-panel p-3 ${inspected === species.id ? 'ring-2 ring-bone/60' : ''}`}
							style={{ borderColor: owner === -1 ? 'var(--color-line)' : SPECIES_COLOR[species.id] }}
						>
							<button
								type="button"
								onClick={() => setInspected(species.id)}
								aria-pressed={inspected === species.id}
								className="flex flex-col gap-1 text-left"
							>
								<span className="font-display text-sm" style={{ color: SPECIES_COLOR[species.id] }}>
									{species.name}
								</span>
								<span className="text-xs text-ash">{SPECIES_INFO[species.id].summary}</span>
								<span className="text-xs">
									{owner === -1 ? 'Available' : owner === view.viewer ? 'Yours' : opponentName}
									{chosenSubfaction ? ` · ${getSubfactionName(chosenSubfaction)}` : ''}
								</span>
							</button>
							{draftIndex !== -1 && (
								<button
									type="button"
									onClick={() => connection.sendMove([draftIndex])}
									aria-label={`Draft ${species.name}`}
									className="rounded-md bg-ember px-3 py-1.5 text-sm font-semibold text-ink"
								>
									Draft
								</button>
							)}
						</div>
					)
				})}
			</section>

			<SpeciesDetail species={inspected} />

			{view.lanes.length > 0 && myPrompt !== 'assignBanners' && (
				<section className="grid gap-3 md:grid-cols-3" aria-label="Battlefields">
					{view.lanes.map((lane, index) => {
						const battlefield = getBattlefieldInfo(lane.battlefield ?? '')
						return (
							<div key={lane.battlefield} className="rounded-lg border border-line bg-panel p-3">
								<span className="text-[10px] tracking-widest text-ash uppercase">{laneNames[index]}</span>
								<h2 className="font-display">{battlefield.name}</h2>
								<p className="text-sm text-ash">{battlefield.rule}</p>
							</div>
						)
					})}
				</section>
			)}
		</main>
	)
}
