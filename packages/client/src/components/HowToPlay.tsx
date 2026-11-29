import { FACE_DOWN_VALUE, HAND_SIZE, LANE_THRESHOLD, STARTING_HAND } from '@attrition/engine'
import type { ReactNode } from 'react'
import { Card } from './Card.tsx'
import { Modal } from './Modal.tsx'

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
	<section className="flex flex-col gap-2">
		<h3 className="font-display text-lg font-semibold tracking-wide text-bone">{title}</h3>
		{children}
	</section>
)

const LIST_CLASS = 'flex list-disc flex-col gap-1 pl-5'
const ORDERED_LIST_CLASS = 'flex list-decimal flex-col gap-1 pl-5'

export const HowToPlay = ({ onClose }: { onClose: () => void }) => (
	<Modal title="How to play" onClose={onClose}>
		<div className="flex w-full flex-col gap-5 text-sm leading-relaxed text-bone md:w-176">
			<p className="text-ash">
				Two commanders fight over three battlefields on a dying world. Mark all three battlefields before your opponent
				does.
			</p>

			<Section title="Goal">
				<p>
					Mark all 3 battlefields. Winning a battlefield you haven't marked yet marks it. Your marks and your opponent's
					are separate, so you can both mark the same battlefield.
				</p>
			</Section>

			<Section title="Your deck">
				<ul className={LIST_CLASS}>
					<li>Draft 3 species. Your opponent drafts 3 of the rest.</li>
					<li>For each species, choose one of its two sub-factions.</li>
					<li>Your deck is 18 cards: each species' 3 core cards plus its 3 sub-faction cards.</li>
				</ul>
			</Section>

			<Section title="Setup">
				<ol className={ORDERED_LIST_CLASS}>
					<li>Draft species: a random player drafts first, then picks go other, other, first, first, other.</li>
					<li>Both of you choose sub-factions in secret, then reveal them.</li>
					<li>3 random battlefields are revealed. Each one changes its own rules.</li>
					<li>
						Both of you secretly put one species in each battlefield as its <strong>Banner</strong>, then reveal.
					</li>
					<li>Shuffle and draw {STARTING_HAND}. The second drafter goes first.</li>
				</ol>
				<p className="text-ash">
					In the lobby you can skip the draft: <strong>Random species</strong> deals species at random, and{' '}
					<strong>Random all</strong> deals sub-factions at random too.
				</p>
			</Section>

			<Section title="Reading a card">
				<p>
					Every card has a <strong>value</strong> and up to three effects. Stacked cards overlap, so you can still read
					the top line of a buried card.
				</p>
				<div className="flex flex-wrap gap-3">
					<Card defId="IND-C1" />
					<Card defId="IND-C2" />
				</div>
				<ul className={LIST_CLASS}>
					<li>
						<strong>◈ Presence (top):</strong> always on while the card is face-up, even when it's buried.
					</li>
					<li>
						<strong>⚡ Surge (middle):</strong> fires the moment the card is revealed: played face-up, flipped face-up,
						or uncovered when the card above it leaves.
					</li>
					<li>
						<strong>⛨ Stance (bottom):</strong> on only while the card is face-up and on top of its stack.
					</li>
				</ul>
				<p>Face-down cards are worth {FACE_DOWN_VALUE} and do nothing. Only you know what yours are.</p>
				<p>
					Rule of thumb: <strong>if a card's middle goes from hidden to visible, it fires.</strong> A buried card
					flipped face-up waits until it's on top.
				</p>
			</Section>

			<Section title="Your turn">
				<ol className={ORDERED_LIST_CLASS}>
					<li>
						<strong>Check battlefields.</strong> If one of your battlefield totals is {LANE_THRESHOLD} or more (some
						battlefields change this) and higher than your opponent's, you win that battlefield (if several qualify, you
						pick one). Winning a battlefield is your whole turn: discard down to {HAND_SIZE} and pass.
					</li>
					<li>Otherwise, start-of-turn effects happen.</li>
					<li>
						Do one thing:
						<ul className={LIST_CLASS}>
							<li>
								<strong>Play</strong> a card on top of one of your stacks. Face-up only on the battlefield whose Banner
								is that card's species; face-down on any battlefield.
							</li>
							<li>
								<strong>Resupply:</strong> draw until you have {HAND_SIZE} cards.
							</li>
						</ul>
					</li>
					<li>End-of-turn effects happen. Then discard down to {HAND_SIZE} cards.</li>
				</ol>
				<p className="text-ash">If your hand is empty, you must Resupply.</p>
				<p className="text-ash">You don't draw at the start of your turn. Cards only come from Resupply and effects.</p>
			</Section>

			<Section title="Winning a battlefield">
				<ul className={LIST_CLASS}>
					<li>
						<strong>First time:</strong> you mark the battlefield. This is a <strong>Claim</strong>.
					</li>
					<li>
						<strong>Already marked:</strong> you <strong>Breach</strong> it and take the top card of your opponent's
						deck for the rest of the game. You can play it face-up on the battlefield where your opponent's Banner is
						its species.
					</li>
					<li>Either way, both sides of the battlefield go to the scrap and the battlefield starts fresh.</li>
				</ul>
				<p className="text-ash">
					Battlefields are only checked at the start of your turn, so your opponent always gets one turn to answer.
				</p>
			</Section>

			<Section title="Reaching covered cards">
				<p>
					Effects that pick or act on cards (flip, destroy, Recall, Shift, steal) only reach the <strong>top</strong>{' '}
					card of a stack unless they say <strong>"any card"</strong>. Covered cards still count toward your total, and
					their Presence stays on.
				</p>
			</Section>

			<Section title="Running out of cards">
				<p>When your deck runs out, shuffle your scrap into a new deck.</p>
			</Section>
		</div>
	</Modal>
)
