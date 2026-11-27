import { CARDS, SPECIES, type SpeciesId } from '@attrition/engine'
import type { Snapshot } from '@attrition/server/protocol'
import { useState } from 'react'
import { getBattlefieldInfo, getSubfactionName, SPECIES_COLOR } from '../cards.ts'
import type { ConnectionApi } from '../connection.ts'
import { getLaneNames, type View } from '../prompts.ts'
import { SPECIES_INFO } from '../species-info.ts'
import { Card } from './Card.tsx'
import { PromptBar } from './PromptBar.tsx'

const PHASE_TITLE: Record<string, string> = {
	draft: 'Draft',
	subfactions: 'Sub-factions',
	banners: 'Banners',
}

const CardRow = ({ species, group }: { species: SpeciesId; group: string }) => (
	<div className="flex flex-wrap gap-2">
		{CARDS.filter((card) => card.species === species && card.group === group).map((card) => (
			<Card key={card.id} defId={card.id} faceUp />
		))}
	</div>
)

const SpeciesDetail = ({ species }: { species: SpeciesId }) => {
	const definition = SPECIES.find((entry) => entry.id === species)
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

	return (
		<main className="flex flex-col gap-6 px-4 py-8 lg:px-16">
			<header className="flex flex-wrap items-baseline justify-between gap-2">
				<h1 className="font-display text-3xl">{PHASE_TITLE[view.phase] ?? 'Setup'}</h1>
				<span className="text-sm text-ash">Room {snapshot.code}</span>
			</header>

			{view.pending && (
				<PromptBar
					pending={view.pending}
					laneNames={laneNames}
					selected={[]}
					selectedHandUid={null}
					waitingFor={opponentName}
					onToggle={(index) => connection.sendMove([index])}
					onSubmit={connection.sendMove}
				/>
			)}
			{connection.error && <p className="text-sm text-blood">{connection.error}</p>}

			<section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6" aria-label="Species">
				{SPECIES.map((species) => {
					const owner = getOwnerOfSpecies(species.id)
					const chosenSubfaction = owner === -1 ? undefined : view.players[owner]?.subfactions[species.id]
					return (
						<button
							key={species.id}
							type="button"
							onClick={() => setInspected(species.id)}
							aria-pressed={inspected === species.id}
							className={`flex flex-col gap-1 rounded-lg border bg-panel p-3 text-left transition hover:brightness-125 ${
								inspected === species.id ? 'ring-2 ring-bone/60' : ''
							}`}
							style={{ borderColor: owner === -1 ? 'var(--color-line)' : SPECIES_COLOR[species.id] }}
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
					)
				})}
			</section>

			<SpeciesDetail species={inspected} />

			{view.lanes.length > 0 && (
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
