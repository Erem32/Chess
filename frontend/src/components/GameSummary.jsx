export function SampleAnalysisNote({ mode }) {
  if (mode !== "mock") return null;
  return <p className="sample-analysis-note">Sample analysis · engine not connected</p>;
}

// After a game: one number, one mistake count and one key moment.
export default function GameSummary({ summary, onSeeWhatHappened, onTryBetterMove }) {
  if (!summary) return null;
  const key = summary.key_moment;
  return <>
    <section className="panel game-summary guide-surface" aria-labelledby="game-summary-title">
      <div className="game-summary-heading"><h2 id="game-summary-title">Game summary</h2><span className="muted">{summary.move_count} move{summary.move_count === 1 ? "" : "s"}</span></div>
      <div className="game-summary-tiles">
        <div className="summary-tile"><strong>{summary.accuracy}%</strong><span>Accuracy</span></div>
        <div className="summary-tile"><strong>{summary.mistakes}</strong><span>{summary.mistakes === 1 ? "Mistake" : "Mistakes"}</span></div>
        <div className="summary-tile"><strong>{summary.best_moves}</strong><span>Best move{summary.best_moves === 1 ? "" : "s"}</span></div>
      </div>
      <SampleAnalysisNote mode={summary.mode} />
    </section>
    {key && <section className="panel key-moment guide-surface" aria-labelledby="key-moment-title">
      <span className="mono-label key-moment-label">Key moment · Move {Math.ceil(key.ply / 2)}</span>
      <h2 id="key-moment-title">{key.title}</h2>
      <p>{key.text}</p>
      <div className="key-moment-actions">
        <button type="button" className="lime-button" onClick={onSeeWhatHappened}>See what happened</button>
        <button type="button" className="outline-button" onClick={onTryBetterMove}>Try a better move</button>
      </div>
    </section>}
  </>;
}
