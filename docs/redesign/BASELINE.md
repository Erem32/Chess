# Redesign baseline

Recorded 6 December 2026 against commit `80947f7` on `main`. The worktree was clean when checked. Earlier conditional-layout changes are in Git history, not an uncommitted diff; they need review against the stability requirements before reuse. No existing work was reset or deleted.

## Existing screens and reference

| Route | Current implementation | Prototype pages |
| --- | --- | --- |
| `/dashboard` | `DashboardPage.jsx`: queue, active game, learning shortcuts, recent games and stats | 60–66 |
| `/games/:gameId` | `GamePage.jsx` and game panels: board, chat, moves, draw actions and results | 43–51 |
| `/lessons` | `LessonsPage.jsx` / `PracticePage.jsx`: catalogue and interactive lessons | 6, 23–25, 28–30 |
| `/puzzles` | `PuzzlesPage.jsx`: solved filter and server-checked exercises | 3–5, 31–42, 58–59 |
| `/opening` | `OpeningPage.jsx`: search, progress filter and guide | 2, 8–22, 55–57 |
| `/examples` | `TeachingPage.jsx`: catalogue and replay | 7, 26–27 |
| `/history` | `HistoryPage.jsx`: cursor-paginated game list | 52–54, 67 |
| `/login`, `/register`, `/settings` | Authentication and browser settings screens | 68–72 |

Desktop reference screenshots from the previous session are in [pre-improvement](../pre-improvement/); they were captured at 1440 × 900 on the separate preview instance with sample accounts. The game screenshot shows an active sample game; history has empty and populated examples. `login.png` predates that capture and its viewport is not recorded. These screenshots precede some committed layout changes and are references, not verified screenshots of the current commit.

[Mobile catalogue screenshots](baseline-mobile/) were captured at 390 × 844 on the local preview with a sample account; they cover dashboard, lessons, puzzles, openings, examples and history. They are initial references only: detail screens, game, auth, settings, loading, failures and conditional interactions still need mobile and current desktop captures. Preview was last rebuilt before this baseline; its exact correspondence to the current commit has not been verified.

## Checks

- `docker compose exec -T frontend npm test`: 36 passed.
- `docker compose exec -T frontend npm run build`: passed.
- `docker compose exec -T frontend npm run lint`: failed because `biome` was unavailable in the running container. A clean image built with `docker build -t chess-redesign-baseline-frontend ./frontend` passed `docker run --rm chess-redesign-baseline-frontend npm run lint` (93 files).
- `lessons.cjs` now compares board and Retry button coordinates before and after illegal-move feedback, with a one-pixel tolerance at 1000 × 800; it passed against fixture responses. This covers one state only.
- Existing `lessons.cjs`, `puzzles.cjs`, `opening.cjs`, `teaching.cjs` browser checks passed against localhost:5173 with mocked responses, Chrome and `playwright-core` installed in `/tmp/chess-screenshots`. These do not validate real-service game flows.
- Earlier two-player preview test stopped at a navigation assertion; it was not re-run in this baseline. The previous session also briefly started a test against the development database and may have created test data; do not remove or modify it without review.

## Conditional-layout review (initial)

The current committed CSS gives the game board an explicit central grid track and uses fixed-height scrollable areas for lesson feedback and several dashboard and chat messages. Draw-claim and game-over panels use fixed positioning. The lesson check above confirms one feedback transition; it does not establish stability for other actions or viewport sizes. The fixed panels do not currently implement a full modal focus-management pattern, and fixed-height slots can constrain longer content. Review these as part of the shared-dialog and responsive work rather than treating the earlier attempt as complete.

## Remaining step 0 work

- Review committed conditional-layout changes for correctness, including game board dimensions, dialogs and reserved spaces, and resolve or document findings.
- Capture current-commit desktop and mobile activity, game, login, register, settings, loading, empty and error states against disposable services. Verify images are fully loaded and record viewport and test fixture for each.
- Establish repeatable fixture-driven captures and compare bounding boxes before/after feedback, draw claims, game over and queue changes. Record expected tolerances and failures.
- Run relevant game, history and viewport checks against a disposable database. Record results. Only then mark step 0 complete.
