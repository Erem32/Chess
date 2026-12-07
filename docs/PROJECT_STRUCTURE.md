# Project structure

This guide shows where to start when changing the online chess MVP. For setup, development accounts, and API endpoints, see the [README](../README.md).

## At a glance

| Path | Purpose |
| --- | --- |
| [frontend/](../frontend/) | React interface and browser-side API clients. |
| [backend/](../backend/) | FastAPI application, game logic, persistence, and tests. |
| [docker-compose.yml](../docker-compose.yml) | Starts the frontend, backend, and PostgreSQL services. |
| [docker-compose.preview.yml](../docker-compose.preview.yml) | Runs a local production frontend build with its own backend and database. |
| [.env.example](../.env.example) | Example development configuration. |
| [AGENTS.md](../AGENTS.md) | Instructions for coding agents, including project rules and checks. |
| [CONTRIBUTING.md](../CONTRIBUTING.md) | Developer workflow, checks, and contribution guidance. |

The frontend sends HTTP requests and opens a game WebSocket to the backend. The backend uses PostgreSQL to store users, queue entries, games, moves, and chat messages. Server-side chess validation is the authority for game state.

## Backend

The Python application lives in [backend/app/](../backend/app/).

| Location | Responsibility |
| --- | --- |
| [main.py](../backend/app/main.py) | Creates the FastAPI app, health endpoint, and route registrations. |
| [api/v1/](../backend/app/api/v1/) | HTTP routes for auth, users, games, matchmaking, and learning; [router.py](../backend/app/api/v1/router.py) groups them. |
| [api/deps.py](../backend/app/api/deps.py) | Dependencies including current-user authentication. |
| [api/websocket.py](../backend/app/api/websocket.py) | Authenticates game sockets, validates messages, and delegates game actions to services. |
| [core/](../backend/app/core/) | Configuration, password hashing, and JWT helpers. |
| [services/](../backend/app/services/) | Auth, matchmaking, game and chess behavior, user stats, and WebSocket connection management. |
| [repositories/](../backend/app/repositories/) | Database helpers for users, games, and matchmaking. |
| [models/](../backend/app/models/) | SQLAlchemy models for users, games, players, moves, queue entries, and chat messages. |
| [schemas/](../backend/app/schemas/) | Pydantic request and response types. |
| [data/](../backend/app/data/) | Server-owned practice, opening guide and teaching example content. |
| [db/](../backend/app/db/) | Database engine and sessions, model metadata, and development-user seeding. |
| [tests/](../backend/app/tests/) | Backend pytest suite. |
| [alembic/](../backend/alembic/) | Database migration configuration and versioned migrations. |

A typical HTTP request enters a route, calls a service, and reads or changes data through SQLAlchemy and repository helpers. Some game logic also queries models directly. Keep new business rules in services rather than route handlers.

### Useful files by task

| If you need to… | Start here |
| --- | --- |
| Change login or registration | [auth.py](../backend/app/api/v1/auth.py), [auth_service.py](../backend/app/services/auth_service.py), [security.py](../backend/app/core/security.py) |
| Change player matching | [matchmaking.py](../backend/app/api/v1/matchmaking.py), [matchmaking_service.py](../backend/app/services/matchmaking_service.py), [game_repository.py](../backend/app/repositories/game_repository.py) |
| Change move validation or game state | [chess_service.py](../backend/app/services/chess_service.py) and the WebSocket handler in [websocket.py](../backend/app/api/websocket.py) |
| Add practice positions or change attempt validation | [practice data](../backend/app/data/README.md), [practice_service.py](../backend/app/services/practice_service.py), and [practice.py](../backend/app/api/v1/practice.py) |
| Change game review analysis or replace the stub provider | [analysis/](../backend/app/services/analysis/) (provider interface and `MockAnalysisProvider`), [analysis_service.py](../backend/app/services/analysis_service.py), [analysis.py](../backend/app/api/v1/analysis.py), `ANALYSIS_MODE` in [config.py](../backend/app/core/config.py) |
| Change resign, draw, history, or active-game endpoints | [games.py](../backend/app/api/v1/games.py), [game_service.py](../backend/app/services/game_service.py), and [chess_service.py](../backend/app/services/chess_service.py) |
| Change database tables | The relevant file in [models/](../backend/app/models/) and a new migration in [alembic/versions/](../backend/alembic/versions/) |
| Change settings or seeded users | [config.py](../backend/app/core/config.py), [seed.py](../backend/app/db/seed.py), and [.env.example](../.env.example) |

## Frontend

The React application lives in [frontend/src/](../frontend/src/).

| Location | Responsibility |
| --- | --- |
| [main.jsx](../frontend/src/main.jsx) | Mounts the app and providers. |
| [App.jsx](../frontend/src/App.jsx) | Defines page routes and the overall layout. |
| [pages/](../frontend/src/pages/) | Login, registration, dashboard, game, history, lessons, puzzles, opening, examples, and settings screens. |
| [components/](../frontend/src/components/) | Reusable interface pieces such as the chessboard, game action panels, chat, navigation, and move history. |
| [features/game/](../frontend/src/features/game/) | Shared game presentation, socket-event normalization and snapshot buffering, reconnect scheduling, background state refresh, board consistency checks, chat history navigation, draw-claim request handling, and chat acknowledgement tracking. |
| [features/opening/](../frontend/src/features/opening/) | Browser-local completion storage for opening guides, separated by user ID. |
| [features/lessons/](../frontend/src/features/lessons/) | Browser-local lesson progress per user, the start/next markers and topic counts. |
| [features/onboarding/](../frontend/src/features/onboarding/) | Start-guide step logic for new players on the Play overview. |
| [api/](../frontend/src/api/) | REST calls, WebSocket connection, and token storage helpers. |
| [context/](../frontend/src/context/) | Authentication and per-user, browser-local preferences ([preferences.js](../frontend/src/features/settings/preferences.js)). |
| [styles/](../frontend/src/styles/) | Shared CSS. |
| [frontend/e2e/](../frontend/e2e/) | Browser checks for the game and learning screens; some require disposable services. |

## Follow the main flows

1. **Login:** [LoginPage.jsx](../frontend/src/pages/LoginPage.jsx) calls the frontend auth client. The backend auth route calls `auth_service` and security helpers. The frontend stores the returned token in browser storage and loads the current user once through the authentication provider. Protected routes offer a retry on temporary session-check failures and return an invalid session to login while preserving the requested destination.
2. **Matchmaking:** [DashboardPage.jsx](../frontend/src/pages/DashboardPage.jsx) requests a match and polls its status. The backend matchmaking service uses the database queue to return an existing game, wait for an opponent, or create a game.
3. **A move:** [ChessBoard.jsx](../frontend/src/components/ChessBoard.jsx) and [GamePage.jsx](../frontend/src/pages/GamePage.jsx) send a UCI move over the game WebSocket. The handler in `api/websocket.py` calls `chess_service.py`, which checks the player and turn, validates the move with python-chess, stores the result, and broadcasts the new state. The board stays disabled while a submitted move awaits confirmation and reconnects to synchronize if confirmation times out.
4. **Reloading a game:** The game page retrieves the current game and moves through REST, then connects to the WebSocket for live messages. After connecting or reconnecting it buffers live game events while reading a consistent game and move snapshot, then applies any newer moves. If a background game read disagrees with the displayed board, play is disabled and the socket reconnects to obtain a consistent snapshot. A temporary connection failure triggers retries with backoff; the board remains disabled during synchronization. The game page reloads bounded chat history and merges it with live messages by ID.

Moves, draw actions, resignations, and aborts lock affected game rows before changing their state. The database transaction serializes competing changes on PostgreSQL; abort locks games in ID order. Matchmaking uses a separate PostgreSQL advisory lock.

The game page uses `useGamePolling` for background updates to HTTP-driven game actions; the refresh controller ignores responses superseded by live events, newer polls, or page cleanup.

`ChessBoard` always outlines the selected piece; legal-move dots follow the `showLegalMoves` preference. It also accepts `assistSquare` (outline a piece and dot its legal squares), `markedSquares` (`{ square: "hint" | "target" | "from" }`) and `arrows` (`[{ startSquare, endSquare, color }]`).

The game room adds a Tips tab after Moves and Chat when coach tips are on. Tips come from the stub provider in [features/insights/tips.js](../frontend/src/features/insights/tips.js) (`getTip(position, moveNumber)`, static advice keyed by move range, not position analysis); "Show a hint" outlines a piece of the tip's type. During a player's first game (no completed games), three non-modal coach marks point at the board, the game actions and the Tips tab; progress is stored in `coachMarksSeen`.

`ChessBoard` accepts an optional `onInvalidAttempt({ sourceSquare, targetSquare })` callback for practice screens. It reports locally rejected attempts without a chess-rule explanation; practice consumers must validate the move on the backend. The online game omits the callback.

Game WebSockets open a database session for initial authorization and state, then a fresh session for each received message. Idle sockets do not retain a database session between messages.

Automatic fivefold repetition and threefold draw claims replay persisted UCI moves from the standard starting position and are applied only if the reconstructed FEN matches the stored current position. The server detects the 75-move rule and 50-move claims from the FEN. Claim requests are rechecked under the game row lock and do not play a declared move when successful.

Backend tests are grouped by auth, matchmaking/game behavior, chess service, and health. Use the [README test commands](../README.md#tests-and-checks) and manually check both players when changing the live game flow.

The PostgreSQL concurrency tests in `test_game_concurrency_postgres.py` are skipped unless `TEST_POSTGRES_URL` points to a disposable PostgreSQL database whose name starts with `chess_test_`. They create and remove a unique schema in that database. They verify row-lock contention and competing game outcomes; SQLite tests do not verify PostgreSQL locking.

The lessons and puzzles screens load exercises from the practice API and send moves for server validation. Multi-move puzzles replay the server-owned solution line, including the opponent's replies. Solved puzzle IDs are kept in browser local storage per user, independently of online game state.

The opening guide service validates the authored catalog and sends positions to a read-only board; it does not create or change online games. Completion is saved only in the browser and is not synchronized with the backend.

New players (no completed games, no active game or search) see a three-step start guide on the Play overview instead of the "Find a game" hero; steps are links to lesson 1, puzzle 1 and matchmaking, and the guide can be hidden in place or in Settings. The lessons tab has a start card for the first incomplete lesson, topic chips from `topic_group`, and a "What you will learn" column from `summary`. In a lesson, two wrong tries mark the target piece's legal squares (when coach tips are on) and a third offers the solution via `GET /api/v1/practice/lessons/{id}/hint` and `/solution`.

Lessons, puzzles, opening guides, and teaching examples share responsive catalog pagination; lesson and example cards retain their topic labels. Teaching examples use a shared read-only guide component; the opening page uses the same read-only board and learning layout. The server validates their example positions and moves before returning them. The dashboard links to lessons, puzzles, openings and examples.

On narrow screens the main navigation collapses into a menu, and practice and illustrated-guide instructions appear before the board.

At the compact game breakpoint (≤1100px) the game room shows player strips around the board, three large Moves/Chat/Tips buttons and a Game actions button that opens a bottom sheet ([GameActionsSheet.jsx](../frontend/src/components/GameActionsSheet.jsx)) with Offer draw, Check draw claim and Resign; focus starts on the sheet title. At ≤560px the board runs edge to edge (about 46px squares at 375px), body text is at least 16px and action buttons are 48px high. On touch screens "Confirm move" ([confirmMove.js](../frontend/src/features/game/confirmMove.js)) holds a chosen move in a Cancel/Confirm bar before it is sent; it follows the setting once changed and is otherwise on for the first three games played on a touch screen.

The main navigation marks the current page and collapses on narrow screens. Learning pages use shared board layouts; the opening selector presents a searchable list with completion filters.

Initial page requests use quiet, space-reserving placeholders. The Play dashboard keeps active-game controls in its matchmaking panel, and the game screen waits for the server position before displaying a board.

Learning detail screens group the dashboard and section-list return controls in the header. Their boards can grow to 720 CSS pixels on larger displays, while respecting the available viewport height; longer content and very small screens can still scroll.

The history page uses the paginated history API, displays each opponent and result, accuracy and findings chips from `analysis_summary`, and links to the existing game screen ("Open game N") and to the review of finished games; its list scrolls independently. With reviewed games, wide screens add a latest-game sentence, a "Your progress" accuracy line and up to two "Focus next" links chosen from the themes of recent mistakes ([focusNext.js](../frontend/src/features/review/focusNext.js)).

The review screen ([ReviewPage.jsx](../frontend/src/pages/ReviewPage.jsx), `/history/:gameId/review?ply=n`) shows an evaluation bar, red/green arrows for the played and better move, a classified move list and an explanation card for flagged moves; `detailedReview` adds the line from the provider. "Try it yourself" (`/history/:gameId/review/try?ply=n`) reuses [PuzzleExercise.jsx](../frontend/src/components/PuzzleExercise.jsx), the shared puzzle activity, with server-checked attempts. After a finished game with moves, the game room shows a summary, the key moment (the board shows its position and threat arrow, with a toggle to the final position) and Review/Find new game actions; aborted games and games without moves show neither. The shared `PageHeader` keeps top-level page headings consistent.
