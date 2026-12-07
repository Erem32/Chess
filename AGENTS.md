# Chess project instructions

## Work efficiently

- Inspect Git status and the affected code before editing; preserve unrelated work. For a resumed roadmap or handoff, also inspect branches, worktrees, merge state and relevant remote refs, and reconcile the checkpoint with Git.
- Read only the documentation relevant to the task. Use [project structure](docs/PROJECT_STRUCTURE.md) to locate code; use [the redesign plan](docs/redesign/IMPLEMENTATION_PLAN.md) or [improvement plan](docs/IMPROVEMENT_PLAN.md) and [checkpoint](docs/IMPLEMENTATION_PROGRESS.md) when working on those projects.
- Make cohesive, reviewable changes. Run focused tests and relevant lint/build checks in batches, not after every edit. Use disposable data for tests that create users or games. Record actual results and limitations.
- Update affected README, architecture or feature documentation when behavior, contracts, configuration, commands or structure change. Use `$maintain-chess-docs` for routine implementation work and `$review-chess-project-guidance` for a project-wide guidance review.
- For long-running work, update the relevant plan/checkpoint regularly with the current state and next task. Avoid repeating completed history. Make descriptive, cohesive commits when authorized; never rewrite published history without explicit authorization.

## Project conventions

- Keep FastAPI routes thin: workflows and rules belong in `backend/app/services`, persistence in `backend/app/repositories`, and models/schemas in their respective directories. Frontend API clients, reusable components, pages, providers and styles live under `frontend/src`.
- The backend is authoritative for chess, matchmaking and results. The board must support click-to-move, captures and dragging. Keep primary controls visible at common desktop sizes when practical; allow scrolling when needed.
- Abort is allowed only before the first move and produces no result; afterward use resignation. Support server-verified threefold and 50-move claims, including a declared legal move. Existing WebSocket connections are not closed solely because their token expires.
- Preserve functionality and user data, keep frontend state simple, use environment configuration, and favor an understated modern interface. Prioritize maintainability and concrete usability; do not expand scope, alter historical data, or undertake scalability/accessibility projects without a request.

## Git and handoff

- Never reset, clean, overwrite, force-push or discard unreviewed work. Use separate worktrees for independent work when appropriate; review and test before integrating it.
- The owner authorized normal non-force pushes of reviewed project work and clearly marked recovery branches to the intended remote. Inspect for secrets, verify remote refs and report failures. Never push to `main`, deploy, publish a release or modify external services without separate authorization; do not upload credentials, local databases or ignored files blindly.
- Use `$continue-chess-improvements` for the roadmap, `$chess-handoff` to preserve interrupted work, and `$chess-receive-handoff` to receive it. Their files are under `.agents/skills/` if not automatically discovered.

## Commands

- Services: `docker compose up --build` (backend runs migrations on startup).
- Separate preview database: `docker compose -p chess-preview -f docker-compose.preview.yml up --build`.
- Health: `curl http://localhost:8000/health`.
- Backend tests: `cd backend && pytest`; migrations: `docker compose exec backend alembic upgrade head`.
- Frontend: `cd frontend && npm install && npm test && npm run lint && npm run build`.
- Browser checks and disposable-database requirements: [README tests and checks](README.md#tests-and-checks).
