import { whiteShare } from "../features/review/review.js";

// A thin visual aid showing White's share; not a score to chase.
export default function EvalBar({ evaluation }) {
  const share = whiteShare(evaluation);
  return <div className="eval-bar" role="img" aria-label={`Evaluation bar: ${share >= 55 ? "White is better" : share <= 45 ? "Black is better" : "about equal"}`}>
    <span className="eval-bar-white" style={{ height: `${share}%` }} />
  </div>;
}
