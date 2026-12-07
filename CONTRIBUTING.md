# Contributing

The project is a React/FastAPI chess application. The backend is authoritative for game state and move legality. See [AGENTS.md](AGENTS.md) for project rules, [project structure](docs/PROJECT_STRUCTURE.md) for code locations, and the [checkpoint](docs/IMPLEMENTATION_PROGRESS.md) when resuming long-running work.

## Start locally

Use the [README setup](README.md#run-locally) for Docker Compose, environment variables, and optional development accounts. The [preview setup](README.md#preview-a-production-frontend-build-locally) uses a separate local database. Never commit a real `.env`, credentials, or database contents.

## Checks

With the Compose services running, the documented backend tests and frontend build are:

```bash
docker compose exec backend pytest
docker compose exec frontend npm test
docker compose exec frontend npm run build
```

For local linting, create a Python 3.12 environment, install `backend/requirements-dev.txt`, and run `ruff check app alembic` from `backend/`. In `frontend/`, run `npm ci` followed by `npm run lint`. CI runs both focused linters; these are not full formatting checks.

The standard backend suite skips PostgreSQL-specific contention tests unless `TEST_POSTGRES_URL` points to a **disposable** PostgreSQL database whose name starts with `chess_test_`. Those tests create and delete an isolated schema. CI uses a disposable database for migration and concurrency checks. Do not use a database containing data you need to keep.

The [two-player browser smoke test](frontend/e2e/two-player.cjs) registers accounts and creates games. Run it only against a disposable environment, following the [README instructions](README.md#tests-and-checks). It covers a basic play loop; it does not replace accessibility, mobile, real-network interruption, or full chess-rule testing.

## Make a change

1. Inspect current changes and the affected code. For interrupted or independent work, inspect relevant branches, worktrees and the checkpoint; preserve other people's work.
2. Define the user-visible behavior and failure cases. Keep routes thin, put rules in backend services, and keep state transitions transactional. Never rely on frontend legality checks as authority.
3. Add focused tests, run relevant checks in batches, and update affected documentation. For database changes, create and review an Alembic migration; test against a disposable PostgreSQL database.
4. Review the diff for unrelated work, secrets and generated files. Make cohesive descriptive commits when authorized, and report checks and limitations.
5. Keep the checkpoint current for long-running work. For interrupted work, use the handoff skills under `.agents/skills/`.

Do not force-push, deploy, or change production data without the appropriate authorization. Follow the project scope rules in `AGENTS.md` and ask about consequential product decisions.
