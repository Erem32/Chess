import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { getGameAnalysis } from "../api/analysis.js";
import { getGame, getGameMoves } from "../api/games.js";
import ChessBoard from "../components/ChessBoard.jsx";
import { SegmentedControl } from "../components/Controls.jsx";
import EvalBar from "../components/EvalBar.jsx";
import LoadingPlaceholder from "../components/LoadingPlaceholder.jsx";
import { ReviewTipDetail, ReviewTipsCard } from "../components/ReviewTips.jsx";
import UiIcon from "../components/UiIcon.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useSettings } from "../context/SettingsContext.jsx";
import {
  clampPly, classificationLabel, classificationMark, fenAfterUci, isFlagged, moveLabel, moveRows, nextFlaggedPly,
  positionsFromMoves, uciArrow
} from "../features/review/review.js";
import { beginnerTips } from "../features/review/beginnerTips.js";

const PLAYED_ARROW = "#c8553d";
const BETTER_ARROW = "#4f9a3c";

export default function ReviewPage() {
  const { gameId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { detailedReview, setPreference } = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [showBetter, setShowBetter] = useState(false);

  useEffect(() => {
    let active = true;
    setData(null);
    setError("");
    Promise.all([getGame(gameId), getGameMoves(gameId), getGameAnalysis(gameId)])
      .then(([game, movesData, analysis]) => { if (active) setData({ game, moves: movesData?.moves ?? [], analysis }); })
      .catch((err) => { if (active) setError(err.status === 409 ? "Only finished games with moves can be reviewed." : err.message); });
    return () => { active = false; };
  }, [gameId, attempt]);

  const total = data?.analysis.moves.length ?? 0;
  const ply = data ? clampPly(searchParams.get("ply"), total) : 0;
  const analysed = data?.analysis.moves ?? [];
  const current = ply > 0 ? analysed[ply - 1] : null;
  const flagged = isFlagged(current);
  const playerColor = data?.analysis.summary.player_color ?? "white";
  const nextMistake = data ? nextFlaggedPly(analysed, ply, playerColor) : null;

  function goTo(nextPly) {
    setShowBetter(false);
    setSearchParams({ ply: String(clampPly(nextPly, total)) }, { replace: true });
  }

  useEffect(() => {
    if (!data) return undefined;
    function onKey(event) {
      if (event.target.closest?.("input, textarea, select, [role=radiogroup]")) return;
      const keys = { ArrowLeft: ply - 1, ArrowRight: ply + 1, Home: 0, End: total };
      if (!(event.key in keys)) return;
      event.preventDefault();
      setShowBetter(false);
      setSearchParams({ ply: String(clampPly(keys[event.key], total)) }, { replace: true });
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [data, ply, total, setSearchParams]);

  if (error) {
    return <section className="study-page review-page">
      <ReviewHeading gameId={gameId} />
      <p className="error" role="alert">Could not load the review: {error}</p>
      <div className="actions"><button type="button" className="secondary-button" onClick={() => setAttempt((value) => value + 1)}>Retry</button>
        <Link to="/history" className="review-back-link">Back to game history</Link></div>
    </section>;
  }
  if (!data) {
    return <section className="study-page review-page"><ReviewHeading gameId={gameId} /><LoadingPlaceholder variant="board" label="Loading review" /></section>;
  }

  const positions = positionsFromMoves(data.moves);
  const better = flagged && current.best_move_uci ? fenAfterUci(positions[ply - 1], current.best_move_uci) : null;
  let boardFen = positions[ply];
  let lastMove = data.moves[ply - 1]?.move_uci ?? null;
  let arrows = null;
  let evaluation = current ? current.eval_after : analysed[0]?.eval_before ?? 0;
  if (flagged) {
    boardFen = showBetter && better ? better.fen : positions[ply - 1];
    lastMove = showBetter ? current.best_move_uci : data.moves[ply - 2]?.move_uci ?? null;
    arrows = [showBetter ? null : uciArrow(current.uci, PLAYED_ARROW), uciArrow(current.best_move_uci, BETTER_ARROW)].filter(Boolean);
    evaluation = current.eval_before;
  }
  const explanation = current?.explanation;
  const label = current ? moveLabel(current.ply, current.san) : "";
  const tips = beginnerTips(analysed, playerColor);
  const currentTip = flagged ? null : tips.find((tip) => tip.ply === ply);
  const nextTip = tips.find((tip) => tip.ply > ply) ?? (tips[0]?.ply !== ply ? tips[0] : null);
  const tipPlies = new Set(tips.map((tip) => tip.ply));
  const caption = flagged ? (showBetter ? `After ${moveLabel(current.ply, current.best_move ?? better?.san ?? "")}` : `Before move ${Math.ceil(ply / 2)}${ply % 2 === 0 ? "…" : "."}`) : current ? `After ${label}` : "Starting position";

  return <section className="study-page review-page guide-surface">
    <ReviewHeading gameId={gameId} game={data.game} userId={user?.id} />
    <div className="review-layout">
      <div className="review-board-shell">
        <div className="review-board-row">
          <EvalBar evaluation={evaluation} />
          <ChessBoard palette="study" playPieces fen={boardFen} playerColor={playerColor} isInteractive={false} lastMove={lastMove} arrows={arrows} boardId="review-board" />
        </div>
        <div className="review-nav" role="group" aria-label="Move navigation">
          <button type="button" aria-label="First move" onClick={() => goTo(0)} disabled={ply === 0}>⏮</button>
          <button type="button" aria-label="Previous move" onClick={() => goTo(ply - 1)} disabled={ply === 0}>◀</button>
          <button type="button" aria-label="Next move" className="is-primary" onClick={() => goTo(ply + 1)} disabled={ply === total}>▶</button>
          <button type="button" aria-label="Last move" onClick={() => goTo(total)} disabled={ply === total}>⏭</button>
          <span className="review-caption" aria-live="polite">{caption}</span>
        </div>
      </div>
      <div className="review-side">
        <ReviewTipsCard tips={tips} sans={analysed.map((move) => move.san)} currentPly={ply} onSelect={goTo} />
        <section className="panel review-moves" aria-labelledby="review-moves-title">
          <div className="review-moves-heading"><h2 id="review-moves-title" className="mono-label">Moves</h2><span className="muted">? mistake · ?! slip · ! best</span></div>
          <ol className="review-move-list">
            {moveRows(analysed).map((row) => <li key={row.number}>
              <span className="review-move-number">{row.number}.</span>
              {[row.white, row.black].map((move, index) => move ? <button key={move.ply} type="button" className={`review-move${move.ply === ply ? " is-current" : ""}${isFlagged(move) ? ` is-${move.cls}` : ""}${tipPlies.has(move.ply) ? " has-tip" : ""}`}
                aria-current={move.ply === ply ? "step" : undefined} aria-label={`${moveLabel(move.ply, move.san)}${classificationLabel(move.cls) && move.cls !== "good" ? `, ${classificationLabel(move.cls).toLowerCase()}` : ""}${tipPlies.has(move.ply) ? ", beginner tip" : ""}`}
                onClick={() => goTo(move.ply)}>{move.san}{classificationMark(move.cls) && <span className="review-mark" aria-hidden="true"> {classificationMark(move.cls)}</span>}</button>
                : <span key={`empty-${index}`} />)}
            </li>)}
          </ol>
        </section>
        {flagged ? <section className={`panel review-explanation is-${current.cls}`} aria-labelledby="review-explanation-title">
          <div className="review-explanation-top">
            <span className={`chip chip--${current.cls}`}>{classificationLabel(current.cls)}</span>
            <SegmentedControl label="Explanation detail" value={detailedReview ? "detailed" : "simple"} options={[["simple", "Simple"], ["detailed", "Detailed"]]}
              onChange={(value) => setPreference("detailedReview", value === "detailed")} />
          </div>
          <h2 id="review-explanation-title">{explanation?.title ?? `${label} was a ${classificationLabel(current.cls).toLowerCase()}`}</h2>
          {explanation && <>
            <p><strong>What happened.</strong> {explanation.what}</p>
            <p><strong>Why it matters.</strong> {explanation.why}</p>
          </>}
          {current.best_move && <p><strong>Better:</strong> <span className="chip chip--best">{moveLabel(current.ply, current.best_move)}</span> {explanation?.better}</p>}
          <div className="review-explanation-actions">
            {current.best_move_uci && <button type="button" className="lime-button" onClick={() => navigate(`/history/${gameId}/review/try?ply=${ply}`)}>Try it yourself</button>}
            {better && <button type="button" className="outline-button" aria-pressed={showBetter} onClick={() => setShowBetter((value) => !value)}>{showBetter ? "Show move played" : "Show better move"}</button>}
            <button type="button" className="outline-button" disabled={nextMistake == null || nextMistake === ply} onClick={() => goTo(nextMistake)}>Next mistake ›</button>
          </div>
          {detailedReview && current.best_line && <p className="review-engine-line">Engine line (Detailed): {current.best_line}</p>}
        </section> : currentTip ? <ReviewTipDetail tip={currentTip} label={label} nextTipPly={nextTip?.ply ?? null} onNextTip={() => goTo(nextTip.ply)}>
          {nextMistake != null && <button type="button" className="outline-button" onClick={() => goTo(nextMistake)}>Next mistake ›</button>}
        </ReviewTipDetail> : <section className="panel review-neutral" aria-live="polite">
          <p>{current ? `${label}: ${current.cls === "best" ? "the best move in this position." : "a solid move. Nothing to fix here."}` : "Step through the game with the arrows or the move list. Flagged moves come with an explanation, and moves marked with a dot carry a beginner tip."}</p>
          <div className="review-explanation-actions">
            {nextTip && <button type="button" className="outline-button" onClick={() => goTo(nextTip.ply)}>{ply === 0 || ply === total ? "See the tips" : "Next tip"} ›</button>}
            {nextMistake != null && <button type="button" className="outline-button" onClick={() => goTo(nextMistake)}>Next mistake ›</button>}
          </div>
        </section>}
      </div>
    </div>
  </section>;
}

function ReviewHeading({ gameId }) {
  return <header className="game-room-heading review-heading">
    <nav className="study-navigation" aria-label="Page navigation">
      <Link className="study-back" to="/history"><UiIcon name="back" /> Game history</Link>
      <Link className="study-back" to={`/games/${gameId}`}>Open game</Link>
    </nav>
    <span>History / Game #{gameId}</span>
    <h1>Review</h1>
  </header>;
}
