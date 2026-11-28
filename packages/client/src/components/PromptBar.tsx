import type { Pending, View } from '../prompts.ts'
import { Card } from './Card.tsx'
import { Modal } from './Modal.tsx'

const PROMPT_TITLE: Record<Pending['prompt'], string> = {
	draftSpecies: 'Draft a species',
	chooseSubfactions: 'Choose a sub-faction for each species',
	assignBanners: 'Assign your Banners to the battlefields',
	mainAction: 'Your move',
	winLane: 'Win a battlefield',
	cull: 'Discard down to 5 cards',
	chooseTarget: 'Choose a target',
	chooseLane: 'Choose a battlefield',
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
	selected: number[]
	activePlayUid: string | null
	onToggle: (index: number) => void
	onSubmit: (picks: number[]) => void
	onSelectPlayCard: (uid: string) => void
}

export const PromptBar = ({
	view,
	pending,
	selected,
	activePlayUid,
	onToggle,
	onSubmit,
	onSelectPlayCard,
}: PromptBarProps) => {
	if (!pending.forViewer || pending.prompt === 'mainAction' || pending.prompt === 'winLane') return null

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
	const canConfirm = selected.length >= pending.min && selected.length <= pending.max
	const canSkip = pending.min === 0 && isPlayChoice
	const needsConfirm = !isSingle && !isPlayChoice
	const hasOffBoard = offBoardCards.length > 0 || offBoardPlays.length > 0
	const title = PROMPT_TITLE[pending.prompt]

	const pickCount = needsConfirm && (
		<span className="text-xs text-ash">
			Pick {pending.min === pending.max ? pending.min : `${pending.min}–${pending.max}`}
			{pending.ordered ? ', in order' : ''}
		</span>
	)
	const offBoard = hasOffBoard && (
		<div className="flex flex-wrap justify-center gap-2">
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
	)
	const actions = (canSkip || needsConfirm) && (
		<div className="flex flex-wrap justify-end gap-2">
			{canSkip && (
				<button
					type="button"
					onClick={() => onSubmit([])}
					className="rounded-md border border-line px-3 py-1.5 text-sm text-ash hover:border-ash"
				>
					Skip
				</button>
			)}
			{needsConfirm && (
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
	)

	if (hasOffBoard && !activePlayUid) {
		return (
			<Modal title={title}>
				{pickCount}
				{offBoard}
				{actions}
			</Modal>
		)
	}
	return (
		<section
			className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border-2 border-ember/70 bg-panel/95 px-4 py-2 shadow-xl shadow-black/70"
			aria-live="polite"
		>
			<h2 className="font-display text-lg font-semibold tracking-wide text-ember">{title}</h2>
			{pickCount}
			{actions}
		</section>
	)
}
