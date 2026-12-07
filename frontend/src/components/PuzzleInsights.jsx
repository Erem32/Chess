import UiIcon from "./UiIcon.jsx";
import { hintsUsedLabel } from "../features/puzzles/keepGoing.js";

// "Why it works": one sentence naming the idea and a question to reuse.
export function WhyItWorks({ text, pattern, hintsUsed }) {
  if (!text) return null;
  const split = text.indexOf("ask: ");
  const body = split >= 0 ? <>{text.slice(0, split + 5)}<em>{text.slice(split + 5)}</em></> : text;
  return <section className="why-it-works guide-surface" aria-labelledby="why-it-works-title">
    <h3 id="why-it-works-title">Why it works</h3>
    <p>{body}</p>
    <div className="why-it-works-chips">
      {pattern && <span className="chip chip--plain">Pattern: {pattern}</span>}
      <span className="chip chip--plain">{hintsUsedLabel(hintsUsed)}</span>
    </div>
  </section>;
}

export function KeepGoing({ puzzles, titleFor, onSelect }) {
  if (puzzles.length === 0) return null;
  return <section className="keep-going guide-surface" aria-labelledby="keep-going-title">
    <h3 id="keep-going-title" className="mono-label">Keep going</h3>
    <ul>{puzzles.map((puzzle) => <li key={puzzle.id}>
      <button type="button" onClick={() => onSelect(puzzle)}>
        <span><strong>{titleFor(puzzle)}</strong><small>{[puzzle.level ?? "Beginner", puzzle.teaser ?? (puzzle.rating != null ? `Lichess ${puzzle.rating}` : null)].filter(Boolean).join(" · ")}</small></span>
        <UiIcon name="arrow" />
      </button>
    </li>)}</ul>
  </section>;
}
