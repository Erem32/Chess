import { Link } from "react-router-dom";

import GlossaryText from "./GlossaryText.jsx";
import { moveLabel } from "../features/review/review.js";

const KIND_LABEL = { good: "Good habit", watch: "Watch out" };

// The tips card sits at the top of the review so it is the first thing a player sees.
export function ReviewTipsCard({ tips, sans, currentPly, onSelect }) {
  if (tips.length === 0) return null;
  return <section className="panel review-tips" aria-labelledby="review-tips-title">
    <div className="review-tips-heading">
      <h2 id="review-tips-title" className="mono-label">Beginner tips</h2>
      <span className="muted">{tips.length} from this game</span>
    </div>
    <ol className="review-tips-list">
      {tips.map((tip) => <li key={tip.id}>
        <button type="button" className={`review-tip-link${tip.ply === currentPly ? " is-current" : ""}`} aria-current={tip.ply === currentPly ? "step" : undefined}
          onClick={() => onSelect(tip.ply)}>
          <span className="review-tip-move">{moveLabel(tip.ply, sans[tip.ply - 1] ?? "")}</span>
          <span className="review-tip-title">{tip.title}</span>
          <span className={`chip chip--${tip.kind === "good" ? "good" : "slip"}`}>{KIND_LABEL[tip.kind]}</span>
        </button>
      </li>)}
    </ol>
  </section>;
}

// Shown in place of the neutral note when the current move carries a tip.
export function ReviewTipDetail({ tip, label, nextTipPly, onNextTip, children }) {
  return <section className="panel review-neutral review-tip-detail" aria-live="polite" aria-labelledby="review-tip-detail-title">
    <span className={`chip chip--${tip.kind === "good" ? "good" : "slip"}`}>Beginner tip · {KIND_LABEL[tip.kind]}</span>
    <h2 id="review-tip-detail-title">{tip.title}</h2>
    <p className="muted">After {label}</p>
    <p><GlossaryText text={tip.text} /></p>
    <div className="review-explanation-actions">
      {nextTipPly != null && <button type="button" className="outline-button" onClick={onNextTip}>Next tip ›</button>}
      {children}
      {tip.link && <Link className="review-tip-glossary" to={tip.link.to}>{tip.link.label}</Link>}
    </div>
  </section>;
}
