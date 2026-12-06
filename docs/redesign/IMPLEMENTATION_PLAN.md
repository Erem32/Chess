# Chess redesign implementation plan

Use [chess-redesign.pdf](chess-redesign.pdf) as the visual reference. Follow its layouts, colours, typography and illustrated interaction states closely, adapting them to real application data and smaller screens. Implement in the three passes below; each pass should leave the application usable and be reviewable on its own.

## Progress

- **Baseline:** partially recorded in [BASELINE.md](BASELINE.md). Existing screenshots, test results and known limitations remain useful; finish missing checks when the relevant screen is changed rather than blocking implementation on a complete screenshot inventory.
- **Passes 1–3:** not started. Mark each pass and any unfinished mocks here as work progresses.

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
| `puzzle-levels` | Preview the difficulty filter and fixture results (pages 3–5); retain real solved filters. | Define rating thresholds and unrated handling, connect real data and test, then remove the mock. |
| `match-found` | Preview separate waiting and opponent-found screens (pages 62–63); retain the working queue flow. | Decide the desired flow, connect authoritative matchmaking and test reconnect/cancellation, then remove the mock. |
| `game-preview` | If real position data is unavailable, preview the dashboard board with a labeled fixture only in the isolated mock (page 60). | Supply a real current position or use a decorative board, then remove the fixture. |

Add other missing behavior as it is discovered, noting the mock entry point and the work needed to replace it. The PDF leaves dark theme, responsive layouts and several error states unspecified; adapt existing behavior without inventing production rules.
