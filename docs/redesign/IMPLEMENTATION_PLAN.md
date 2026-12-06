# Chess redesign implementation plan

Use [chess-redesign.pdf](chess-redesign.pdf) as the visual reference. Follow its layouts, colours, typography and illustrated interaction states closely, adapting them to real application data and smaller screens. Implement in the three passes below; each pass should leave the application usable and be reviewable on its own.

## Progress

- **Baseline:** partially recorded in [BASELINE.md](BASELINE.md). Existing screenshots, test results and known limitations remain useful; finish missing checks when the relevant screen is changed rather than blocking implementation on a complete screenshot inventory.
- **Pass 1 — in progress:** light-theme palette and shared heading typography updated; the examples, lessons, openings and puzzles catalogues now have featured positions and compact single-column rows; row pagination adapts to the available height. Play / Study / History navigation, the shared Study room heading and study-section tabs are in place; activity headers show the selected item. Opening activities now include a compact move-line reference. Study activity screens use separate board and information surfaces, with green study boards and stable explanation and completion areas for opening and example replays; puzzle controls now precede the reserved solution area to match the initial prototype state; detailed prototype matching remains. The development-only puzzle-level mock is available at `/dev/redesign/puzzle-levels`; real difficulty rules remain outstanding. **Pass 2 — in progress:** dashboard panel arrangement, play-panel styling and a read-only active-position snapshot and turn summary are in place; dashboard controls pass viewport checks, including scroll reachability at 320 × 568. The game room has a title and breadcrumb, a two-column desktop layout with status, move/chat tabs and the prototype board palette and frame; the disposable two-player smoke passed after the tab change. The status panel appears beside the board on desktop and reserves space on compact screens. Game actions now use a labeled, fixed-slot layout so draw-offer states do not move the other actions. A disposable two-player smoke and chat-history check passed after these changes; the short-desktop sidebar was adjusted to fit. the history list has a compact table header and a featured latest-game card with opponent and side. A development-only matchmaking preview is available at `/dev/redesign/matchmaking`; the real matchmaking presentation and remaining game-room and history redesign remain. **Pass 3 — in progress:** login and registration now use the prototype’s split layout; settings now includes light/dark controls and a signed-in account panel alongside existing preferences; final review remains. The headers browser check now validates the redesigned outer page alignment and Study links at desktop and mobile widths.

### Current Play checkpoint

Desktop game move history now uses paired White/Black columns, while retaining the existing move records and scrolling. The Play overview has prototype-aligned Study room, Recent games and Your record sections and uses the reserved primary panel for the current queue/game state. Implementation is in progress; the next grouped Play verification has not yet run.

### Play implementation checkpoint

The Play overview heading now matches the prototype. The game room has a game title and breadcrumb, real participant labels around the desktop board, and action buttons in a labeled, fixed-slot layout for offers, claims and resignation. Completed games show their result in the reserved status panel with dashboard and history actions, keeping the board visible. This newest result layout has not yet been verified. The grouped verification passed: frontend unit tests (36), lint and build; dashboard and history fixture checks; and disposable two-player and chat-history smoke checks. Desktop and 390 × 700 game-room spacing was adjusted after the new heading; broader visual comparison and the real matchmaking presentation remain. The server remains authoritative for actions.

### Latest checkpoint

Study catalogue rows and headings were compared with the desktop light prototype; activity details and narrow-screen visual comparisons remain. The frontend build, 36 unit tests, lint, and the lessons, puzzles, openings, examples, catalogue and header browser checks passed for this batch. The real difficulty filter remains a development-only mock.

## 1. Shared design and study screens

Apply the prototype's shared visual style and Play / Study / History navigation, then redesign the four study catalogues and their board activities using shared layout components. Cover openings (pages 2, 8–22, 55–57), puzzles (3–5, 31–42, 58–59), lessons (6, 23–25, 28–30) and examples (7, 26–27). Preserve existing content, filters, progress, move validation, hints and solution replay. Use the existing routes and retain the current settings and both themes.

Compare representative catalogue and activity screens with the PDF, including feedback and a narrow viewport. Run the existing focused study and board checks.

## 2. Play, game and history

Redesign the dashboard and matchmaking (pages 60–66), game room and results (43–51), and history (52–54, 67). Reuse the current game and queue logic, including chat, draw offers and claims, reconnect and history pagination. Preserve both board orientations and click, drag, capture and promotion. Use real game data for previews; decorative boards must not suggest they show the current position.

Check the dashboard, an active two-player game, a finished game and history against the PDF at desktop and narrow widths. Run focused game/history checks using a disposable database.

## 3. Account screens and final review

Redesign login, registration and settings (pages 68–72). Keep existing validation, login redirects, theme, text size and legal-move settings. Review the full application against representative PDF screens and states, then run frontend tests, lint and build, plus relevant browser checks. Run backend checks only if backend behavior changes. Update affected documentation and record remaining differences or mocks.

## Rules for every pass

- Preserve existing functionality, routes, local progress and user data. The backend remains authoritative for chess, matchmaking and results. Abort is allowed only before the first move; the post-move abort example on PDF page 66 must not override this rule.
- Conditional messages and panels must not move unrelated boxes: reserve reasonable space or use a dismissible overlay. Keep the board and primary controls usable, and allow scrolling on small screens.
- Review existing code and Git status before editing. The earlier conditional-layout changes are committed, but their correctness is not fully verified; check affected areas as they are redesigned. Preserve the existing baseline and user work.
- Use existing tests and targeted visual checks rather than creating a comprehensive new screenshot suite. Record any failure or limitation. Use disposable data for tests that create users or games.
- Make coherent checkpoints and mark progress. Do not deploy or push to `main` without separate authorization.

## New behavior: mock now, implement later

If matching the PDF needs behavior that does not exist, create a clearly marked mock for the visual flow and add it to the register below. Use isolated development/test fixtures and local state; never present fabricated matches, progress, results or board positions as real data, or write to real services. If a placeholder is exposed in the application, label it **“Preview — not implemented”**, disable unavailable actions and preserve the working flow. Mark mock code `MOCK(redesign:<id>)` and keep it separate from production API clients. A mock may finish its redesign pass, but its real implementation remains outstanding.

| Mock ID | Prototype behavior | Later implementation |
| --- | --- | --- |
| `puzzle-levels` | Development-only `/dev/redesign/puzzle-levels` previews the difficulty filter and fixture results (pages 3–5); real solved filters remain unchanged. | Define rating thresholds and unrated handling, connect real data and test, then remove the mock. |
| `match-found` | Development-only `/dev/redesign/matchmaking` previews waiting, cancellation and opponent-found states (pages 62–63); the working queue flow remains unchanged. | Decide the desired flow, connect authoritative matchmaking and test reconnect/cancellation, then remove the mock. |
| `game-preview` | The active-game response supplies `current_fen`; the dashboard shows a labeled read-only snapshot (page 60). | No mock needed. Verify refresh and live-update expectations during final review; the snapshot represents the position when loaded. |

Add other missing behavior as it is discovered, noting the mock entry point and the work needed to replace it. The PDF leaves dark theme, responsive layouts and several error states unspecified; adapt existing behavior without inventing production rules.
