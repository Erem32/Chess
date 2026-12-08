# Follow-up

Status (2026-12-08): the three fixes and a first version of the review tips are implemented. Still open from the tips plan: glossary tooltips for words like fork and pin, a per-game takeaways card, and tips for the opponent's moves.

## Fixes

1. **Player name cut off in the game room.** On the Play screen the board's player strip truncates the name (e.g. "123 (yo…" for "Player 123 (you)"). The name and the "White/Black pieces" label share one line in a narrow strip.
   - Proposal: give the name priority (`flex: 1; min-width: 0`), shorten the side label to "White"/"Black" when space is tight, and only then truncate with a tooltip (`title`) holding the full name.

2. **Resign button hard to see in dark mode.** Resign uses dark red text (`#b91c1c`) on dark green with only a faint red border, so it nearly disappears. The other action buttons are also low contrast.
   - Proposal (keeps the outline style): give every game-action button a light surface tint (e.g. `rgba(255,255,255,0.06)`); give Resign a soft red background tint (`rgba(200,85,61,0.18)`), a lighter red label (`#f2a08f`) and a clearer border (`#c8553d`). Light mode keeps the current look, with a pale red background (`#fbecea`). Resign should still look less prominent than a primary action.

3. **Scrollbars overlap content.** In scrolling panels (e.g. the Tips tab) the scrollbar sits on top of the text and the right edge of the "Show legal moves" switch, and the heading is clipped at the top when scrolled.
   - Proposal: add `scrollbar-gutter: stable` and a small right padding to scrolling panels (Tips, game sidebar, review side, glossary, history side). Keep headings and tabs outside the scroll area so only the body scrolls. Check that nothing touches the scrollbar at 1280×720 and 1440×900.

## Feature: beginner tips in game review

Goal: reviewing a past game should teach something even when no move is flagged, in plain language. It can be mocked (same `ANALYSIS_MODE=mock` stub approach as the rest of the analysis).

- **Tip for every move.** Unflagged moves currently show only "a solid move". Show a short, friendly tip instead, chosen by game phase and move type, reusing and extending the tips provider (`features/insights/tips.js`). Examples: "You developed a knight towards the centre — good", "Castling moved your king to safety", "Capturing here traded pieces evenly".
- **"Lessons from this game" card.** Two or three takeaways for the whole game, at the top of the review side panel, each with a link to a matching lesson or puzzle (reuse the theme → link mapping in `features/review/focusNext.js`). Example: "Watch f7 early — it is only defended by the king."
- **Plain-language terms.** Wrap terms such as fork, pin, develop, castle and centre in the existing glossary tooltip, so beginners can look them up without leaving the review.
- **Beginner and Detailed modes.** Keep the Simple/Detailed switch; in Simple, show the friendly tip first and hide evaluation numbers.
- **Mock data.** Extend the stub provider with a `tip` field per move (deterministic, keyed by phase and move type) and a `takeaways` list per game. Keep the "Sample analysis · engine not connected" label.
- **Open questions:** should tips also appear for the opponent's moves (e.g. "Your opponent left a piece undefended here")? How many tips per game before it feels noisy?
