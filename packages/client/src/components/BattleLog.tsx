import { CARDS } from '@attrition/engine'
import type { Snapshot } from '@attrition/server/protocol'
import { useEffect, useRef } from 'react'
import { getBattlefieldInfo, SPECIES_COLOR } from '../cards.ts'
import type { ConnectionApi } from '../connection.ts'
import { formatLogEntry } from '../events.ts'
import type { View } from '../prompts.ts'
import { CardTip } from './CardTip.tsx'

const LOG_ICON: Record<string, { icon: string; className: string }> = {
	play: { icon: '▸', className: 'text-bone' },
	draw: { icon: '+', className: 'text-verdant' },
	surge: { icon: '⚡', className: 'text-ember' },
	trigger: { icon: '◈', className: 'text-ember' },
	destroy: { icon: '✕', className: 'text-blood' },
	clear: { icon: '✕', className: 'text-blood' },
	flip: { icon: '↻', className: 'text-ash' },
	steal: { icon: '⇄', className: 'text-blood' },
	swap: { icon: '⇄', className: 'text-ash' },
	claim: { icon: '◆', className: 'text-ember' },
	breach: { icon: '◆', className: 'text-blood' },
}

const CARD_BY_NAME = new Map(CARDS.map((card) => [card.name, card]))

const escapeForPattern = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const BattleLog = ({
	snapshot,
	view,
	connection,
	onOpenDetail,
}: {
	snapshot: Snapshot
	view: View
	connection: ConnectionApi
	onOpenDetail: (defId: string) => void
}) => {
	const listRef = useRef<HTMLOListElement>(null)
	const playerNames = snapshot.seats.map((seat) => seat?.name ?? 'Opponent')
	const laneNames = view.lanes.map((lane) => getBattlefieldInfo(lane.battlefield ?? '').name)
	const context = { viewer: view.viewer, names: playerNames, laneNames, known: connection.knownCards }
	const namePattern = new RegExp(
		`(?<!\\w)(${[...CARD_BY_NAME.keys(), ...playerNames, ...laneNames, 'You']
			.filter(Boolean)
			.toSorted((a, b) => b.length - a.length)
			.map(escapeForPattern)
			.join('|')})(?!\\w)`,
	)
	const lines = connection.log.flatMap((entry) => {
		const text = formatLogEntry(entry, context)
		return text ? [{ id: entry.id, kind: entry.kind, text }] : []
	})
	const lastLineId = lines.at(-1)?.id
	useEffect(() => {
		const list = listRef.current
		if (list) list.scrollTop = list.scrollHeight
	}, [lastLineId])

	return (
		<section className="flex min-h-0 flex-1 flex-col gap-2" aria-label="Battle log">
			<h2 className="font-display text-base font-semibold tracking-wide text-ash">Battle log</h2>
			<ol ref={listRef} className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto text-xs leading-relaxed">
				{lines.map((line) => {
					if (line.text.startsWith('—')) {
						return (
							<li
								key={line.id}
								className="mt-1 border-t border-line/60 pt-1 font-display text-sm tracking-wide text-ash"
							>
								{line.text}
							</li>
						)
					}
					const icon = LOG_ICON[line.kind]
					return (
						<li key={line.id} className="flex gap-1.5">
							<span className={`w-3 shrink-0 text-center ${icon?.className ?? ''}`} aria-hidden="true">
								{icon?.icon}
							</span>
							<span className="text-ash">
								{line.text.split(namePattern).map((part, index) => {
									if (index % 2 === 0) return part
									const card = CARD_BY_NAME.get(part)
									if (!card) {
										return (
											<strong key={index} className="font-semibold text-bone">
												{part}
											</strong>
										)
									}
									return (
										<CardTip key={index} defId={card.id} onOpenDetail={onOpenDetail}>
											<span className="font-semibold" style={{ color: SPECIES_COLOR[card.species] }}>
												{part}
											</span>
										</CardTip>
									)
								})}
							</span>
						</li>
					)
				})}
			</ol>
		</section>
	)
}
