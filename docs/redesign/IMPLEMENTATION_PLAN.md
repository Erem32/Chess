# Chess redesign: remaining work

Use [chess-redesign.pdf](chess-redesign.pdf) as the visual reference. Prioritize desktop; defer mobile work for now.

## Play and history

- Compare desktop dashboard, matchmaking, active and completed games, chat, draw states, history, loading and errors with pages 43–54 and 60–67. Correct remaining visual and layout differences.
- Decide whether to add the separate opponent-found screen (page 63). The real queue currently opens the matched game automatically; `/dev/redesign/matchmaking` is a development-only mock. If implemented, connect it to authoritative matchmaking, verify cancellation and reconnect, and remove the mock.
- Decide whether the dashboard's active-game snapshot needs refresh or live updates. It currently shows the position when loaded.
- Review conditional layouts and overlays so feedback does not move unrelated panels and primary controls remain visible.

## Study

- In progress: desktop catalogue proportions, typography and board colours have been adjusted after comparing the four libraries with the PDF; review activity screens and run grouped checks.
- Compare representative catalogue and activity screens, including feedback states, with the PDF; finish remaining visual differences for openings, puzzles, lessons and examples.
- Define puzzle difficulty thresholds and unrated handling, connect the difficulty filter to real data, test it and remove the `/dev/redesign/puzzle-levels` mock.

## Account and final review

- In progress: desktop authentication and settings layouts and the dark palette have been adjusted against pages 68–72; verify them in both themes and run the existing account checks.
- Complete visual and behavior review of login, registration and settings against pages 68–72.
- Review both themes and representative loading, empty and error states. Preserve existing routes, preferences, progress and game behavior.
- Run frontend tests, lint, build and relevant browser checks in batches. Use disposable data for game checks; verify PostgreSQL migrations or concurrency separately when needed. Run backend checks if backend behavior changes.
- Later, review narrow layouts and address the known dashboard “View history” visibility failure at 320 × 568.

Keep the backend authoritative for chess, matchmaking and results. Abort remains available only before the first move. For any new unimplemented behavior needed by the design, use a clearly labeled development-only mock with isolated data, record its replacement work here, and keep the working flow available.
