# szachy2.pl: Guided experience, implementation spec

Companion to `chess-guided-experience.pdf` (11 pages; page numbers below refer to it).
The original `chess-redesign.pdf` is already implemented and stays the baseline.

## 0. Ground rules

- Read the repo first and map each item below to existing components, routes and data models. Where this spec and the existing code disagree about **existing behaviour**, the code wins. For **visuals of new screens**, the PDF wins.
- Reuse existing design tokens and components (colours, serif headings, mono labels, cards, chips, buttons). Do not add a UI library.
- Not part of the product UI: red numbered pins, the bottom notes strip, and the `NEW` tags in the PDF. They are annotations only.
- Returning players must see no regressions. Every new aid must be switchable (section 1).
- Colour is never the only signal (mistake/slip chips carry text). All new controls are keyboard-reachable with visible focus and proper ARIA roles/labels.
- Real vs mock: everything is real **except** game analysis (accuracy, evaluation, mistake explanations, engine line), tips content, and puzzle "why it works" text. These are served by stub providers with fixtures (section 7). Keep them behind clear interfaces so a real engine can replace them later.
- Work in small PRs in the order of section 9. Record assumptions in each PR description.

## 1. Preferences (foundation)

Persist per user (server-side if user settings exist, otherwise localStorage with the same keys):

| Key | Type | Default |
|---|---|---|
| `coachTips` | bool | true |
| `showLegalMoves` | bool | true |
| `confirmMoves` | bool | false (see 5: auto-on for first 3 touch games) |
| `textSize` | `default`\|`large`\|`xlarge` | `default` (root font scale 100% / 115% / 130%) |
| `startGuideHidden` | bool | false |
| `tourSeen` | bool | false |
| `coachMarksSeen` | string[] | [] |
| `detailedReview` | bool | false |

**Settings page (p.10):** add a "Learning and accessibility" section above/below the existing Appearance section: switches for Coach tips, Show legal moves, Confirm moves on touch, Show the start guide (inverse of `startGuideHidden`); a segmented control for Text size; the existing colour scheme control stays.

## 2. Play overview: start guide (p.2)

- Show the **Start guide** card in place of the large "Find a game" hero when the user has 0 completed games and `startGuideHidden` is false.
- Three steps, progress "n of 3 done":
  1. Learn how the pawn moves: Lesson 1, "about 1 minute". Done when lesson 1 is completed.
  2. Win your first piece: Puzzle 1, "about 2 minutes". Done when puzzle 1 is solved.
  3. Play your first game: "About 10 minutes. You are matched with another player and White moves first. You can offer a draw or resign at any time." Done when the user has started a game. Button goes to matchmaking.
- The first incomplete step is highlighted (lime border, lime primary button); the others use outline buttons. Steps are links, not locked; any order works.
- "Hide this guide" sets `startGuideHidden`. When 3/3 is reached, or hidden, show the existing overview unchanged.
- Study room card on this page: reorder to Lessons, Examples, Puzzles, Openings and add the one-line descriptions from p.2. Show a "Start here" tag on Lessons while lesson 1 is incomplete.

## 3. Study room (p.3)

- Tab subtitles under each tab label (Puzzles "Find the best move", Lessons "Learn the rules", Openings "First moves to know", Examples "Watch a move explained"). Tab names unchanged.
- **Lessons tab:**
  - Start card shows the first incomplete lesson ("Start here" label, time and retry line); if one is in progress, label becomes "Continue".
  - Topic filter chips (Basics, Special moves, Tactics) with counts derived from data. Add a `topicGroup` field to lessons if missing.
  - Table gains a "What you will learn" column (new `summary` field per lesson, copy for lessons 1 to 6 on p.3) and a Status column: "Start here" on the first incomplete lesson, "Next" on the following one, empty otherwise.
- **Lesson view:** after 2 wrong moves in one attempt, highlight the legal squares of the target piece; after a 3rd, show a "Show solution" button. Retry remains.

## 4. Game room desktop (p.4, p.6)

- **Board assists** (when `showLegalMoves`): selected piece outlined, dots on its legal destination squares. Last-move highlight stays as is.
- **Tips tab** as third tab after Moves and Chat. Content: a heading, 1 to 2 sentences, "Show a hint" (highlights the piece to move), "Why?" (expands a longer sentence), and a "Show legal moves" switch bound to the preference. Tips come from the tips provider (section 7). Tab hidden if `coachTips` is false.
- **Coach marks** during the user's first game, 3 steps (board/your move, game actions, Tips tab), as a dark popover with "Tip n of 3", "Got it", "Skip tips". Step 2 text: "Offer draw asks your opponent for a tie. Resign ends the game and opens the review. You can always do both from here." Track in `coachMarksSeen`; "Skip tips" marks all as seen. Never block board input, never affect clocks.
- **Game over (p.6):** keep the existing status card and buttons (Back to dashboard, Game history), add "Review game" (primary) and "Find new game". Add the **Game summary** card (Accuracy %, Mistakes count, Best moves count, "n moves") and the **Key moment** card (the single costliest mistake: title, one sentence, "See what happened" to review at that ply, "Try a better move" to the practice position). The board shows the threat arrow for the key moment. Hide the cards for aborted games and games with no moves.

## 5. Mobile game room (p.5)

Applies at the existing small breakpoint (use the repo's; otherwise ≤640px).

- Board edge to edge; each square at least 46px, at least 44px on any supported width (fit width, do not shrink below).
- Body text at least 16px; action buttons 48px high, full width.
- Replace the Moves/Chat/Tips tabs with three large buttons under the board.
- Game actions open in a **bottom sheet** with Offer draw, Check draw claim, Resign (red, never default focus), and Close. Each row has a one-sentence description (copy on p.5).
- **Confirm move** (`confirmMoves`): tap piece, tap destination (destination highlighted), then a bar "Move to c4?" with Cancel and "Confirm Bc4". Without it, behaviour is unchanged. Auto-enable for a user's first 3 games played on a touch device unless they explicitly changed the setting.
- `textSize` applies app-wide via root font scale; check layouts do not overflow at 130%.

## 6. History and review (p.7, p.8)

- **History list:** add columns Accuracy and Findings (chips: "n mistake(s)" red, "n slip(s)" yellow) and a Review button on every finished game; aborted games show "–" and no button. The "Latest game" dark card gets a one-sentence summary and a "Review game" button. Add a side card "Your progress" (simple SVG line of accuracy over the last games, no scores or ranking) and "Focus next" (max 2 links: a puzzle and/or a lesson matching the `theme` of the user's most recent mistakes). Empty state unchanged.
- **Review screen** (route under History, e.g. `/history/:gameId/review`; match the repo's routing):
  - Board with evaluation bar (vertical, white share), arrows (red = move played, green = better move), navigation buttons (first, prev, next, last) with keyboard arrows, and a caption "Before move n…" when showing the pre-move position of a flagged move.
  - Move list (two columns like the opening line panel) with classification marks after the move: `!` best, `?!` slip, `?` mistake, `??` blunder; the current move is the dark chip.
  - Explanation card for flagged moves: classification chip, title (e.g. "5… Nxd5 allows a fork"), three labelled parts **What happened / Why it matters / Better: <move chip>**, Simple/Detailed segmented control (`detailedReview`; Detailed appends the engine line), buttons "Try it yourself" (primary), "Show better move" (toggles green arrow and shows the board after it), "Next mistake ›".
  - "Try it yourself" opens the pre-move position in the existing puzzle component with the better move as the solution (one move; accept it, show the existing solved/hint states).
  - Unflagged moves show a short neutral line instead of the card.

## 7. Stub providers (mock layer)

Define interfaces and ship fixtures only; one flag (e.g. `ANALYSIS_MODE=mock`) selects them.

```ts
analyze(game): Promise<{
  accuracy: { white: number; black: number };
  moves: { ply: number; san: string;
    cls: 'best'|'good'|'slip'|'mistake'|'blunder';
    evalBefore: number; evalAfter: number;       // pawns, white POV
    bestMove?: string; bestLine?: string;
    theme?: string;                              // e.g. 'fork', 'loose-piece'
    explanation?: { what: string; why: string; better: string } }[];
}>
getTip(position, moveNumber): { title: string; text: string; why: string }
```

- Fixture for the sample game in the PDF: 1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Nxd5? 6.Nxf7 Kxf7 7.Qf3+ Ke6; better move 5…Na5 (engine line 5…Na5 6.Bb5+ c6 7.dxc6 bxc6 8.Be2 h6); theme `fork`; accuracy 71%.
- Any other game gets a deterministic generic result (no flagged moves, plausible accuracy) so screens stay functional. Do not present fixture values as real engine output in logs or API docs.
- Tips: 5 to 10 static opening/middlegame tips keyed by move range, including the "Develop a bishop" example.

## 8. Puzzles, help, tour (p.9, p.10)

- **Puzzles:** add optional `explanation` and `pattern` fields to puzzle data. On solved and solution-shown states, show the "Why it works" block (text, pattern chip, "n hint(s) used"). Hide the block if no explanation exists. Under it show "Keep going": next unsolved puzzle of the same level and one next-level puzzle, if they exist. Fill `explanation` for puzzle 1 ("The queen was unprotected, so no black piece could take the rook back. Before you move, ask: is anything left hanging?") and puzzle "Knight fork"; others can stay empty.
- **Welcome modal** on first login (`tourSeen` false): "Show me around" starts a 4-step tour (Study room, Find a game, History, Settings; dismissible with Esc, never repeats), "I know chess, skip" sets `tourSeen`. Both set `tourSeen`.
- **Glossary tooltips:** wrap chess notation in lesson, example and opening explanatory text (e.g. `exd5`) in a dotted-underline term; hover, focus or tap shows a short explanation and an "Open glossary" link. Start with the notation tooltip only.
- **Account menu:** add "Replay the tour" and "Chess glossary" between Settings and Log out. Glossary is a simple static page (pieces, notation, check, castling, en passant, promotion).

## 9. Suggested PR order

1. Preferences + Settings section (1)
2. Start guide + Study room descriptions + lessons changes (2, 3)
3. Board assists, Tips tab, coach marks (4)
4. Mobile layout, bottom sheet, confirm move, text size (5)
5. Stub providers + Game over summary + History columns + Review (4, 6, 7)
6. Puzzle explanations + Keep going (8)
7. Welcome modal, tour, tooltips, account menu, glossary (8)

## 10. Acceptance checks

- New user with 0 games sees the start guide; progress updates as lesson 1, puzzle 1 and first game are done; hiding it persists across sessions.
- Turning off Coach tips removes the Tips tab and coach marks; turning off Show legal moves removes dots only.
- On a 375px-wide viewport, every board square is at least 44px, text is at least 16px, no horizontal scroll; confirm-move flow works end to end.
- A finished fixture game can be opened from History, flagged move 5 shows the explanation, "Try it yourself" accepts Na5, and Back returns to the same review position.
- Aborted games have no Review button and no summary cards.
- Existing flows (login, matchmaking, play, resign, draw, history, puzzles, openings) pass their existing tests; add tests for preference persistence, start-guide step logic, and the confirm-move flow.

## 11. Out of scope

Real engine integration, ratings or points, new navigation items, renaming Study room tabs, sound, and any change to the matchmaking logic.