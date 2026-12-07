import { useEffect, useRef, useState } from "react";

import ChessBoard from "./ChessBoard.jsx";
import UiIcon from "./UiIcon.jsx";

const OPPONENT_REPLY_DELAY_MS = 850;

// One puzzle activity: board, feedback, hint, solution replay and actions.
// The adapter talks to the server, which validates every move:
//   attempt(moves, move) -> { result, fen, player_fen?, complete?, opponent_move?, feedback? }
//   hint(moves) -> { piece, square }
//   solution(moves) -> { steps: [{ fen, move? }], explanation? }
// Remount it (with a new key) to retry from the start.
export default function PuzzleExercise({ startFen, playerColor, meta, title, instruction, adapter, onSolved, onError, renderActions, renderInsight, renderNext, renderAfter, className = "" }) {
  const [fen, setFen] = useState(startFen);
  const [moves, setMoves] = useState([]);
  const [feedback, setFeedback] = useState("");
  const [hint, setHint] = useState("");
  const [hintsUsed, setHintsUsed] = useState(0);
  const [status, setStatus] = useState("playing");
  const [pending, setPending] = useState(false);
  const [review, setReview] = useState(null);
  const [reviewStep, setReviewStep] = useState(0);
  const [insight, setInsight] = useState(null);
  const active = useRef(true);

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  function reportError(message) {
    onError?.(message);
  }

  async function attempt(move) {
    if (pending || status !== "playing") return;
    setPending(true);
    reportError("");
    setFeedback("");
    try {
      const result = await adapter.attempt(moves, move);
      if (!active.current) return;
      if (result.result === "correct") {
        setFen(result.player_fen ?? result.fen);
        setHint("");
        if (result.complete) {
          setStatus("solved");
          setFeedback(result.feedback || "Puzzle solved!");
          setInsight({ whyItWorks: result.why_it_works ?? null, pattern: result.pattern ?? null });
          onSolved?.();
        } else {
          setFeedback("Correct! Waiting for the opponent's reply...");
          await new Promise((resolve) => window.setTimeout(resolve, OPPONENT_REPLY_DELAY_MS));
          if (!active.current) return;
          setFen(result.fen);
          setMoves((previous) => [...previous, move]);
          setFeedback(`Correct! Opponent played ${result.opponent_move}. Find the next move.`);
        }
      } else {
        setFen(result.fen);
        setFeedback(result.feedback || (result.result === "illegal" ? "That move is not legal." : "That move is not in this puzzle's solution. Try another move."));
      }
    } catch (err) {
      if (active.current) reportError(`Could not check your move: ${err.message}`);
    } finally {
      if (active.current) setPending(false);
    }
  }

  async function showHint() {
    if (pending || status !== "playing") return;
    setPending(true);
    reportError("");
    try {
      const result = await adapter.hint(moves);
      if (!active.current) return;
      setHint(`Hint: consider the ${result.piece} on ${result.square}.`);
      setHintsUsed((count) => count + 1);
    } catch (err) {
      if (active.current) reportError(`Could not load a hint: ${err.message}`);
    } finally {
      if (active.current) setPending(false);
    }
  }

  async function reveal() {
    if (pending || status !== "playing") return;
    setPending(true);
    reportError("");
    try {
      const result = await adapter.solution(moves);
      if (!active.current) return;
      if (!Array.isArray(result.steps) || result.steps.length < 2 || !result.steps.every((step) => typeof step.fen === "string")) {
        throw new Error("The solution could not be replayed.");
      }
      setReview({ steps: result.steps, explanation: result.explanation });
      setInsight({ whyItWorks: result.why_it_works ?? null, pattern: result.pattern ?? null });
      setReviewStep(0);
      setFen(result.steps[0].fen);
      setStatus("revealed");
      setHint("");
      setFeedback("");
    } catch (err) {
      if (active.current) reportError(`Could not reveal the solution: ${err.message}`);
    } finally {
      if (active.current) setPending(false);
    }
  }

  function changeReviewStep(nextStep) {
    if (!review) return;
    const index = Math.max(0, Math.min(nextStep, review.steps.length - 1));
    setReviewStep(index);
    setFen(review.steps[index].fen);
  }

  const previousReviewFen = reviewStep > 0 ? review?.steps[reviewStep - 1].fen : null;
  const reviewMove = reviewStep > 0 ? review?.steps[reviewStep].move : null;
  const reviewColor = previousReviewFen?.split(" ")[1] === "b" ? "Black" : "White";
  const state = { status, hintsUsed, insight };
  const next = status !== "playing" ? renderNext?.(state) : null;

  return <div className={`lesson-exercise ${className}`.trim()}>
    <div className="lesson-board"><ChessBoard palette="study" playPieces fen={fen} playerColor={playerColor}
      isInteractive={!pending && status === "playing"} onMove={attempt}
      onInvalidAttempt={({ sourceSquare, targetSquare }) => attempt(sourceSquare + targetSquare)} /></div>
    <div className="lesson-copy">
      <span className="study-card-index">{meta}</span>
      <h2>{title}</h2>
      <p className="study-instruction">{instruction}</p>
      <div className="study-feedback-slot" role="status">
        {pending && !feedback && <p className="study-feedback">Checking...</p>}
        {hint && <p className="study-feedback">{hint}</p>}
        {feedback && <p className={`study-feedback${status === "solved" ? " is-success" : ""}`}>{feedback}</p>}
        {status === "solved" && renderInsight?.(state)}
      </div>
      <div className="actions study-actions">
        {status === "playing" && <><button type="button" className="secondary-button" onClick={showHint} disabled={pending}>Hint</button>
          <button type="button" className="secondary-button" onClick={reveal} disabled={pending}>Reveal solution</button></>}
        {renderActions?.(state)}
      </div>
      <div className="puzzle-review-slot">{status === "revealed" && review && <section className="puzzle-review" aria-label="Solution replay">
        <span className="study-card-index">Solution · Step {reviewStep} / {review.steps.length - 1}</span>
        <p className="guide-move" aria-live="polite">{reviewMove ? `${reviewColor}: ${reviewMove}` : "Starting position"}</p>
        {reviewStep === review.steps.length - 1 && review.explanation && <p className="study-instruction">{review.explanation}</p>}
        <div className="actions study-actions">
          <button type="button" className="secondary-button" disabled={reviewStep === 0} onClick={() => changeReviewStep(reviewStep - 1)}><UiIcon name="back" /> Previous move</button>
          <button type="button" disabled={reviewStep === review.steps.length - 1} onClick={() => changeReviewStep(reviewStep + 1)}>Next move <UiIcon name="arrow" /></button>
        </div>
        {reviewStep === review.steps.length - 1 && renderInsight?.(state)}
      </section>}{next}</div>
      {renderAfter?.(state)}
    </div>
  </div>;
}
