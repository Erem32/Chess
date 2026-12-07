import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

import { getBetterMoveHint, getBetterMoveSolution, getGameAnalysis, submitBetterMove } from "../api/analysis.js";
import { getGameMoves } from "../api/games.js";
import LoadingPlaceholder from "../components/LoadingPlaceholder.jsx";
import PuzzleExercise from "../components/PuzzleExercise.jsx";
import UiIcon from "../components/UiIcon.jsx";
import { fenAfterUci, moveLabel, positionsFromMoves } from "../features/review/review.js";
import "./LessonsPage.css";

// "Try it yourself": the position before a flagged move, solved with the
// better move in the shared puzzle activity. The server checks each attempt.
export default function ReviewPracticePage() {
  const { gameId } = useParams();
  const [searchParams] = useSearchParams();
  const ply = Number.parseInt(searchParams.get("ply"), 10);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [attemptKey, setAttemptKey] = useState(0);
  const reviewLink = `/history/${gameId}/review?ply=${Number.isInteger(ply) ? ply : ""}`;

  useEffect(() => {
    let active = true;
    Promise.all([getGameMoves(gameId), getGameAnalysis(gameId)]).then(([movesData, analysis]) => {
      if (!active) return;
      const target = analysis.moves.find((move) => move.ply === ply);
      if (!target?.best_move_uci) { setError("There is no better move to practise for this move."); return; }
      setData({ startFen: positionsFromMoves(movesData?.moves ?? [])[ply - 1], target });
    }).catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [gameId, ply]);

  const adapter = data && {
    async attempt(_moves, move) {
      const result = await submitBetterMove(gameId, ply, move);
      return result.result === "correct" ? { ...result, complete: true, player_fen: result.fen } : result;
    },
    hint: () => getBetterMoveHint(gameId, ply),
    async solution() {
      const result = await getBetterMoveSolution(gameId, ply);
      const after = fenAfterUci(data.startFen, result.move_uci);
      return { steps: [{ fen: data.startFen }, { fen: result.fen, move: after?.san ?? result.move_uci }], explanation: result.explanation };
    }
  };
  const color = data?.startFen.split(" ")[1] === "b" ? "black" : "white";

  return <section className="study-page study-page--detail review-practice-page">
    <header className="study-header">
      <nav className="study-navigation" aria-label="Page navigation">
        <Link className="study-back" to={reviewLink}><UiIcon name="back" /> Back to review</Link>
      </nav>
      <h1>Try it yourself</h1>
    </header>
    {error && <p className="error" role="alert">{error}</p>}
    {!data && !error && <LoadingPlaceholder variant="board" label="Loading position" />}
    {data && <PuzzleExercise key={attemptKey} startFen={data.startFen} playerColor={color}
      meta={`Game #${gameId} · Before move ${Math.ceil(ply / 2)}${ply % 2 === 0 ? "…" : "."}`}
      title={`Find a better move than ${moveLabel(ply, data.target.san)}`}
      instruction={`${color === "black" ? "Black" : "White"} to move. One move solves it.`}
      adapter={adapter} onError={setError}
      renderActions={({ status }) => <>
        {status !== "playing" && <Link className="button-link" to={reviewLink}>Back to review</Link>}
        <button type="button" className="secondary-button" onClick={() => setAttemptKey((key) => key + 1)}><UiIcon name="refresh" /> Retry</button>
      </>} />}
  </section>;
}
