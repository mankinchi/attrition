export type PlayerId = 0 | 1
export type LaneIndex = 0 | 1 | 2
export type Facing = 'up' | 'down'

export type SpeciesId =
	| 'indentured'
	| 'murmur'
	| 'tidebound'
	| 'sepsis'
	| 'gorrak'
	| 'chronoliths'
	| 'unbound'
	| 'drowned'
	| 'wearers'
	| 'rustborn'
	| 'watch'
	| 'remnant'

export type SpeciesDef = {
	id: SpeciesId
	name: string
	subfactions: [string, string]
}

export type CardFilter = {
	side?: 'own' | 'opposing' | 'any'
	lane?: 'this' | 'any'
	reach?: 'uncovered' | 'covered' | 'any'
	facing?: Facing
	other?: boolean
	species?: 'same' | 'other'
	printedMax?: number
	maxValue?: number | 'lastValue'
}

export type Condition =
	| { kind: 'selfCovered' }
	| { kind: 'handAtMost'; count: number }
	| { kind: 'aheadInLane' }
	| { kind: 'notAheadInLane' }
	| { kind: 'speciesFaceUpAtLeast'; count: number }
	| { kind: 'fewerMarks' }

export type Effect =
	| { kind: 'draw'; count: number; condition?: Condition }
	| { kind: 'discard'; count: number; discarder: 'self' | 'opponent' }
	| { kind: 'discardThenDraw'; max: number; bonus: number }
	| { kind: 'playFromHand'; facing: Facing; optional: boolean; species?: 'same' | 'other' }
	| { kind: 'playFromScrap'; facing: Facing; printedMax: number }
	| { kind: 'scrapToHand' }
	| { kind: 'destroy'; target: CardFilter; optional?: boolean; andThen?: Effect[]; otherwise?: Effect[] }
	| { kind: 'destroyUnder'; andThen: Effect[] }
	| { kind: 'destroySelf' }
	| { kind: 'flip'; target: CardFilter; to?: Facing; optional?: boolean }
	| { kind: 'flipSelf'; to: Facing; optional: boolean }
	| { kind: 'flipAll'; target: CardFilter; to: Facing }
	| { kind: 'tuckFromDeck' }
	| { kind: 'stealTopDeck' }
	| { kind: 'stealFromHandThenGive' }
	| { kind: 'stealFromField'; target: CardFilter }
	| { kind: 'playFromDeckTop'; look: number; species?: 'same' }
	| { kind: 'shift'; target: CardFilter | 'self'; optional?: boolean; notIntoThisLane?: boolean }
	| { kind: 'collapse' }
	| { kind: 'swapWithOpposing' }
	| { kind: 'realign'; whose?: 'opposing' }
	| { kind: 'recall'; target: CardFilter; resolveSurge?: boolean }
	| { kind: 'copySurge'; target: CardFilter; asOwn?: boolean }
	| { kind: 'lookAt'; target: CardFilter }
	| { kind: 'lookHandShuffleOne' }
	| { kind: 'lookOpponentHand' }
	| { kind: 'millTopOptional' }
	| { kind: 'recoverSelf' }

export type ValueAmount =
	| number
	| { per: 'cardsUnderSelf'; amount: number }
	| { per: 'opposingUncoveredPrinted' }
	| { per: ValueCount; every: number; amount: number }

export type ValueCount =
	| 'ownScrap'
	| 'ownHand'
	| 'ownMarks'
	| 'otherOwnSpeciesFaceUp'
	| 'faceUpNonSpeciesInStack'
	| 'emptyOwnLanes'

export type LaneTotalCount = 'ownStackCards' | 'faceDownInLane' | 'ownSpeciesFaceUp'

export type GameEventTrigger =
	| 'ownFaceDownFlippedUp'
	| 'ownCardDestroyed'
	| 'opponentDiscards'
	| 'youWinLane'
	| 'youRecall'
	| 'youShift'
	| 'selfCleared'
	| 'anyLaneCleared'
	| 'opponentWinsLane'
	| 'selfCovered'
	| 'selfDestroyed'

export type Ability =
	| { kind: 'modifyValue'; applies: 'self' | CardFilter; amount: ValueAmount; condition?: Condition }
	| { kind: 'faceDownBonus'; amount: number; lane: 'this' | 'any' }
	| { kind: 'laneTotal'; count: LaneTotalCount; every: number; amount: number }
	| { kind: 'protect'; applies: 'self' | 'ownCoveredInLane' }
	| { kind: 'forbidOpposingFaceDown' }
	| { kind: 'allowFaceUpOthers' }
	| { kind: 'doubleTimed' }
	| { kind: 'resupplyBonus'; amount: number }
	| { kind: 'seeTopOfDeck' }
	| { kind: 'timed'; timing: 'startOfTurn' | 'endOfTurn'; effects: Effect[]; condition?: Condition }
	| { kind: 'onEvent'; event: GameEventTrigger; effects: Effect[] }

export type CardDef = {
	id: string
	name: string
	species: SpeciesId
	group: string
	value: number
	presence?: Ability[]
	surge?: Effect[]
	stance?: Ability[]
	restriction?: { minOwnStack: number }
}

export type BattlefieldRule =
	| { kind: 'noShift' }
	| { kind: 'thresholdBonus'; amount: number }
	| { kind: 'surgeTwice' }
	| { kind: 'noStance' }
	| { kind: 'noPresence' }
	| { kind: 'uncoveredBonus'; amount: number }
	| { kind: 'winnerDraws'; count: number }
	| { kind: 'faceDownBonus'; amount: number }
	| { kind: 'leaderSeesHand' }
	| { kind: 'noFaceDown' }

export type BattlefieldDef = { id: string; name: string; rule: BattlefieldRule }

export type CardInstance = { uid: string; defId: string; owner: PlayerId }
export type FieldCard = { uid: string; faceUp: boolean }

export type Lane = { battlefield: string; stacks: [FieldCard[], FieldCard[]] }

export type PlayerState = {
	species: SpeciesId[]
	subfactions: Partial<Record<SpeciesId, string>>
	banners: SpeciesId[]
	hand: string[]
	deck: string[]
	scrap: string[]
	marks: [boolean, boolean, boolean]
}

export type EffectContext = {
	controller: PlayerId
	source?: string
	lane?: LaneIndex
	lastValue?: number
}

export type WorkItem = {
	effect: Effect
	ctx: EffectContext
	stage: number
	chosen?: Option[]
	memo?: string[]
}

export type AbilitySlot = 'presence' | 'stance'

export type QueuedTrigger =
	| { kind: 'surge'; uid: string }
	| { kind: 'ability'; ctx: EffectContext & { source: string }; slot: AbilitySlot; abilityIndex: number }

export type Step = StepKind & { chosen?: Option[] }

type StepKind =
	| { kind: 'draftPick' }
	| { kind: 'chooseSubfactions'; player: PlayerId }
	| { kind: 'revealBattlefields' }
	| { kind: 'assignBanners'; player: PlayerId }
	| { kind: 'deal' }
	| { kind: 'laneCheck' }
	| { kind: 'winLane'; lane: LaneIndex }
	| { kind: 'clearLane'; lane: LaneIndex }
	| { kind: 'victoryCheck' }
	| { kind: 'startOfTurn' }
	| { kind: 'timed'; source: string; abilityIndex: number; slot: AbilitySlot; repeat?: boolean }
	| { kind: 'battlefieldTimed'; lane: LaneIndex }
	| { kind: 'action' }
	| { kind: 'endOfTurn' }
	| { kind: 'cull' }
	| { kind: 'passTurn' }

export type Option =
	| { kind: 'card'; uid: string }
	| { kind: 'lane'; lane: LaneIndex }
	| { kind: 'play'; uid: string; lane: LaneIndex; faceUp: boolean }
	| { kind: 'resupply' }
	| { kind: 'species'; species: SpeciesId }
	| { kind: 'subfactions'; picks: string[] }
	| { kind: 'banners'; order: SpeciesId[] }

export type ChoicePrompt =
	| 'draftSpecies'
	| 'chooseSubfactions'
	| 'assignBanners'
	| 'mainAction'
	| 'winLane'
	| 'cull'
	| 'chooseTarget'
	| 'chooseLane'
	| 'chooseDiscard'
	| 'chooseFromScrap'
	| 'chooseFromDeck'
	| 'chooseDeckTop'
	| 'chooseToGive'
	| 'chooseFromHand'
	| 'confirm'

export type Choice = {
	player: PlayerId
	prompt: ChoicePrompt
	options: Option[]
	min: number
	max: number
	ordered: boolean
	revealsOptions: boolean
	resume: WorkItem | null
}

export type GameEvent = {
	kind: string
	player?: PlayerId
	data?: Record<string, unknown>
	secret?: { for: PlayerId; data: Record<string, unknown> }
}

export type DraftState = { pickIndex: number; firstDrafter: PlayerId }

export type GameState = {
	rng: number[]
	phase: 'draft' | 'subfactions' | 'banners' | 'play' | 'over'
	turn: number
	active: PlayerId
	firstPlayer: PlayerId
	cards: Record<string, CardInstance>
	players: [PlayerState, PlayerState]
	lanes: Lane[]
	draft: DraftState
	steps: Step[]
	work: WorkItem[]
	queue: QueuedTrigger[]
	pending: Choice | null
	resolutions: number
	alwaysAsk: [boolean, boolean]
	winner: PlayerId | 'draw' | null
	events: GameEvent[]
}

export type Action = { player: PlayerId; picks: number[] }

export type Loadout = {
	battlefields: string[]
	players: [PlayerLoadout, PlayerLoadout]
	firstPlayer: PlayerId
}

export type PlayerLoadout = {
	species: SpeciesId[]
	subfactions: Partial<Record<SpeciesId, string>>
	banners: SpeciesId[]
}
