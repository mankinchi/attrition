import { describeOption, type Pending, type View } from '../prompts.ts'
import { Card } from './Card.tsx'

const PROMPT_TITLE: Record<Pending['prompt'], string> = {
	draftSpecies: 'Draft a species',
	chooseSubfactions: 'Choose a sub-faction for each species',
	assignBanners: 'Assign your Banners to the lanes',
	mainAction: 'Your move',
	winLane: 'Win a lane',
	cull: 'Discard down to 5 cards',
	chooseTarget: 'Choose a target',
	chooseLane: 'Choose a lane',
	chooseDiscard: 'Choose cards to discard',
	chooseFromScrap: 'Choose a card from your scrap',
	chooseFromDeck: 'Play a card from your deck',
	chooseDeckTop: 'Order these cards, first goes on top',
	chooseToGive: 'Choose a card to give away',
	chooseFromHand: 'Choose a card',
	confirm: 'Use this optional effect?',
}

type PromptBarProps = {
	view: View
	pending: Pending
	laneNames: string[]
	selected: number[]
	activePlayUid: string | null
	waitingFor: string
	onToggle: (index: number) => void
	onSubmit: (picks: number[]) => void
	onSelectPlayCard: (uid: string) => void
}

const getHint = (pending: Pending, isPlayChoice: boolean, activePlayUid: string | null) => {
	if (isPlayChoice) {
		return activePlayUid
			? 'Click a lane to play it there, or click the card again to put it back.'
			: 'Drag a card onto a lane, or tap it and then a lane. To play it face-down, right-click it, press F or use its flip button.'
	}
	if (pending.prompt === 'winLane') return 'Click a lane to win it.'
	if (pending.options.some((option) => option.kind === 'card' || option.kind === 'hiddenCard')) {
		return 'Click a highlighted card.'
	}
	return null
}

export const PromptBar = ({
	view,
	pending,
	laneNames,
	selected,
	activePlayUid,
	waitingFor,
	onToggle,
	onSubmit,
	onSelectPlayCard,
}: PromptBarProps) => {
	if (!pending.forViewer) {
		return (
			<div className="rounded-md border border-line bg-panel px-4 py-3 text-ash" aria-live="polite">
				Waiting for {waitingFor}…
			</div>
		)
	}

	const isPlayChoice = pending.options.some((option) => option.kind === 'play')
	const isSingle = pending.min === 1 && pending.max === 1
	const boardAndHandUids = new Set([
		...(view.players[view.viewer]?.hand ?? []).map((card) => card.uid),
		...view.lanes.flatMap((lane) =>
			lane.stacks.flatMap((stack) => stack.flatMap((card) => (card.uid ? [card.uid] : []))),
		),
	])
	const indexedOptions = pending.options.map((option, index) => ({ option, index }))
	const offBoardCards = indexedOptions.flatMap(({ option, index }) =>
		option.kind === 'card' && 'defId' in option && option.defId && !boardAndHandUids.has(option.uid)
			? [{ index, defId: option.defId }]
			: [],
	)
	const offBoardPlays = [
		...new Map(
			pending.options.flatMap((option) =>
				option.kind === 'play' && !boardAndHandUids.has(option.uid) && 'defId' in option && option.defId
					? [[option.uid, option.defId] as const]
					: [],
			),
		),
	]
	const chips = indexedOptions.filter(({ option }) => option.kind === 'resupply' || option.kind === 'lane')
	const canConfirm = selected.length >= pending.min && selected.length <= pending.max
	const hint = getHint(pending, isPlayChoice, activePlayUid)
	const marks = view.players[view.viewer]?.marks

	return (
		<section className="flex flex-col gap-2 rounded-md border border-ember/60 bg-panel px-4 py-3" aria-live="polite">
			<div className="flex flex-wrap items-baseline justify-between gap-2">
				<h2 className="font-display text-base text-ember">{PROMPT_TITLE[pending.prompt]}</h2>
				{!isSingle && !isPlayChoice && (
					<span className="text-xs text-ash">
						Pick {pending.min === pending.max ? pending.min : `${pending.min}–${pending.max}`}
						{pending.ordered ? ', in order' : ''}
					</span>
				)}
			</div>
			{hint && <p className="text-sm text-ash">{hint}</p>}

			{(offBoardCards.length > 0 || offBoardPlays.length > 0) && (
				<div className="flex flex-wrap gap-2">
					{offBoardCards.map(({ index, defId }) => {
						const position = selected.indexOf(index)
						return (
							<div key={index} className="relative">
								<Card defId={defId} selected={position >= 0} targetable onClick={() => onToggle(index)} />
								{pending.ordered && position >= 0 && (
									<span className="absolute top-1 left-1 z-10 flex size-6 items-center justify-center rounded-full bg-ember text-xs font-bold text-ink">
										{position + 1}
									</span>
								)}
							</div>
						)
					})}
					{offBoardPlays.map(([uid, defId]) => (
						<Card
							key={uid}
							defId={defId}

							targetable
							selected={uid === activePlayUid}
							onClick={() => onSelectPlayCard(uid)}
						/>
					))}
				</div>
			)}

			<div className="flex flex-wrap gap-2">
				{chips.map(({ option, index }) => (
					<button
						key={index}
						type="button"
						onClick={() => onToggle(index)}
						className={`rounded-md border px-3 py-1.5 text-sm transition ${
							selected.includes(index) ? 'border-ember bg-ember/15 text-bone' : 'border-line hover:border-ember'
						}`}
					>
						{option.kind === 'lane' && pending.prompt === 'winLane'
							? `${marks?.[option.lane] ? 'Breach' : 'Claim'} ${laneNames[option.lane]}`
							: describeOption(option, laneNames)}
					</button>
				))}
				{pending.min === 0 && isPlayChoice && (
					<button
						type="button"
						onClick={() => onSubmit([])}
						className="rounded-md border border-line px-3 py-1.5 text-sm text-ash hover:border-ash"
					>
						Skip
					</button>
				)}
				{!isSingle && !isPlayChoice && (
					<button
						type="button"
						disabled={!canConfirm}
						onClick={() => onSubmit(selected)}
						className="rounded-md bg-ember px-4 py-1.5 text-sm font-semibold text-ink disabled:opacity-40"
					>
						{selected.length === 0 && pending.min === 0 ? 'Skip' : 'Confirm'}
					</button>
				)}
			</div>
		</section>
	)
}
