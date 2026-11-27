import { describeOption, type OptionView, type Pending } from '../prompts.ts'

const PROMPT_TITLE: Record<Pending['prompt'], string> = {
	draftSpecies: 'Draft a species',
	chooseSubfactions: 'Choose a sub-faction for each species',
	assignBanners: 'Assign your Banners to the lanes',
	mainAction: 'Play a card, or Resupply',
	winLane: 'Choose which lane to win',
	cull: 'Discard down to 5 cards',
	chooseTarget: 'Choose a target',
	chooseLane: 'Choose a lane',
	chooseDiscard: 'Choose cards to discard',
	chooseFromScrap: 'Choose a card from your scrap',
	chooseToKeep: 'Choose cards to keep',
	chooseDeckTop: 'Order these cards, first goes on top',
	chooseToGive: 'Choose a card to give away',
	chooseFromHand: 'Choose a card',
	confirm: 'Use this optional effect?',
}

type PromptBarProps = {
	pending: Pending
	laneNames: string[]
	selected: number[]
	selectedHandUid: string | null
	waitingFor: string
	onToggle: (index: number) => void
	onSubmit: (picks: number[]) => void
}

const isMainActionChoice = (option: OptionView, selectedHandUid: string | null) =>
	option.kind === 'resupply' || (option.kind === 'play' && option.uid === selectedHandUid)

export const PromptBar = ({
	pending,
	laneNames,
	selected,
	selectedHandUid,
	waitingFor,
	onToggle,
	onSubmit,
}: PromptBarProps) => {
	if (!pending.forViewer) {
		return (
			<div className="rounded-md border border-line bg-panel px-4 py-3 text-ash" aria-live="polite">
				Waiting for {waitingFor}…
			</div>
		)
	}

	const isMainAction = pending.prompt === 'mainAction'
	const isSingle = pending.min === 1 && pending.max === 1
	const options = pending.options
		.map((option, index) => ({ option, index }))
		.filter(({ option }) => !isMainAction || isMainActionChoice(option, selectedHandUid))
	const canConfirm = selected.length >= pending.min && selected.length <= pending.max

	return (
		<section className="flex flex-col gap-2 rounded-md border border-ember/60 bg-panel px-4 py-3" aria-live="polite">
			<div className="flex flex-wrap items-baseline justify-between gap-2">
				<h2 className="font-display text-base text-ember">{PROMPT_TITLE[pending.prompt]}</h2>
				{!isSingle && !isMainAction && (
					<span className="text-xs text-ash">
						Pick {pending.min === pending.max ? pending.min : `${pending.min}–${pending.max}`}
						{pending.ordered ? ', in order' : ''}
					</span>
				)}
			</div>
			{isMainAction && !selectedHandUid && (
				<p className="text-sm text-ash">Select a card in your hand to see where it can go.</p>
			)}
			<div className="flex flex-wrap gap-2">
				{options.map(({ option, index }) => {
					const position = selected.indexOf(index)
					return (
						<button
							key={index}
							type="button"
							onClick={() => onToggle(index)}
							className={`rounded-md border px-3 py-1.5 text-sm transition ${
								position >= 0 ? 'border-ember bg-ember/15 text-bone' : 'border-line hover:border-ember'
							}`}
						>
							{pending.ordered && position >= 0 ? `${position + 1}. ` : ''}
							{describeOption(option, laneNames)}
						</button>
					)
				})}
				{!isSingle && (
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
