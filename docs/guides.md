# 📜 Attrition: rules guide (source of truth)

This file is the complete, exact rule set. The engine implements this file; `rules.md` is the friendly summary and `CARDS.md` holds the card data. When they disagree, this file wins. Numbers marked **[tune]** are placeholders the simulation will adjust.

Slots are named **Presence** (top), **Surge** (middle) and **Stance** (bottom).

---

## 1. 🧱 Components

- **Species:** 12. Each has 9 cards: 3 **core** cards and two **sub-factions** of 3 cards each.
- **Battlefields:** a neutral pool of 10 cards. Each has one rule that applies to both sides of its lane.
- **Lanes:** 3. Each lane has one battlefield and two sides, one per player.

## 2. 📖 Glossary

| Term | Meaning |
|---|---|
| **Lane** | One of the 3 contested areas. Each has a battlefield and one side per player. |
| **Banner** | The species a player assigned to their side of a lane. |
| **Stack** | The ordered cards on one player's side of one lane, bottom to top. |
| **Uncovered** | The top card of a stack. A stack has at most one uncovered card. |
| **Covered** | Any card in a stack that has a card on top of it. |
| **Exposed** | Face-up and uncovered. A card's Surge fires when it becomes exposed (§7.2). |
| **Value** | A card's contribution to its lane total (§6). |
| **Total** | The sum of a player's card values in one lane plus lane modifiers. |
| **Hand / Deck / Scrap** | Each player's private hand, face-down deck and public discard pile. |
| **Draw** | Move the top card of your deck to your hand. |
| **Discard** | Move a card from your hand to your scrap. |
| **Destroy** | Move a card from the field to its owner's scrap. |
| **Clear** | Move every card in a lane, on both sides, to its owner's scrap. Clearing is not destroying. |
| **Flip** | Turn a card on the field face-up or face-down. |
| **Recall** | Move a card from the field to its owner's hand. |
| **Shift** | Move a card on the field to the top of another stack on the same side. |
| **Realign** | Swap the Banners of two of a player's lanes. Cards stay where they are. |
| **Collapse** | Move all your cards from another of your lanes, in order, under your stack in this lane. |
| **Look at** | See a hidden card privately. Only the player named by the effect sees it. |
| **Declare** | Show a hidden card to both players, then return it to its previous state. It has no other effect. |
| **Resupply** | Draw until you have 5 cards in hand **[tune]**. |
| **Cull** | Discard down to 5 cards in hand **[tune]**. |
| **Claim** | Win a lane you have not marked yet. You mark it. |
| **Breach** | Win a lane you have already marked. You steal a card. |
| **Steal** | Take a card from your opponent. It becomes yours in every way, permanently. |

### 2.1 Keywords
Card text uses these keywords. They are shorthand only; each means exactly its expansion.

| Keyword | Means |
|---|---|
| **Dawn:** | "Start of your turn:" (a timed effect, §3.1). |
| **Dusk:** | "End of your turn:" (a timed effect, §3.1). |
| **Warded** | Your opponent's effects can't affect this card. |
| **Buried:** | "When this card becomes covered," (§3.2). |
| **Last rites:** | "When this card is destroyed," (§3.2). |
| **Spoils:** | "Whenever you win a lane," (§3.2). |
| **Cleared:** | "When this card's lane is cleared," after the card has gone to the scrap (§8). |
| **Sift** | Look at the top card of your deck. You may put it into your scrap. |
| **Smuggle** | You may play a card from your hand face-down. |
| **Silence** | Flip a face-up card face-down. |
| **Kin +N** | This card gets +N for each of your other face-up cards of its species. The Unbound's keyword. |

## 3. 🃏 Card anatomy

Every card has:
- **Name, species, and group** (core or a sub-faction).
- **Value:** 0–6 (§6).
- **Up to three slots.** Cards in a stack overlap, so a covered card's Presence stays visible while its Surge and Stance are hidden under the card above.

| Slot | Active when |
|---|---|
| **Presence** | The card is face-up, covered or not. |
| **Surge** | Fires once each time the card becomes exposed. |
| **Stance** | The card is face-up **and** uncovered. |

- **Restriction** (optional): a printed rule about how the card can be played from hand.

Face-down cards have no active slots.

### 3.1 Timed effects
- An effect that starts with **"Start of your turn:"** or **"End of your turn:"** is a timed effect. It happens at that point of its controller's turn (§5) if its slot is active then.
- Timed effects live in the Presence or Stance slot, never in the Surge.
- When timed effects in a lane "happen twice", a timed effect repeats right after it resolves if the doubling is active in its lane as it starts. The repeat checks its own slot and condition again.

### 3.2 Event effects
- An effect that starts with **"Whenever…"** or **"When…"** happens each time the event occurs, if its slot was active just before the event.
- So **"When this card is destroyed"** works from the card's state before it left the field, and a face-down card flipped face-up does not see its own flip.
- **"When this card becomes covered"** happens at the moment a card is placed on top of it.

## 4. 🎲 Setup

1. **Draft species.** Pick the first drafter at random. Picks go A, B, B, A, A, B: each player ends with 3 species. Species are exclusive.
2. **Choose sub-factions.** Each player secretly chooses one sub-faction for each of their species. Both reveal at the same time. Each deck is 18 cards: 3 core + 3 sub-faction cards for each species.
3. **Reveal battlefields.** Draw 3 battlefields at random from the pool, all different, and place one in each lane (left, centre, right).
4. **Assign Banners.** Each player secretly assigns their 3 species to their 3 lanes, one each. Both reveal at the same time.
5. **Shuffle and draw.** Each player shuffles their deck and draws 5 **[tune]**. There is no mulligan **[tune]**.
6. **First turn.** The player who drafted second takes the first turn and is the **first player** for the rest of the game. The other player is the **second player**.

The room picks a setup mode. **Random species** replaces step 1: the first drafter is still picked at random, and each player is dealt 3 random species. **Random all** also replaces step 2 with a random sub-faction for each species.

Decklists are public after step 2. Scrap piles are public at all times. Hands, deck order and face-down cards are hidden (§11).

## 5. 🔄 Turn structure

### 5.1 Lane check
At the very start of the active player's turn, before anything else:
- A lane **qualifies** if the active player's total there is at least the lane's threshold (10 **[tune]**, changed by battlefields) **and** strictly higher than the opponent's total.
- If one or more lanes qualify, the active player must win **exactly one** of them, choosing which (§8).
- Winning a lane **is the whole turn**. Then:
  1. Event effects from winning and from the clear still happen ("whenever you win a lane", "whoever wins this lane", "when this card's lane is cleared", "whenever a lane is cleared").
  2. **Victory check:** if the active player has now marked all 3 lanes, they win the game.
  3. Timed effects do **not** happen: no start-of-turn effects, no action, no end-of-turn effects.
  4. **Cull**, then the turn passes.
- If no lane qualifies, the turn continues normally (§5.2).

### 5.2 Normal turn
1. **Start-of-turn effects.** First battlefield effects, left to right. Then the active player's timed "Start of your turn" effects: lanes left to right, and within a stack bottom to top. A card's slot must be active when its turn comes. The opponent's start-of-turn effects never fire on this player's turn.
2. **Action.** Take exactly one:
   - **Play:** put one card from hand on top of one of your stacks.
     - **Face-up:** only into a lane where the card's species matches **either** Banner in that lane, or where an effect allows it (e.g. Mimic Host). Your own species only match your own Banners. A stolen card matches the lane where your opponent carries its species. Its Restriction must be met.
     - **Face-down:** into any lane, unless a rule forbids it.
   - **Resupply:** draw until you have 5 cards. This is allowed with 5 or more cards in hand, and then does nothing.
   - If you have no cards in hand, you must Resupply.
3. **End-of-turn effects.** The active player's timed "End of your turn" effects, in the same order as start-of-turn effects.
4. **Cull.** If the active player has more than 5 cards in hand, they discard down to 5, choosing which.
5. The turn passes to the opponent.

There is no draw at the start of a turn. Drawing only comes from Resupply and effects.

## 6. 🔢 Value and totals

### 6.1 Base value
- **Face-up:** the printed value.
- **Face-down:** 2 **[tune]**. Face-down bonuses (e.g. "your face-down cards get +1") are modifiers and stack.

### 6.2 Modifiers
- Modifiers add to or subtract from a card's value. Value never goes below 0.
- A modifier applies to exactly the cards its text describes. The descriptions are:

| Text says | Applies to |
|---|---|
| "uncovered card(s)" | top cards only, either facing |
| "covered card(s)" | non-top cards only, either facing |
| "any card(s)" or just "card(s)" | every card, either facing |
| "face-up card(s)" / "face-down card(s)" | only that facing |

- Descriptions combine: "uncovered face-up card" means a top card that is face-up.
- A face-down card's value is always public, even though its identity is hidden.

### 6.3 Lane totals
- **Total** = the values of every card in your stack, covered or not, plus lane modifiers ("your total in this lane gets +1…"). Lane modifiers can be negative. A total never goes below 0.
- Totals are recomputed continuously and are always public.

## 7. ⚡ Effects

### 7.1 Reach: uncovered by default
- Effects that **choose or act on** cards (flip, destroy, Recall, Shift, steal, look at, declare, "resolve its Surge") can only pick **uncovered** cards.
- **"Any card"** reaches covered cards too.
- An effect may also name a card by its position relative to itself, such as "the card directly under this card".
- **Passive modifiers and counts** ("+1 for each card under this one") follow the descriptions in §6.2. They don't choose cards, so the uncovered default doesn't apply to them.
- "This card" always refers to the card itself, wherever it is.
- "Opposing" means on the opponent's side. "Your" means on the controller's side or in the controller's possession.

### 7.2 When a Surge fires
- A card's Surge fires whenever the card **becomes exposed**: face-up and uncovered, after not having been both. That happens when:
  - It is played face-up (it lands on top).
  - It is flipped face-up while uncovered.
  - It is face-up and the card above it leaves the stack (destroyed, recalled, shifted, stolen).
  - A covered face-up card is shifted to the top of another stack.
  - A face-up card is put on top of a stack by any other effect.
- These do **not** fire it:
  - A covered card is flipped face-up. Its Presence and value turn on, but its Surge stays hidden. It fires later if the card becomes uncovered.
  - An uncovered face-up card is shifted: it was exposed and stays exposed.
  - A card is inserted under the uncovered card.
- A lane Clear removes every card at once. Nothing becomes exposed.

### 7.3 Resolution order
- **One thing at a time.** An action, or a single effect, resolves fully before anything else.
- **A Surge that has started always finishes**, even if its card becomes covered or face-down partway through.
- **Trigger queue.** Surges and event effects caused during a resolution go into a first-in, first-out queue. When several are caused at the same moment, they enter in this order: active player's first; within a player, lanes left to right, then stacks bottom to top.
- **Re-check before resolving.** When a queued **Surge** reaches the front, it resolves only if its card is still exposed. Otherwise it fizzles. Queued event effects resolve regardless.
- **Slot activity is continuous.** A Presence or Stance turns on or off the instant the card's state changes, including partway through another effect.
- **Choices** are made by the controller of the effect when it resolves, unless the text names another player.
- **"May"** is optional. Everything else is mandatory: do as much as possible. If no legal target exists, that part does nothing.
- **Partial impossibility:** "Discard 1, then draw 2" with an empty hand still draws 2, unless the text says "if you do".
- **Loop guard:** at most 100 effect resolutions per step **[engine safeguard]**. Beyond that, the remaining effects and queue are dropped.

**Worked example.** Card A (face-up, with a Surge) is covered by card X. B is played face-up in another lane. B's Surge shifts X onto B's stack.
1. X lands on B, so **B becomes covered**. B's Stance turns off immediately.
2. X has left A's stack, so **A becomes exposed**. A's Surge is queued.
3. B's Surge finishes, even though B is now covered.
4. A's Surge resolves. B's Stance is still off during it.

### 7.4 Moving cards
- **Played or put on a stack:** goes on top. The previous top card becomes covered: its Presence stays visible and active, its Surge and Stance are hidden. "When this card becomes covered" effects happen.
- **Destroyed, recalled, shifted or stolen from the top:** the card below becomes uncovered. If it's face-up, its Surge fires.
- **Removed from the middle** ("any card"): the stack closes the gap. Nothing becomes uncovered.
- **Shift** moves a card to the top of another stack on the **same side**, never to the same lane.
- **Collapse** puts the moved cards under the existing stack, so nothing becomes exposed. The moved cards' top card becomes covered if the stack already had cards. A lane that forbids Shift also forbids Collapse into or out of it.
- **Swap** (Skin-Swap) exchanges two uncovered cards across sides. Each card changes owner. A card that was exposed and stays exposed doesn't fire its Surge.
- **Recall** and **Destroy** always send a card to its **owner's** hand or scrap.
- A card that leaves the field loses all modifiers. Cards in hand, deck and scrap have no facing.

### 7.5 Flipping
- Face-up to face-down: the card loses all its effects and takes the face-down base value.
- Face-down to face-up: it gains its effects. If it's uncovered, its Surge fires.
- A face-up card that doesn't match the Banner where it sits is fine. Banner matching only matters when playing from hand face-up.

### 7.6 Realign
- Swap the Banners of two of a player's lanes. Cards stay in their lanes. From then on, face-up plays follow the new Banners.

## 8. 🏁 Winning lanes

When a player wins a lane (§5.1):
1. **Mark or breach.** If they haven't marked this lane, they mark it (**Claim**). If they already have, they **Breach**: they steal the top card of the opponent's deck into their hand. If the opponent's deck is empty, the opponent shuffles their scrap into a new deck first. If both are empty, nothing is stolen.
2. **Win events** happen ("whenever you win a lane", "whoever wins this lane"). Cards in the won lane still count, because the lane is not yet cleared.
3. **Clear** the lane: both stacks go to their owners' scraps. The battlefield stays.
4. **Clear events** happen: first "when this card's lane is cleared" effects of the cards that were in the lane, then "whenever a lane is cleared" effects, each group in trigger-queue order (§7.3). Both work from the cards' state just before the clear.

Notes:
- Each player has their own marks. A lane can be marked by both players. Marks never cancel.
- A lane stays playable after anyone marks it.

## 9. 🏆 Winning the game
- Mark all 3 lanes. The victory check happens right after a lane is won.
- **Turn cap [engine safeguard]:** after 100 total turns the game ends. The player with more marks wins; with equal marks, it is a draw.

## 10. 📦 Decks and scrap
- When a player must draw from an empty deck, they shuffle their scrap into a new deck, then draw. If both are empty, the draw does nothing.
- The same applies to stealing from an opponent's empty deck and to "top card of your deck" effects.
- Stolen cards go to their new owner's scrap when they leave the field or hand.

## 11. 🙈 Hidden information
| Information | Owner sees | Opponent sees |
|---|---|---|
| Hand | ✅ | count only |
| Deck order | ❌ (unless an effect shows it) | ❌ |
| Deck size | ✅ | ✅ |
| Face-down cards on the field | ✅ | value only |
| Scrap | ✅ | ✅ |
| Sub-faction choices, Banners | ✅ after reveal | ✅ after reveal |

- A looked-at card is shown only to the player named by the effect. A declared card is shown to both.
- A face-down card that moves to hand or deck stays hidden from the opponent. In scrap it is public.

## 12. 🗺️ Battlefields
- A battlefield's rule applies to **both** sides of its lane.
- Threshold changes apply to the lane check.
- Battlefield start-of-turn effects are timed effects: they don't happen on a turn spent winning a lane.
- When a battlefield rule and a card disagree, the more specific text wins. If still unclear, the battlefield wins.

## 13. 🎨 Design rules for cards
- **Path to 10.** Every species, with either sub-faction, must have a realistic line to 10 in its own lane within about 4–5 of its own plays. The sim reports average turns to reach the threshold per species to check this.
- **Pay for the gap.** A face-down card is always worth 2. A face-up card with value below 2 must earn that gap through its effect: draw, an extra play, raising other values, or lowering the opponent's.
- **Low-value species climb another way:** raising face-down values, lane-total bonuses, extra plays per turn, or moving cards into one lane.

## 14. 🧮 Engine notes
- **Determinism:** all randomness (draft order, battlefield draw, shuffles, "random card" effects) comes from one seeded RNG in the game state.
- **Data-driven:** cards and battlefields are data files. Effects are built from a fixed set of effect primitives so tuning needs no code changes.
- **Hidden-info views:** the engine produces a per-player view of the state. The server only ever sends views.
- **Forced choices** with exactly one legal answer resolve automatically. The main action and the lane win are always asked, even when there is only one option.

## 15. ❓ Open decisions
- **Trigger order:** first-in, first-out (current) vs newest-first. They only differ when one effect exposes two cards at once.
- **Turn cap** value and tiebreak.
- **Mulligan** or not.
- **Threshold**, **face-down value**, **hand size**: all **[tune]**.
