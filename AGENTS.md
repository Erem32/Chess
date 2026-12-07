# Chess project instructions

## Workflow

- Check `git status` and read the code you are changing; leave unrelated changes alone. Use [project structure](docs/PROJECT_STRUCTURE.md) to find code.
- Work in small, direct steps. Prefer the simplest change that works; don't add process, plans or checkpoints unless asked.
- Before finishing, run the quick checks for what you touched (below). Fix failures you caused; mention any you didn't. Browser (e2e) checks are optional — run the relevant one only when a change could break that flow.
- Update the README or a doc only when commands, configuration, API contracts or user-visible behavior change. One or two sentences is enough.
- Commit only when asked, with short descriptive messages.

## Project rules

- Keep FastAPI routes thin: rules in `backend/app/services`, persistence in `backend/app/repositories`. Frontend code lives under `frontend/src` (api, components, pages, features, styles).
- The backend is authoritative for chess, matchmaking and results; client-side legality is only a hint. The board supports click-to-move, captures and dragging.
- Abort is allowed only before the first move and gives no result; afterwards resign. Threefold and 50-move claims are server-verified, including a declared move. Don't close WebSockets just because a token expired.
- Preserve existing behavior and user data, keep frontend state simple, use environment configuration, and keep the understated design. Don't expand scope without a request.
- Desktop pages should fit one screen; long content scrolls inside its panel. Phones may scroll.

## Git safety

- Never reset, clean, force-push or discard work you didn't create.
- Don't push to `main`, deploy, or touch external services or production data without explicit permission. Don't commit secrets, `.env` files or local databases.

## Quick checks

- Frontend: `cd frontend && npm test && npm run lint && npm run build`
- Backend (when touched): `cd backend && pytest -q && ruff check app`
- Services: `docker compose up --build`; health: `curl http://localhost:8000/health`
- e2e: see [README tests and checks](README.md#tests-and-checks). Tests that register users or create games need a disposable database. CI runs the full suite.
