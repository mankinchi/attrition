# 📜 Attrition: rules guide (source of truth)

This file is the complete, exact rule set. The engine implements this file; `rules.md` is the friendly summary and `CARDS.md` holds the card data. When they disagree, this file wins. Numbers marked **[tune]** are placeholders the simulation will adjust.

---

## 1. 🧱 Components

- **Species:** 6 in the first release. Each has 9 cards: 3 **core** cards and two **sub-factions** of 3 cards each.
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
| **Exposed** | Face-up and uncovered. A card's Strike fires when it becomes exposed (§7.2). |
| **Value** | A card's contribution to its lane total (§6). |
| **Total** | The sum of a player's card values in one lane plus lane modifiers. |
| **Hand / Deck / Scrap** | Each player's private hand, face-down deck and public discard pile. |
| **Draw** | Move the top card of your deck to your hand. |
| **Discard** | Move a card from your hand to your scrap. |
| **Destroy** | Move a card from the field to its owner's scrap. |
| **Clear** | Move every card in a lane, on both sides, to its owner's scrap. Clearing is not destroying. |
| **Flip** | Turn a card on the field face-up or face-down. |
| **Recall** | Move a card from the field to its owner's hand. |
| **Redeploy** | Move a card on the field to the top of another stack on the same side. |
| **Realign** | Swap the Banners of two of a player's lanes. Cards stay where they are. |
| **Scan** | Show a hidden card to the stated player(s), then return it to its previous state. Scanning has no other effect. |
| **Resupply** | Draw until you have 5 cards in hand **[tune]**. |
| **Cull** | Discard down to 5 cards in hand **[tune]**. |
| **Claim** | Win a lane you have not marked yet. You mark it. |
| **Breach** | Win a lane you have already marked. You steal a card. |
| **Steal** | Take a card from your opponent. It becomes yours in every way, permanently. |

## 3. 🃏 Card anatomy

Every card has:
- **Name, species, and group** (core or a sub-faction).
- **Value:** 0–6 (§6).
- **Up to three slots**, each with its own activity rule:

| Slot | Position | Active when |
|---|---|---|
| **Doctrine** | top | The card is face-up, covered or not. |
| **Strike** | middle | Fires once each time the card becomes exposed. |
| **Vanguard** | bottom | The card is face-up **and** uncovered. |

- **Restriction** (optional): a printed rule about how the card can be played. It applies from hand, whatever slots are active.

Face-down cards have no active slots and no Restriction effects on the field.

### 3.1 Timed effects
- An effect that starts with **"Start of your turn:"** or **"End of your turn:"** is a timed effect. It happens at that point of its controller's turn (§5) if its slot is active then.
- Timed effects live in the Doctrine or Vanguard slot. A Strike is never timed.

### 3.2 Event effects
- An effect that starts with **"Whenever…"** or **"When…"** happens each time the event occurs, if its slot is active at that moment.
- **"When this card is destroyed"** uses the card's state just before it left the field. It happens only if that slot was active then.
- **"When this card becomes covered"** happens at the moment a card is placed on top of it.

## 4. 🎲 Setup

1. **Draft species.** Pick the first drafter at random. Picks go A, B, B, A, A, B: each player ends with 3 species. Species are exclusive.
2. **Choose sub-factions.** Each player secretly chooses one sub-faction for each of their species. Both reveal at the same time. Each deck is 18 cards: 3 core + 3 sub-faction cards for each species.
3. **Reveal battlefields.** Draw 3 battlefields at random from the pool, all different, and place one in each lane (left, centre, right).
4. **Assign Banners.** Each player secretly assigns their 3 species to their 3 lanes, one each. Both reveal at the same time.
5. **Shuffle and draw.** Each player shuffles their deck and draws 5 **[tune]**. There is no mulligan **[tune]**.
6. **First turn.** The player who drafted second takes the first turn **[tune: measure first-player advantage]**.

Decklists are public after step 2. Scrap piles are public at all times. Hands, deck order and face-down cards are hidden (§11).

## 5. 🔄 Turn structure

The active player goes through these steps in order.

### 5.1 Start step
1. **Lane check.** For each lane, left to right: if the active player's total is at least the lane's threshold (10 **[tune]**, changed by battlefields) **and** strictly higher than the opponent's total, the active player wins that lane (§8). Only the active player can win lanes during their own lane check.
2. **Victory check.** If the active player has marked all 3 lanes, they win the game immediately.
3. **Start-of-turn effects.** First the battlefield effects, left to right. Then the active player's own timed "Start of your turn" effects: lanes left to right, and within a stack from bottom to top. A face-up card must have the right slot active when its turn comes. The opponent's start-of-turn effects never fire on this player's turn.

### 5.2 Action step
The active player takes exactly one action:
- **Play:** put one card from hand on top of one of your stacks.
  - **Face-up:** only into a lane where the card's species matches **either** Banner in that lane. Your own species only match your own Banners. A stolen card matches the lane where your opponent carries its species. Its Restriction must be met.
  - **Face-down:** into any lane, unless a rule forbids it.
- **Resupply:** draw until you have 5 cards. This is allowed with 5 or more cards in hand, and then does nothing.

If you have no cards in hand, you must Resupply.

### 5.3 End step
1. **End-of-turn effects.** The active player's timed "End of your turn" effects, in the same order as start-of-turn effects.
2. **Cull.** If the active player has more than 5 cards in hand, they discard down to 5, choosing which.
3. The turn passes to the opponent.

There is no draw at the start of a turn. Drawing only comes from Resupply and effects.

## 6. 🔢 Value and totals

### 6.1 Face-up cards
- **Value** = printed value + every active modifier that applies to it. The minimum is 0.

### 6.2 Face-down cards
- Base value is **2 [tune]**.
- **"Worth N"** effects (e.g. "your face-down cards are worth 3") set the base. When several apply, use the highest.
- After that, apply modifiers that **mention face-down cards** (e.g. "worth 2 less"). The minimum is 0.
- Modifiers that don't mention face-down cards never change a face-down card.
- A face-down card's value is always public, even though its identity is hidden.

### 6.3 Lane totals
- **Total** = sum of the values of every card in your stack (covered and uncovered) + lane modifiers ("your total in this lane gets +1…").
- Totals are recomputed continuously. They are always public.

## 7. ⚡ Effects

### 7.1 Who sees what: the uncovered rule
- Effects that **choose or act on** cards (flip, destroy, recall, redeploy, steal, scan, "resolve its Strike") can only pick **uncovered** cards.
- **Exceptions:**
  - Text that says **"even covered"**.
  - Text that names a specific card by position from the card itself, such as "the card directly under this card".
- **Passive modifiers and counts** ("your covered cards get +1", "+1 for each card under this one") apply exactly as written, covered or not. They don't choose cards.
- "This card" always refers to the card itself, wherever it is.
- "Opposing" means on the opponent's side. "Your" means on the controller's side or in the controller's possession.

### 7.2 When a Strike fires
- A card's Strike fires whenever the card **becomes exposed**: face-up and uncovered, after not having been both. That happens when:
  - It is played face-up (it lands on top).
  - It is flipped face-up while uncovered.
  - It is face-up and the card above it leaves the stack (destroyed, recalled, redeployed, stolen).
  - A covered face-up card is redeployed to the top of another stack.
  - A face-up card is put on top of a stack by any other effect.
- These do **not** fire it:
  - A covered card is flipped face-up. It gains its Doctrine and value, but its Strike stays covered. It fires later if the card becomes uncovered.
  - An uncovered face-up card is redeployed: it was exposed and stays exposed.
  - A card is inserted under the uncovered card.
- A lane Clear removes every card at once. Nothing becomes exposed.

### 7.3 Resolution order
- **One action at a time.** An action (playing a card, or a single effect) resolves fully before anything else.
- **Trigger queue.** Strikes and event effects caused during a resolution go into a first-in, first-out queue. Several caused at once enter in this order: active player's first; within a player, lanes left to right, then stacks bottom to top.
- **Re-check before resolving.** When a queued **Strike** reaches the front of the queue, it resolves only if its card is still exposed. Otherwise it fizzles. Queued event effects ("when destroyed", "whenever…") resolve regardless.
- **Choices** are made by the controller of the effect when it resolves, unless the text names another player.
- **"May"** is optional. Everything else is mandatory: do as much as possible. If no legal target exists, that part does nothing.
- **Partial impossibility:** "Discard 1, then draw 2" with an empty hand still draws 2, unless the text says "if you do".
- **Loop guard:** at most 100 queued resolutions per action **[engine safeguard]**. Beyond that, the remaining queue is dropped.

### 7.4 Moving cards
- **Played or put on a stack:** goes on top. The previous top card becomes covered, so its Vanguard turns off and "when this card becomes covered" effects happen.
- **Destroyed, recalled or stolen from the top:** the card below becomes uncovered. If it's face-up, its Strike fires.
- **Destroyed, recalled or stolen from the middle** ("even covered"): the stack closes the gap. Nothing becomes uncovered.
- **Redeploy** moves a card to the top of another stack on the **same side**, never to the same lane. Both lanes update as above.
- **Recall** and **Destroy** always send a card to its **owner's** hand or scrap.
- A card that leaves the field loses all modifiers. Facing on the field doesn't carry over: cards in hand, deck and scrap have no facing.

### 7.5 Flipping
- Face-up to face-down: the card loses all its effects and its value becomes the face-down value.
- Face-down to face-up: it gains its effects. If it's uncovered, its Strike fires.
- A face-up card that doesn't match the Banner where it sits is fine. Banner matching only matters when playing from hand face-up.

### 7.6 Realign
- Swap the Banners of two of your lanes. Cards stay in their lanes. From then on, face-up plays follow the new Banners.

## 8. 🏁 Winning lanes

When a player wins a lane during their lane check:
1. **Mark or breach.** If they haven't marked this lane, they mark it (**Claim**). If they already have, they **Breach**: they steal the top card of the opponent's deck into their hand. If the opponent's deck is empty, the opponent shuffles their scrap into a new deck first. If both are empty, nothing is stolen.
2. **On-win effects** happen ("whenever you win a lane", "whoever wins this lane"). Cards in the won lane still count, because the lane is not yet cleared.
3. **Clear** the lane: both stacks go to their owners' scraps. The battlefield stays.

Notes:
- Each player has their own marks. A lane can be marked by both players. Marks never cancel.
- A lane stays playable after anyone marks it.
- If several lanes are won in one lane check, resolve them left to right, each completely.

## 9. 🏆 Winning the game
- Mark all 3 lanes. The victory check happens in the start step, right after the lane check.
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

- Scanned and looked-at cards are shown only to the player named by the effect.
- A face-down card that moves to hand, deck or scrap stays hidden from the opponent while it moves. In scrap it is public.

## 12. 🗺️ Battlefields
- A battlefield's rule applies to **both** sides of its lane.
- Threshold changes apply to the lane check.
- When a battlefield rule and a card disagree, the more specific text wins. If still unclear, the battlefield wins.

## 13. 🧮 Engine notes
- **Determinism:** all randomness (draft order, battlefield draw, shuffles, "random card" effects) comes from one seeded RNG in the game state.
- **Data-driven:** cards and battlefields are data files. Effects are built from a fixed set of effect primitives so tuning needs no code changes.
- **Hidden-info views:** the engine produces a per-player view of the state. The server only ever sends views.

## 14. ❓ Open decisions
- **Turn cap** value and tiebreak.
- **Mulligan** or not.
- **First-player compensation**, if the sim shows an advantage (e.g. the second player starts with 6 cards).
- **Threshold**, **face-down value**, **hand size**: all **[tune]**.
