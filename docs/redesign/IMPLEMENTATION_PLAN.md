# Chess application redesign: implementation plan

Source: [interactive redesign prototype](chess-redesign.pdf), 72 pages. Page references below are PDF page numbers, not printed labels. The prototype is a visual and interaction reference, not a complete specification of backend behavior or responsive layouts. This plan describes future work; it does not claim that any stage is implemented.

## Working rules and baseline

- Before implementation, inspect Git status and the current code. The worktree contains uncommitted layout changes from an earlier attempt, including a game-board sizing correction. Review and reconcile them before building on them; do not overwrite or assume they are finished. Preserve the existing screenshots in `docs/pre-improvement/`.
- Deliver each numbered step as a small, independently reviewable change, with its own focused tests, documentation review, and visual comparison. Existing routes, saved preferences, progress and game data must continue working. Keep old deep links and redirects working if navigation changes.
- Keep the server authoritative for moves, game state, draw claims, results and matchmaking. Preserve click-to-move, captures, dragging, promotion, reconnect and synchronization. Do not alter historical data. Abort is allowed only before the first move and has no result; later games require resignation. Do not implement prototype examples that contradict those rules.
- Conditional feedback, errors, menus, result states and panels must not displace unrelated boxes: reserve a stable, bounded region or use a dismissible overlay. Check long text and narrow screens, and allow content to scroll when necessary. Avoid reserving so much space that the board or primary controls become unusable.
- The PDF shows desktop screens and a light visual style; it does not fully specify small screens, dark theme, error states, or all real data. Preserve existing behavior and both themes, and adapt layouts at narrow sizes. For any prototype behavior that does not yet exist, follow the mock policy below rather than silently inventing production behavior. Preserve text-size and legal-move settings even though they are absent from the settings mockup.
- Use disposable services and database for tests that register users or create games. Never point those tests at an existing development or hosted database. Do not deploy or push to `main` as part of this plan.

## Mock policy for new behavior

When a prototype interaction needs behavior the current application does not provide, implement a clearly identified mock as part of the relevant redesign step, then track the real implementation separately. A mock may exercise the visual flow using deterministic fixture data and local state, but it must not change real game state, claim persistence, or imply that the server verified a result.

- Prefer an isolated development/test-only preview or fixture-backed story that is not reachable in the normal production flow. If a placeholder must be visible in the application, label it **"Preview — not implemented"**, disable any action that cannot be fulfilled, and retain the existing working path. Never display fabricated results, opponent matches, progress, or board positions as real user data.
- Put fixtures and mock adapters in a clearly named mock/preview location, separate from production API clients. Mark each entry point and adapter with a searchable `MOCK(redesign:<id>)` identifier. Ensure a production build cannot silently select mock services; verify this with a focused check. No real API writes or local-storage updates from the mock.
- Add each mock to the register below as soon as it is discovered, including the prototype reference, what is simulated, its entry point, what remains real, and the task that replaces it. If discovery finds no new behavior in a stage, explicitly record that finding in the stage's review notes.
- Test mock states and transitions separately from real-service behavior. Test the existing real path as well, including errors and layout stability. Mock verification is not evidence that the underlying feature works.
- A redesign step can be complete with an explicitly registered mock; overall redesign closure must list outstanding mocks. Later, replace each mock with real behavior in a separate reviewed change, define its rules and API/data requirements, add real integration tests, remove its fixture/marker and update the register and documentation. No release or production enablement of unimplemented controls is implied.

### Mock register and follow-up work

| ID | Prototype / mock in redesign step | Mock boundary and existing behavior | Later implementation / removal condition |
| --- | --- | --- | --- |
| `puzzle-levels` | Pages 3–5; Step 3: preview level selection and filtered catalogue using labeled fixtures. | Preview-only levels and results; the production catalogue retains its existing all/solved/unsolved filters and real ratings. Do not assign invented levels to real puzzles. | Define level thresholds, unrated handling, interaction with solved filters and featured item; implement against real catalogue data, test boundaries and persistence if needed, then remove the mock. |
| `match-found` | Pages 62–63; Step 5: preview a separate waiting and opponent-found screen with simulated cancel/open transitions. | Preview-only opponent and match data; the real queue keeps its current join, cancellation and navigation behavior. No queue or game writes from the mock. | Decide whether the separate page and explicit open action are wanted; specify reload/reconnect/race handling and connect to authoritative matchmaking, test two-player flows, then remove the mock. |
| `game-preview` | Page 60; Step 5: if an accurate active-game board preview cannot be obtained from existing data, show a labeled fixture only in preview. | Production uses actual available game data or a clearly decorative board, never a fixture presented as the player's position. | Determine whether existing game data supplies the current FEN; if not, specify a server-backed read and loading/error behavior, test current positions, then remove the fixture. |

These are initial candidates from the current audit, not an exhaustive list. Every additional missing behavior discovered during implementation gets its own entry and follow-up.

## 0. Reconcile and establish the baseline

**Reference:** all pages; existing `docs/pre-improvement/` screenshots.

1. Review the current uncommitted diff, including the conditional-layout work and board sizing; keep, revise, or separately resolve each change before the redesign. Run the existing frontend unit tests, lint, build and relevant browser tests. Record pre-existing failures rather than silently accepting them.
2. Inventory each route, component, loading/error/empty state and current functionality against the prototype. Record desktop and narrow viewport screenshots for the same representative states, using a disposable database for a real game. Verify screenshots show loaded content. Keep a note of viewport sizes and test data.
3. Set up a small visual regression/checklist workflow for desktop and narrow screens, including board size, coordinates of neighboring controls before and after transient messages, and long text. Identify a predictable fixture or test-only API responses for each state; do not rewrite production data.

**Done when:** baseline and known failures are recorded, unfinished changes are accounted for, and a reviewer can reproduce the screenshots and tests. No redesign changes are required in this step.

## 1. Shared visual foundations and navigation

**Reference:** pages 2–7, 43, 60–61, 64, 68–72.

1. Define reusable colour, typography, spacing, border, surface and button tokens based on the prototype; support existing dark and light theme selection and text sizes. Keep board dimensions independent from the width of transient messages.
2. Update the shared shell and navigation to the Play / Study / History hierarchy, account menu and settings entry. Map Study to the existing study routes; retain direct URLs, authentication guards and active navigation on game pages. Keep the logged-out navigation usable.
3. Provide shared primitives for cards, tabs, lists, feedback regions and confirmation dialogs. Dialogs must be dismissible, support keyboard interaction and restore focus; transient messages must not shift other panels.

**Likely files:** `frontend/src/App.jsx`, `components/Navbar.jsx`, `components/PageHeader.jsx`, `styles/index.css`, shared components. **Verify:** theme and settings persistence, route navigation, logged-in/out states, menu open/close, keyboard interaction, viewport/board dimensions and frontend build.

## 2. Authentication and settings

**Reference:** pages 68–72.

Restyle login, registration and settings as independent screens using the shared foundations. Preserve registration success and failure, existing validation, redirect after login, theme choice, text size, legal-move markers and browser-local persistence. Account/logout controls must match the actual authentication state. Do not drop existing settings merely because the prototype omits them.

**Likely files:** `pages/LoginPage.jsx`, `RegisterPage.jsx`, `SettingsPage.jsx`, `context/SettingsContext.jsx`. **Verify:** successful and failed login/registration, long errors without layout shifts, settings across reload, both themes, logged-out settings and narrow widths.

## 3. Study room and catalogue shell

**Reference:** pages 2–7 and 55–59.

Build a common Study room header and four tabs while keeping current route addresses. Introduce a reusable featured-item area and catalogue/list treatment; reuse existing pagination, search, filters and progress data rather than duplicating business logic. Define a responsive single-column fallback and keep list height stable as loading, empty and filtered states change.

Deliver the four catalogue conversions separately:

1. **Openings:** featured guide, search, completion filter, rows and pagination; preserve local completion and storage-failure warning (pages 2, 55–57).
2. **Puzzles:** featured next unsolved puzzle, solved filters, rows, ratings and pagination (pages 3–5, 58–59). The prototype adds difficulty levels: create the isolated `MOCK(redesign:puzzle-levels)` preview described in the register. Keep real filters operational and defer rating thresholds, unrated handling and featured-item interaction to its follow-up.
3. **Lessons:** featured first lesson and rows, retaining all lessons and selection (page 6).
4. **Examples:** featured example and rows, retaining categories and every illustrated example (page 7).

**Likely files:** study pages, `components/StudyPagination.jsx`, `features/study/useCatalogPageSize.js`, existing local-progress modules. **Verify:** loading, failure/retry, no results, filter changes, pagination and return from details, saved progress, storage failure, and responsive layout for each catalogue. Check displayed counts against real API data.

## 4. Study activity screens

**Reference:** opening steps pages 8–22; lesson and example states pages 23–30; puzzle states pages 31–42.

1. Build a reusable board-and-details layout with consistent board scale, breadcrumbs, action areas and reserved feedback. Verify board size does not collapse when panels appear or disappear.
2. Apply it to opening steps and example replay, preserving move order, explanations, previous/next, optional video and completion persistence. Verify starting, intermediate and final steps.
3. Apply it to lessons, including initial, invalid/incorrect, correct, pending, retry and completion states. Preserve server validation and lesson content.
4. Apply it to puzzles, including hints, incorrect/legal moves, delayed opponent reply, solution replay, solved, retry and next puzzle. Preserve the existing rule that revealing a solution requires a retry to count as solved; hints do not prevent counting. Support multi-move exercises, not just the illustrated examples.

**Likely files:** `PracticePage.jsx`, `PuzzlesPage.jsx`, `OpeningPage.jsx`, `TeachingPage.jsx`, `ChessBoard.jsx`, study styles. **Verify:** existing lessons, puzzles, opening, teaching and board browser tests; click, capture, drag and promotion; changes between all feedback states without moving the board or controls; desktop and narrow viewport screenshots.

## 5. Play overview and matchmaking

**Reference:** pages 60–66.

Restyle the dashboard, active-game preview, recent games, record and Study shortcuts. Use the existing queue and cancellation semantics for the working flow; create `MOCK(redesign:match-found)` for the separate illustrated waiting and opponent-found flow. Ensure real waiting, cancellation, match found, network error, reload and existing active game remain recoverable. Use a reserved region or overlay for temporary status and action menus. A production board preview must represent the real game state or be explicitly decorative, not imply an inaccurate position; use `MOCK(redesign:game-preview)` only in the isolated preview if the necessary data is unavailable.

Keep abort restricted to pre-first-move games. The prototype's page 66 shows an abort confirmation alongside a game with `1. e4`; follow the actual rule, not that contradictory example. After the first move, offer the existing resignation route as appropriate.

**Likely files:** `pages/DashboardPage.jsx`, `DashboardPage.css`, matchmaking API client. **Verify:** two isolated test users, join/cancel/reload/match, active game and finished history, pre-move abort and post-move rejection, network failures, and status changes without movement of surrounding cards.

## 6. Game room and results

**Reference:** pages 43–51.

1. Restyle the board frame, player identification, status, move list, chat tab and action area. Preserve both player orientations and existing server-confirmed move flow. Keep the board and controls visible at common sizes, with scrolling for constrained viewports.
2. Provide stable status and action regions. Use dialogs or reserved space for draw offers, declared-move draw claims, confirmation, errors and game-over information; ensure they do not move the board, chat or controls. Preserve all supported actions and make it possible to review the finished board.
3. Preserve chat history pagination, live arrivals and errors, reconnection, promotion and all result states. Avoid replacing a working history or claim flow with a static prototype screen.

**Likely files:** `pages/GamePage.jsx`, `components/GamePanels.jsx`, `ChatBox.jsx`, `MoveHistory.jsx`, `ChessBoard.jsx`, styles. **Verify:** real two-player browser smoke in a disposable database, both orientations, click/drag/capture/promotion, chat and older pages, offer/accept/decline, both draw-claim forms, resignation, reconnect, game over and navigation. Measure board and neighboring boxes before/after each conditional state at desktop and mobile widths.

## 7. History and review

**Reference:** pages 51–54 and 67.

Restyle active/latest game, all-games rows and empty history. Preserve cursor pagination, loading more, retry, active-game resume and opening completed games. Treat aborted games and statistics consistently with the backend. The prototype's review link should use the existing game view and must not suggest analysis features the application does not implement.

**Likely files:** `pages/HistoryPage.jsx`, `HistoryPage.css`, history API client and game page. **Verify:** empty, active, finished, aborted, paginated and failed requests; review and resume links; long names and dates; stable controls and bounded list scrolling.

## 8. Cross-screen verification and documentation

1. Repeat the page-by-page comparison against the PDF with desktop and narrow screenshots. Verify both themes, larger text, keyboard operation and real loading, empty, error, pending and completed states. Check that conditional content does not move unrelated boxes; exercise long messages and resize the viewport.
2. Run frontend unit tests, lint, build and relevant browser tests; run backend tests if backend behavior or API contracts changed. Exercise real service flows only on a disposable database. Record exact commands, failures and limitations.
3. Update `README.md`, `docs/PROJECT_STRUCTURE.md` and affected feature notes only where the implementation changes documented behavior. Update the implementation checkpoint if this becomes part of the long-running improvement project. Review the final diff and preserve user work.

**Done when:** all stages have independent verification, existing behavior and data remain intact, screenshot comparisons and layout stability checks pass, and remaining differences or decisions are explicitly recorded.

## Decisions and prototype gaps to resolve during implementation

- Puzzle difficulty definitions and treatment of unrated puzzles (pages 3–5): tracked by `puzzle-levels`; no threshold is specified in the prototype.
- Whether a distinct matchmaking page and explicit “Open game” step are desired: tracked by `match-found`. Current matchmaking navigates to the game; preserve that behavior until the follow-up is implemented.
- The prototype uses an example opening and sample game data; actual catalog entries, results and counts must come from the application. Page 66's abort example conflicts with the agreed game rule.
- The PDF does not define the complete dark theme, responsive breakpoints, long messages, failures or browser storage failure. Derive these conservatively from existing behavior and review them with screenshots.
- Confirm which illustrative board art, typography and icons are available and licensed for use before introducing new assets. Use existing assets or safe fallbacks in the meantime.
