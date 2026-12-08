import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import ChessBoard from "../components/ChessBoard.jsx";
import ConfirmationDialog from "../components/ConfirmationDialog.jsx";
import DecorativeChessboard from "../components/DecorativeChessboard.jsx";
import LoadingPlaceholder from "../components/LoadingPlaceholder.jsx";
import PageHeader from "../components/PageHeader.jsx";
import StartGuide from "../components/StartGuide.jsx";
import UiIcon from "../components/UiIcon.jsx";
import "./LessonsPage.css";
import "./DashboardPage.css";
import { getMyStats } from "../api/auth.js";
import {
  abortMyActiveGames,
  getMatchmakingStatus,
  getGameMoves,
  getMyActiveGame,
  getMyHistory,
  joinMatchmaking,
  leaveMatchmaking
} from "../api/games.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useSettings } from "../context/SettingsContext.jsx";
import { loadLessonProgress } from "../features/lessons/lessonProgress.js";
import { buildStartGuide, shouldShowStartGuide, START_LESSON_ID, START_PUZZLE_ID } from "../features/onboarding/startGuide.js";
import { loadPuzzleProgress } from "../features/puzzles/puzzleProgress.js";
import { formatGameDuration, formatPlayerColor, humanizeGameValue, resolveGameStatusClass, resolvePlayerResult } from "../features/game/gamePresentation.js";

const EMPTY_STATS = {
  wins: 0,
  losses: 0,
  draws: 0,
  games_played: 0
};

const MATCHMAKING_PENDING_KEY = "matchmaking_pending";
const LEARNING_LINKS = [
  { title: "Lessons", description: "Learn one rule at a time, with a move to try", path: "/lessons", symbol: "♞" },
  { title: "Examples", description: "Watch a move explained step by step", path: "/examples", symbol: "♘" },
  { title: "Puzzles", description: "Find the best move in a position", path: "/puzzles", symbol: "♟" },
  { title: "Openings", description: "Learn the first moves of famous games", path: "/opening", symbol: "♝" }
];

function browserStorage() {
  try { return window.localStorage; } catch { return null; }
}

function resolveGameId(data) {
  return data?.game_id ?? data?.game?.id ?? data?.id ?? null;
}

function isMatchmakingPending() {
  return sessionStorage.getItem(MATCHMAKING_PENDING_KEY) === "true";
}

function setMatchmakingPending(value) {
  if (value) {
    sessionStorage.setItem(MATCHMAKING_PENDING_KEY, "true");
    return;
  }
  sessionStorage.removeItem(MATCHMAKING_PENDING_KEY);
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { startGuideHidden, setPreference } = useSettings();
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [desktopQueue, setDesktopQueue] = useState(() => window.matchMedia("(min-width: 1100px)").matches);
  const [activeGame, setActiveGame] = useState(null);
  const [lastMove, setLastMove] = useState(null);
  const [confirmAbort, setConfirmAbort] = useState(false);
  const [checkingActiveGame, setCheckingActiveGame] = useState(true);
  const [recentGames, setRecentGames] = useState(null);
  const [historyError, setHistoryError] = useState("");
  const matchmakingRevision = useRef(0);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1100px)");
    const update = (event) => setDesktopQueue(event.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    let active = true;

    getMyStats()
      .then((data) => {
        if (active) setStats({ ...EMPTY_STATS, ...(data ?? {}) });
      })
      .catch((err) => {
        if (active) setStatsError(err.message);
      });

    getMyActiveGame()
      .then((data) => {
        if (!active) return;
        if (data?.id && isMatchmakingPending()) {
          setMatchmakingPending(false);
          navigate(`/games/${data.id}`);
          return;
        }
        setActiveGame(data?.id ? data : null);
      })
      .catch((err) => {
        if (active) setError(`Could not check your active game: ${err.message}`);
      })
      .finally(() => { if (active) setCheckingActiveGame(false); });

    const initialMatchmakingRevision = matchmakingRevision.current;
    getMatchmakingStatus()
      .then((data) => {
        if (!active || initialMatchmakingRevision !== matchmakingRevision.current) return;
        const gameId = resolveGameId(data);
        if (gameId && isMatchmakingPending()) {
          setMatchmakingPending(false);
          setIsWaiting(false);
          navigate(`/games/${gameId}`);
          return;
        }
        if (data?.status === "waiting") {
          setMatchmakingPending(true);
          setIsWaiting(true);
          setStatus("Waiting for another player");
        }
      })
      .catch((err) => {
        if (active && initialMatchmakingRevision === matchmakingRevision.current) {
          setError(`Could not check matchmaking: ${err.message}`);
        }
      });

    getMyHistory({ limit: 5 })
      .then((data) => {
        if (active) setRecentGames(data?.games ?? []);
      })
      .catch((err) => {
        if (active) setHistoryError(err.message);
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  useEffect(() => {
    if (!activeGame?.id || !activeGame.current_fen) {
      setLastMove(null);
      return undefined;
    }
    let current = true;
    setLastMove(null);
    getGameMoves(activeGame.id).then((data) => {
      if (!current) return;
      const moves = Array.isArray(data?.moves) ? data.moves : [];
      const move = moves.at(-1);
      // Do not associate a later move with the dashboard's earlier position snapshot.
      if (move?.fen_after_move === activeGame.current_fen) setLastMove(move);
    }).catch(() => { if (current) setLastMove(null); });
    return () => { current = false; };
  }, [activeGame?.id, activeGame?.current_fen]);

  useEffect(() => {
    if (!isWaiting && !isMatchmakingPending()) return undefined;

    let active = true;

    async function checkMatchmakingStatus() {
      const revision = matchmakingRevision.current;
      try {
        const data = await getMatchmakingStatus();
        if (!active || revision !== matchmakingRevision.current) return;
        const gameId = resolveGameId(data);
        if (gameId) {
          setMatchmakingPending(false);
          setIsWaiting(false);
          setActiveGame(data.game ?? { id: gameId });
          navigate(`/games/${gameId}`);
          return;
        }
        if (data?.status === "idle") {
          setMatchmakingPending(false);
          setIsWaiting(false);
          setStatus("");
          return;
        }
        setStatus(data?.message ?? "Waiting for another player");
      } catch (err) {
        if (active && revision === matchmakingRevision.current) setError(err.message);
      }
    }

    checkMatchmakingStatus();
    const intervalId = window.setInterval(checkMatchmakingStatus, 1500);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [isWaiting, navigate]);

  // "Find new game" after a game opens the overview and joins matchmaking once.
  const findGameRequested = Boolean(location.state?.findGame);
  useEffect(() => {
    if (!findGameRequested || checkingActiveGame) return;
    navigate(location.pathname, { replace: true, state: null });
    if (!activeGame?.id && !isWaiting) handleJoinQueue();
  }, [findGameRequested, checkingActiveGame]);

  async function handleJoinQueue() {
    matchmakingRevision.current += 1;
    setIsJoining(true);
    setStatus("");
    setError("");
    if (activeGame?.id) {
      setIsJoining(false);
      setError("End or resume your active game before joining matchmaking.");
      return;
    }
    try {
      setMatchmakingPending(true);
      const data = await joinMatchmaking();
      const gameId = resolveGameId(data);
      if (gameId) {
        setMatchmakingPending(false);
        navigate(`/games/${gameId}`);
        return;
      }
      const nextStatus = data?.status ?? data?.message ?? "Waiting for another player";
      const normalizedStatus = String(data?.status ?? nextStatus).toLowerCase();
      const waiting = normalizedStatus.includes("waiting") || normalizedStatus.includes("queued");
      setIsWaiting(waiting);
      setStatus(nextStatus);
    } catch (err) {
      setMatchmakingPending(false);
      setError(err.message);
    } finally {
      setIsJoining(false);
    }
  }

  async function handleCheckStatus() {
    matchmakingRevision.current += 1;
    setError("");
    try {
      const active = await getMyActiveGame();
      if (active?.id) {
        setActiveGame(active);
        setIsWaiting(false);
        if (isMatchmakingPending()) {
          setMatchmakingPending(false);
          navigate(`/games/${active.id}`);
          return;
        }
        setStatus("Active game found");
        return;
      }
      const data = await getMatchmakingStatus();
      const gameId = resolveGameId(data);
      if (gameId) {
        setMatchmakingPending(false);
        setIsWaiting(false);
        navigate(`/games/${gameId}`);
        return;
      }
      const nextStatus = data?.status ?? "idle";
      setIsWaiting(nextStatus === "waiting");
      setMatchmakingPending(nextStatus === "waiting");
      setStatus(nextStatus === "idle" ? "Not currently queued" : nextStatus);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleLeaveQueue() {
    if (isLeaving) return;
    matchmakingRevision.current += 1;
    setIsLeaving(true);
    setError("");
    try {
      const data = await leaveMatchmaking();
      setMatchmakingPending(false);
      setIsWaiting(false);
      setStatus(data?.message ?? "Left matchmaking");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLeaving(false);
    }
  }

  async function handleEndActiveGame() {
    setError("");
    try {
      const data = await abortMyActiveGames();
      setMatchmakingPending(false);
      setActiveGame(null);
      if (data?.games) {
        setRecentGames((currentGames) => {
          const updatedGameIds = new Set(data.games.map((game) => game.id));
          return [...data.games, ...(currentGames ?? []).filter((game) => !updatedGameIds.has(game.id))];
        });
      }
      setStatus(data?.games?.length ? "Game aborted" : "No active game to abort");
    } catch (err) {
      setError(err.message);
    }
  }

  const showDesktopQueue = desktopQueue && isWaiting && !activeGame?.id;
  const lessonDone = loadLessonProgress(browserStorage(), user?.id).completed.includes(START_LESSON_ID);
  const puzzleDone = loadPuzzleProgress(browserStorage(), user?.id).completed.includes(START_PUZZLE_ID);
  const guide = buildStartGuide({ lessonDone, puzzleDone, gameStarted: Boolean(recentGames?.length) || Number(stats?.games_played) > 0 });
  const showGuide = Boolean(stats && recentGames && !checkingActiveGame) && shouldShowStartGuide({
    completedGames: Number(stats.games_played), hidden: startGuideHidden, guide, hasActiveGame: Boolean(activeGame?.id), isSearching: isWaiting || isJoining
  });

  function handleGuideStep(stepId) {
    if (stepId === "lesson") navigate(`/lessons?lesson=${START_LESSON_ID}`);
    else if (stepId === "puzzle") navigate(`/puzzles?puzzle=${START_PUZZLE_ID}`);
    else handleJoinQueue();
  }
  const totalGames = Number(stats?.games_played ?? 0);
  const wins = Number(stats?.wins ?? 0);
  const losses = Number(stats?.losses ?? 0);
  const draws = Number(stats?.draws ?? 0);
  const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;
  const latestGames = recentGames?.slice(0, 5) ?? [];
  const activeColor = formatPlayerColor(activeGame, user?.id, "");
  const statCards = [
    { label: "Games played", value: totalGames },
    { label: "Wins", value: wins },
    { label: "Draws", value: draws },
    { label: "Losses", value: losses },
    { label: "Win rate", value: `${winRate}%` }
  ];

  return (
    <section className={`dashboard-page${showGuide ? " dashboard-page--guide" : ""}`}>
      {confirmAbort && <ConfirmationDialog title="Abort this game?" description="Aborting is allowed only before the first move and does not count as a result. After a move, open the game to resign." confirmLabel="Abort game" onConfirm={handleEndActiveGame} onDismiss={() => setConfirmAbort(false)} />}
      <div className="dashboard-title-row">
        {showGuide ? <PageHeader eyebrow="Dashboard" title={`Welcome, ${user?.username ?? "player"}`} description="Three short steps take you from the first move to your first game." showBack={false} />
          : <PageHeader eyebrow="Dashboard" title="Play overview" showBack={false} />}
        <span className="dashboard-today">{new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date())}</span>
      </div>

      {showDesktopQueue && <section className="desktop-matchmaking" aria-label="Matchmaking">
        <div className="desktop-matchmaking-inner">
          <h1>Find a game</h1>
          <div className="desktop-matchmaking-card">
            <div className="desktop-matchmaking-copy"><span>Matchmaking</span><h2>Finding an opponent…</h2>
              <p>Waiting for another player to join.</p>
              <div className="desktop-matchmaking-error" role="status">{error}</div>
              <button type="button" className="secondary-button" aria-label="Leave queue" onClick={handleLeaveQueue} disabled={isLeaving}>{isLeaving ? "Cancelling..." : "Cancel search"}</button>
            </div>
            <DecorativeChessboard />
          </div>
        </div>
      </section>}
      <div className="dashboard-grid" inert={showDesktopQueue || undefined} aria-hidden={showDesktopQueue || undefined}>
        <div className="dashboard-main">
          {showGuide ? <StartGuide guide={guide} onStep={handleGuideStep} onHide={() => setPreference("startGuideHidden", true)} busyStep={isJoining ? "game" : null} error={error} status={status} /> :
          <section className="panel dashboard-card dashboard-play-card" data-tour="find-game">
            <div className="dashboard-position-preview">
              {checkingActiveGame ? <LoadingPlaceholder variant="board" label="Loading active game" /> : activeGame?.current_fen ? <><ChessBoard palette="study" playPieces hideNotation fen={activeGame.current_fen}
                playerColor={formatPlayerColor(activeGame, user?.id).toLowerCase() === "black" ? "black" : "white"} isInteractive={false} />
                <span>Position when loaded</span></> : !activeGame?.id && <div aria-hidden="true"><ChessBoard palette="study" playPieces hideNotation fen="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1" playerColor="white" isInteractive={false} /></div>}
            </div>
            <div className="dashboard-section-heading">
              <div>
                <h2>{activeGame?.id ? "Game in progress" : "Play online"}</h2>
              </div>
            </div>

            <div className="dashboard-search-slot">{activeGame?.id ? (
              <div className="dashboard-callout"><strong>{activeGame.turn_color === "white" || activeGame.turn_color === "black" ? `${activeGame.turn_color === "white" ? "White" : "Black"} to move` : "Game in progress"}</strong><p className="dashboard-play-note">{`Active game #${activeGame.id}${activeColor ? ` · You play ${activeColor}` : ""}`}</p><p className="dashboard-last-move">{lastMove && <>Last move <strong>{formatLastMove(lastMove)}</strong></>}</p></div>
            ) : !isWaiting ? (
              <div className="dashboard-callout"><strong>Find a game</strong><p className="dashboard-play-note">Play a game with another player.</p><p>White moves first.</p></div>
            ) : (
              <div className="dashboard-searching">
                <strong>Searching for another player</strong>
                <p className="muted">Waiting for another player. You can leave the queue at any time.</p>
              </div>
            )}</div>

            <div className="actions dashboard-actions">
              {activeGame?.id ? <>
                <button type="button" onClick={() => navigate(`/games/${activeGame.id}`)}>Resume game</button>
                <details className="dashboard-game-menu" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}>
                  <summary>Game actions</summary>
                  <div className="dashboard-game-menu-items">
                    <button type="button" onClick={() => navigate(`/games/${activeGame.id}`)}>Open game</button>
                    <button type="button" onClick={() => setConfirmAbort(true)}>Abort game</button>
                  </div>
                </details>
              </> : <>
                <button type="button" onClick={handleJoinQueue} disabled={checkingActiveGame || isJoining || isWaiting}>
                  {isJoining ? "Joining..." : isWaiting ? "Searching..." : "Join matchmaking"}
                </button>
                <button type="button" className="secondary-button" onClick={handleLeaveQueue} disabled={isLeaving} aria-hidden={!isWaiting} tabIndex={isWaiting ? undefined : -1} style={{ visibility: isWaiting ? "visible" : "hidden" }}>Leave queue</button>
                <button type="button" className="secondary-button" onClick={handleCheckStatus} disabled={checkingActiveGame}>Check status</button>
              </>}
            </div>
            <div className="dashboard-feedback-slot" role="status">
              {status && !(isWaiting && status === "Waiting for another player") && <p className="dashboard-status">{status}</p>}
              {error && <p className="error">{error}</p>}
            </div>
          </section>}

          <section className="panel dashboard-card dashboard-learning-card">
            <div className="dashboard-section-heading">
              <div>
                <h2>Study room</h2>
                <p className="muted">Four ways to practise. Not sure? Start with Lessons.</p>
              </div>
            </div>
            <div className="dashboard-learning-grid">
              {LEARNING_LINKS.map((item) => <button key={item.path} type="button" className="dashboard-learning-link"
                aria-label={`Open ${item.title.toLowerCase()}`} onClick={() => navigate(item.path)}>
                <span className="dashboard-learning-symbol" aria-hidden="true">{item.symbol}</span>
                <span><strong>{item.title}{item.path === "/lessons" && !lessonDone && <span className="chip chip--lime start-here-tag">Start here</span>}</strong><span>{item.description}</span></span>
                <UiIcon name="arrow" />
              </button>)}
            </div>
          </section>

          <section className="panel dashboard-card dashboard-history-card">
            <div className="dashboard-section-heading">
              <div>
                <h2>Recent games</h2>
                <p className="muted">Your newest games from the existing game history.</p>
              </div>
              <button type="button" className="secondary-button" onClick={() => navigate("/history")}>
                View history
              </button>
            </div>

            {historyError ? (
              <p className="error">Could not load recent games: {historyError}</p>
            ) : recentGames === null ? (
              <LoadingPlaceholder label="Loading recent games" count={1} />
            ) : latestGames.length === 0 ? (
              <p className="muted dashboard-empty-state">
                {showGuide ? "Your games will appear here after you play. Each one can be reviewed with move-by-move explanations." : "No games yet. Your active and completed games will appear here."}
              </p>
            ) : (
              <div className="latest-games-list">
                <div className="latest-games-columns" aria-hidden="true"><span>Game</span><span>Result</span><span>Side</span><span>Date</span><span /></div>
                {latestGames.map((game) => (
                  <article key={game.id} className="latest-game-row">
                    <div className="latest-game-copy">
                      <div className="latest-game-title">
                        <strong>Game #{game.id}</strong>
                        <span className={resolveGameStatusClass(game, user?.id)}>
                          {formatLatestGameStatus(game, user?.id)}
                        </span>
                      </div>
                      <p className="muted latest-game-meta">
                        <span className="latest-game-side">{formatPlayerColor(game, user?.id, "Unknown color")}</span>
                        <span className="latest-game-duration">{formatGameDuration(game)}</span>
                        <span className="latest-game-date">{game.started_at ? formatGameDate(game.started_at) || "Date unavailable" : "Date unavailable"}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      className="secondary-button latest-game-action"
                      onClick={() => navigate(`/games/${game.id}`)}
                    >
                      <span>Open</span><UiIcon name="arrow" />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="dashboard-sidebar">
          <section className="panel dashboard-card dashboard-stats-panel">
            <div className="dashboard-section-heading">
              <div>
                <h2>Your record</h2>
                <p className="muted">Based on completed games.</p>
              </div>
            </div>
            {statsError ? <p className="error" role="alert">Could not load statistics: {statsError}</p> :
              <div className="dashboard-stat-grid" aria-busy={!stats} role={!stats ? "status" : undefined} aria-label={!stats ? "Loading statistics" : undefined}>
                {statCards.map((item) => (
                  <div key={item.label} className="dashboard-stat-card">
                    <span className="muted">{item.label}</span>
                    <strong>{stats ? item.value : <span className="loading-block loading-stat-value" aria-hidden="true" />}</strong>
                  </div>
                ))}
              </div>}

          </section>
        </aside>
      </div>
    </section>
  );
}

function formatLastMove(move) {
  const ply = Number(move.move_number);
  const turn = Number.isInteger(ply) && ply > 0 ? `${Math.ceil(ply / 2)}${ply % 2 === 0 ? "..." : "."} ` : "";
  return `${turn}${move.move_san || move.move_uci || ""}`;
}

function formatLatestGameStatus(game, userId) {
  const status = game?.status ?? "";
  const playerResult = resolvePlayerResult(game, userId);

  if (status === "waiting") return "Waiting";
  if (status === "active") return "In progress";
  if (status === "aborted") return "Aborted";
  if (playerResult === "win") return "Won";
  if (playerResult === "loss") return "Lost";
  if (playerResult === "draw") return "Draw";

  return humanizeGameValue(game?.result || status || "Unknown");
}

function formatGameDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    month: "short"
  });
}
