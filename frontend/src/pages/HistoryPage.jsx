import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getMyHistory } from "../api/games.js";
import LoadingPlaceholder from "../components/LoadingPlaceholder.jsx";
import PageHeader from "../components/PageHeader.jsx";
import UiIcon from "../components/UiIcon.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { formatGameDuration, formatPlayerColor, resolveGameStatusClass } from "../features/game/gamePresentation.js";
import { historyDate, historyOpponent, historyStatus } from "../features/game/historyPresentation.js";
import { accuracyTrend, focusNextLinks, trendPoints } from "../features/review/focusNext.js";
import { findingChips, historySentence } from "../features/review/review.js";
import "./LessonsPage.css";
import "./HistoryPage.css";

const isOngoing = (game) => game.status === "active" || game.status === "waiting";

function FeaturedGame({ game, userId, className = "" }) {
  const ongoing = isOngoing(game);
  const summary = game.analysis_summary;
  if (summary && !ongoing) {
    return <div className={`history-featured history-featured--summary ${className}`.trim()}>
      <div><span className="history-featured-label">Latest game</span>
        <h3>Game #{game.id} vs {historyOpponent(game, userId)} · {formatPlayerColor(game, userId, "Color unavailable")} pieces</h3>
        <span className="history-featured-result">{historyStatus(game, userId)}</span>
        <p>{historySentence(summary)}</p></div>
      <Link to={`/history/${game.id}/review`} aria-label="Review latest game">Review game</Link>
    </div>;
  }
  return <div className={`history-featured ${className}`.trim()}>
    <div><span className="history-featured-label">{ongoing ? "Game in progress" : "Latest game"}</span>
      <h3>Game #{game.id}</h3><span className="history-featured-result">{historyStatus(game, userId)}</span>
      <p>Opponent: {historyOpponent(game, userId)} · {formatPlayerColor(game, userId, "Color unavailable")}</p></div>
    <Link to={`/games/${game.id}`} aria-label={`${ongoing ? "Resume" : "Review"} latest game`}>{ongoing ? "Resume game" : "Review game"}</Link>
  </div>;
}

function ProgressCard({ games }) {
  const values = accuracyTrend(games);
  if (values.length === 0) return null;
  const points = trendPoints(values);
  const last = points.at(-1);
  return <section className="history-side-card history-progress" aria-labelledby="history-progress-title">
    <h2 id="history-progress-title">Your progress</h2>
    <svg viewBox="0 0 300 70" role="img" aria-label={`Accuracy over your last ${values.length} reviewed game${values.length === 1 ? "" : "s"}: ${values.join("%, ")}%`}>
      {points.length > 1 && <polyline points={points.map((point) => `${point.x},${point.y}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />}
      <circle cx={last.x} cy={last.y} r="5" className="history-progress-dot" />
    </svg>
    <p>Accuracy over your last games</p>
  </section>;
}

function FocusNextCard({ games }) {
  const links = focusNextLinks(games);
  if (links.length === 0) return null;
  return <section className="history-side-card history-focus" aria-labelledby="history-focus-title">
    <h2 id="history-focus-title">Focus next</h2>
    <ul>{links.map((link) => <li key={link.to}><Link to={link.to}><span><strong>{link.kind}: {link.title}</strong><small>{link.detail}</small></span><UiIcon name="arrow" /></Link></li>)}</ul>
  </section>;
}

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

  const featured = games?.length > 0 && games[0].status !== "aborted" ? games[0] : null;
  const hasInsights = Boolean(games?.some((game) => game.analysis_summary));

  return <section className={`study-page history-page${hasInsights ? " history-page--insights" : ""}`}>
    <PageHeader eyebrow="YOUR GAMES" title="Game history" description="Your games, most recent first." />
    {/* With insights, wide screens show the latest game above the table and side cards. */}
    {featured && hasInsights && <FeaturedGame game={featured} userId={user?.id} className="history-featured--wide" />}
    <div className="history-body">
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
          {featured && <FeaturedGame game={featured} userId={user?.id} className={hasInsights ? "history-featured--inline" : ""} />}
          <div className="history-table-shell">
          <div className="history-archive-header"><h2>All games</h2><span className="muted">Most recent first</span></div>
          <div className="history-columns" aria-hidden="true"><span>Game</span><span className="history-desktop-column">Opponent</span><span>Result</span><span className="history-desktop-column">Side</span>
            <span className="history-desktop-column">Accuracy</span><span className="history-desktop-column">Findings</span><span className="history-desktop-column">Started</span><span className="history-compact-column">Details</span><span /></div>
          {games.map((game) => {
            const color = formatPlayerColor(game, user?.id);
            const opponent = historyOpponent(game, user?.id);
            const summary = game.analysis_summary;
            const chips = findingChips(summary);
            return <article key={game.id} className="history-row">
            <div className="history-game-icon" aria-hidden="true">{color === "Black" ? "♟" : color === "White" ? "♙" : <UiIcon name="board" />}</div>
            <div className="history-game-main"><Link className="history-game-link" to={`/games/${game.id}`} aria-label={`Open game ${game.id}`}><strong>Game #{game.id}</strong></Link><span className="history-opponent">{opponent === "Opponent unavailable" ? opponent : `vs ${opponent}`}</span></div>
            <span className={resolveGameStatusClass(game, user?.id)}>{historyStatus(game, user?.id)}</span>
            <div className="history-game-details"><span className="history-game-side">{color === "Unknown" ? "Color unavailable" : `${color} pieces`}</span>
              <span className="history-accuracy"><span className="history-compact-label">Accuracy </span>{summary ? `${summary.accuracy}%` : "–"}</span>
              <span className="history-findings">{chips.length ? chips.map((chip) => <span key={chip.kind} className={`chip chip--${chip.kind}`}>{chip.text}</span>) : summary ? <span className="muted">No findings</span> : "–"}</span>
              <span className="history-game-date">{historyDate(game.started_at)}{!isOngoing(game) && <small>{game.finished_at ? formatGameDuration(game) : "Unknown duration"}</small>}</span></div>
            {isOngoing(game) ? <Link className="history-open" to={`/games/${game.id}`} aria-label={`Resume game ${game.id}`}>Resume <UiIcon name="arrow" /></Link>
              : summary ? <Link className="history-review" to={`/history/${game.id}/review`} aria-label={`Review game ${game.id}`}>Review</Link>
                : <span className="history-no-review" aria-hidden="true">–</span>}
          </article>;
          })}
          </div>
          {games[0].status === "aborted" && <Link className="history-find-game" to="/dashboard">Find a game</Link>}
        </div>}
      {games !== null && nextBeforeId != null && <div className="history-more"><button type="button" className="secondary-button" disabled={loadingMore} onClick={loadMore}>
        {loadingMore ? "Loading..." : error ? "Retry loading more" : "Load more"}
      </button></div>}
    </div>
    {hasInsights && <aside className="history-side" aria-label="Insights"><ProgressCard games={games} /><FocusNextCard games={games} /></aside>}
    </div>
  </section>;
}
