import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getMyHistory } from "../api/games.js";
import LoadingPlaceholder from "../components/LoadingPlaceholder.jsx";
import PageHeader from "../components/PageHeader.jsx";
import UiIcon from "../components/UiIcon.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { formatGameDuration, formatPlayerColor, resolveGameStatusClass } from "../features/game/gamePresentation.js";
import { historyDate, historyOpponent, historyStatus } from "../features/game/historyPresentation.js";
import "./LessonsPage.css";
import "./HistoryPage.css";

export default function HistoryPage() {
  const { user } = useAuth();
  const [games, setGames] = useState(null);
  const [error, setError] = useState("");
  const [nextBeforeId, setNextBeforeId] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getMyHistory()
      .then((data) => {
        if (!active) return;
        setGames(data?.games ?? []);
        setNextBeforeId(data?.next_before_id ?? null);
      })
      .catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [attempt]);

  async function loadMore() {
    if (loadingMore || nextBeforeId == null) return;
    setLoadingMore(true);
    setError("");
    try {
      const data = await getMyHistory({ beforeId: nextBeforeId });
      setGames((current) => [...current, ...(data?.games ?? [])]);
      setNextBeforeId(data?.next_before_id ?? null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMore(false);
    }
  }

  return <section className="study-page history-page">
    <PageHeader eyebrow="YOUR GAMES" title="Game history" description="Your games, most recent first." />
    <div className="history-archive">
      {games?.length === 0 && <div className="history-archive-header"><h2>All games</h2><span className="muted">Most recent first</span></div>}
      {error && <p className="error" role="alert">Could not load game history: {error}</p>}
      {error && games === null && <button type="button" className="secondary-button" onClick={() => { setError(""); setAttempt((value) => value + 1); }}>Retry</button>}
      {games === null && !error ? <LoadingPlaceholder label="Loading game history" count={2} /> :
        games === null ? null : games.length === 0 ? <div className="history-empty">
          <span className="history-empty-icon" aria-hidden="true"><span>♔</span><span>♚</span></span>
          <h3>No games yet</h3><p className="muted">Play your first game to start your history.</p>
          <Link to="/dashboard" className="history-empty-link">Find a game <UiIcon name="arrow" /></Link>
        </div> : <div className="history-list" role="region" aria-label="Games" tabIndex={0}>
          {games[0].status !== "aborted" && <div className="history-featured">
            <div><span className="history-featured-label">{games[0].status === "active" || games[0].status === "waiting" ? "Game in progress" : "Latest game"}</span>
              <h3>Game #{games[0].id}</h3><span className="history-featured-result">{historyStatus(games[0], user?.id)}</span>
              <p>Opponent: {historyOpponent(games[0], user?.id)} · {formatPlayerColor(games[0], user?.id, "Color unavailable")}</p></div>
            <Link to={`/games/${games[0].id}`} aria-label={`${games[0].status === "active" || games[0].status === "waiting" ? "Resume" : "Review"} latest game`}>
              {games[0].status === "active" || games[0].status === "waiting" ? "Resume game" : "Review game"}
            </Link>
          </div>}
          <div className="history-table-shell">
          <div className="history-archive-header"><h2>All games</h2><span className="muted">Most recent first</span></div>
          <div className="history-columns" aria-hidden="true"><span>Game</span><span className="history-desktop-column">Opponent</span><span>Result</span><span className="history-desktop-column">Side</span><span className="history-desktop-column">Started</span><span className="history-compact-column">Details</span><span /></div>
          {games.map((game) => {
            const color = formatPlayerColor(game, user?.id);
            const opponent = historyOpponent(game, user?.id);
            return <article key={game.id} className="history-row">
            <div className="history-game-icon" aria-hidden="true">{color === "Black" ? "♟" : color === "White" ? "♙" : <UiIcon name="board" />}</div>
            <div className="history-game-main"><strong>Game #{game.id}</strong><span className="history-opponent">{opponent === "Opponent unavailable" ? opponent : `vs ${opponent}`}</span></div>
            <span className={resolveGameStatusClass(game, user?.id)}>{historyStatus(game, user?.id)}</span>
            <div className="history-game-details"><span className="history-game-side">{color === "Unknown" ? "Color unavailable" : `${color} pieces`}</span><span className="history-game-date">{historyDate(game.started_at)}{game.status !== "active" && game.status !== "waiting" && <small>{game.finished_at ? formatGameDuration(game) : "Unknown duration"}</small>}</span></div>
            <Link className="history-open" to={`/games/${game.id}`} aria-label={`${game.status === "active" || game.status === "waiting" ? "Resume" : "Open"} game ${game.id}`}>
              {game.status === "active" || game.status === "waiting" ? "Resume" : "Open"} <UiIcon name="arrow" />
            </Link>
          </article>;
          })}
          </div>
          {games[0].status === "aborted" && <Link className="history-find-game" to="/dashboard">Find a game</Link>}
        </div>}
      {games !== null && nextBeforeId != null && <div className="history-more"><button type="button" className="secondary-button" disabled={loadingMore} onClick={loadMore}>
        {loadingMore ? "Loading..." : error ? "Retry loading more" : "Load more"}
      </button></div>}
    </div>
  </section>;
}
