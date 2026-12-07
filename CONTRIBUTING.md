# Contributing

React/FastAPI chess app; the backend is authoritative for game state and move legality. Rules and quick checks are in [AGENTS.md](AGENTS.md); code locations are in [project structure](docs/PROJECT_STRUCTURE.md).

## Run and check

- Start: see [README setup](README.md#run-locally) (`docker compose up --build`). Never commit a real `.env`, credentials or database contents.
- Frontend: `cd frontend && npm ci && npm test && npm run lint && npm run build`
- Backend: install `backend/requirements-dev.txt` (Python 3.12), then `pytest -q` and `ruff check app alembic` from `backend/`.
- PostgreSQL concurrency tests run only when `TEST_POSTGRES_URL` points to a disposable database named `chess_test_*`.
- Browser checks: [README tests and checks](README.md#tests-and-checks). Those that register users or create games need a disposable environment.

## Making a change

Keep routes thin and rules in backend services, add a test for new behavior, and add an Alembic migration for schema changes. CI runs lint, tests, migrations and the browser smoke test on every push.
