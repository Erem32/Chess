// First-run card for the Play overview. Steps are links, never locks.
export default function StartGuide({ guide, onStep, onHide, busyStep, error, status }) {
  return <section className="panel dashboard-card start-guide guide-surface" aria-labelledby="start-guide-title">
    <div className="start-guide-top">
      <h2 id="start-guide-title" className="mono-label">Start here</h2>
      <span className="mono-label" aria-live="polite">{guide.doneCount} of {guide.steps.length} done</span>
    </div>
    <div className="start-guide-progress" role="progressbar" aria-label="Start guide progress" aria-valuemin={0} aria-valuemax={guide.steps.length} aria-valuenow={guide.doneCount}>
      <span style={{ width: `${(guide.doneCount / guide.steps.length) * 100}%` }} />
    </div>
    <ol className="start-guide-steps">
      {guide.steps.map((step) => <li key={step.id} data-tour={step.id === "game" ? "find-game" : undefined} className={`start-guide-step${step.current ? " is-current" : ""}${step.done ? " is-done" : ""}`}>
        <span className="start-guide-number" aria-hidden="true">{step.done ? "✓" : step.number}</span>
        <div className="start-guide-copy">
          <h3>{step.title}{step.done && <span className="visually-hidden"> (done)</span>}</h3>
          <p>{step.detail}</p>
        </div>
        <button type="button" className={step.current ? "start-guide-primary" : "start-guide-outline"} onClick={() => onStep(step.id)} disabled={busyStep === step.id}>
          {busyStep === step.id ? "Joining..." : step.action}
        </button>
      </li>)}
    </ol>
    <div className="start-guide-feedback" role="status">{status && <p>{status}</p>}</div>
    {error && <p className="start-guide-error" role="alert">{error}</p>}
    <p className="start-guide-hide">Already play chess? <button type="button" className="link-button" onClick={onHide}>Hide this guide</button> and see the standard overview.</p>
  </section>;
}
