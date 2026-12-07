# Chess redesign implementation plan

Use [chess-redesign.pdf](chess-redesign.pdf) as the visual reference. Follow its layouts, colours, typography and illustrated interaction states closely, adapting them to real application data and smaller screens. Implement in the three passes below; each pass should leave the application usable and be reviewable on its own.

## Progress

- **Baseline:** partially recorded in [BASELINE.md](BASELINE.md); finish missing checks as affected screens change.
- **Pass 1 — in progress:** shared palette, navigation, study catalogues, activity surfaces and opening move-line reference are implemented. The puzzle-level preview is development-only; real difficulty rules remain outstanding. Detailed activity comparison remains.
- **Pass 2 — in progress:** the desktop dashboard, game room and history have been restyled against the prototype. The real desktop queue now uses a prototype-style waiting screen while retaining automatic match navigation; the separate opponent-found step remains a development-only mock. Additional visual and behavior review remains.
- **Pass 3 — in progress:** login and registration use the split layout; settings includes theme controls and the existing preferences. Final review remains.

### Current Play implementation checkpoint

The game board highlights the last confirmed move when it matches the displayed position. The desktop moves/chat panels and unavailable draw-claim message have been aligned with the PDF; claimable positions retain the existing claim dialog and server validation. The chat screenshot was compared with the PDF. The isolated two-player smoke passed for move highlights, unavailable and valid draw claims, chat, reconnect and game actions; 36 frontend unit tests, lint and build also passed.

Desktop dashboard recent games now use the reference's game/result/side/date columns, and the active-game card reserves a last-move line. The line uses a real move only when it matches the loaded board snapshot. The dashboard was reviewed with desktop fixtures at 1280 × 720, 1366 × 768 and 1920 × 1080; dashboard abort/last-move and loading checks passed, along with 36 frontend unit tests, lint and build.

Desktop history now uses the PDF’s featured-game layout, five-column archive and larger empty state. Real results, details and pagination remain connected. Desktop overview proportions, typography and spacing were also adjusted. Desktop history and overview screenshots were compared with the PDF. The history, loading and dashboard-abort browser checks passed, as did 36 frontend unit tests, lint and build.

Desktop game-room player markers and external board coordinates now follow the prototype, including both board orientations. Draw-offer status occupies the existing reserved action note rather than adding a separate desktop panel. The desktop game screenshot was compared with the PDF; 36 frontend unit tests, lint, build and the isolated two-player smoke passed, including coordinate orientation, draw offer and decline, and panel stability.

The active-game dashboard uses a non-shifting actions menu; abort and resignation use a shared confirmation dialog. History separates the featured game and archive. A draw-claim control remains visible but disabled when it is not the player’s turn. The grouped checks passed for the confirmation, off-turn draw-claim control, history and real game flows. Desktop screenshots of the active-game actions menu, abort and resignation confirmations, and separated history panel were compared with the PDF. The two-player smoke passed on a standalone rerun after a concurrent registration timeout. The known 320 × 568 dashboard visibility failure remains outside this desktop-focused batch. The server endpoints remain authoritative.

### Desktop Play checkpoint

Compared desktop screenshots of the dashboard, waiting queue, active game, completed game and history with the PDF using isolated sample data. The game room now has a wider labeled board, a combined Moves/Chat panel and grouped actions; resignation and pre-move abort use shared confirmation overlays, and active-game actions use an overlay menu matching the prototype; the dashboard has a larger board preview, vertical study shortcuts, a redesigned record and account dropdown. History has a featured game above a separate archive panel and a wider desktop layout. The real queue now has a desktop waiting presentation using the existing cancellation and automatic match flow; the PDF’s separate opponent-found/open-game step remains a development-only mock. The waiting screen was compared with the PDF at 1440 × 915. The two-player smoke passed for cancellation, reload, automatic match navigation and game actions on an isolated database. Frontend unit tests, lint and build passed in this batch.

The grouped checks passed: 36 frontend unit tests, lint, build, chat history, loading stability, history, headers, catalogue pagination and the two-player smoke. The two-player smoke passed when rerun alone after a concurrent run timed out during registration. A dashboard check at 320 × 568 still reports that View history is outside the viewport; compact layout is outside this desktop-focused batch and remains a follow-up. No backend behavior was changed.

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
