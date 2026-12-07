import { useEffect, useLayoutEffect, useRef, useState } from "react";

export const TOUR_STEPS = [
  { anchor: "study", title: "Study room", text: "Lessons, puzzles, openings and examples. New to chess? Start with Lessons." },
  { anchor: "find-game", title: "Find a game", text: "Play another person online. White moves first, and you can offer a draw or resign at any time." },
  { anchor: "history", title: "History", text: "Every finished game is kept here, with a review that explains the key moments." },
  { anchor: "settings", title: "Settings", text: "Turn learning aids on or off and change the text size. The tour and the glossary are in the account menu." }
];

export function WelcomeModal({ onStart, onSkip }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);
  return <dialog ref={dialogRef} className="welcome-modal guide-surface" aria-labelledby="welcome-title" aria-describedby="welcome-text"
    onCancel={(event) => { event.preventDefault(); onSkip(); }}>
    <h2 id="welcome-title">Welcome to szachy2.pl</h2>
    <p id="welcome-text">Take a 60-second tour, or jump straight in.</p>
    <button type="button" className="welcome-start" onClick={onStart} autoFocus>Show me around</button>
    <button type="button" className="link-button" onClick={onSkip}>I know chess, skip</button>
  </dialog>;
}

function visibleAnchor(id) {
  return [...document.querySelectorAll(`[data-tour="${id}"]`)].find((element) => element.getClientRects().length > 0) ?? null;
}

// Four highlighted places; Esc or Close ends the tour.
export function GuidedTour({ step, onStep, onClose }) {
  const current = TOUR_STEPS[step];
  const popoverRef = useRef(null);
  const headingRef = useRef(null);
  const [layout, setLayout] = useState(null);

  useLayoutEffect(() => {
    function update() {
      const anchor = visibleAnchor(current.anchor);
      const popover = popoverRef.current;
      if (!popover) return;
      if (!anchor) { setLayout({ ring: null, left: Math.max(8, (window.innerWidth - popover.offsetWidth) / 2), top: 96 }); return; }
      const rect = anchor.getBoundingClientRect();
      const width = popover.offsetWidth;
      const left = Math.min(Math.max(8, rect.left + rect.width / 2 - width / 2), window.innerWidth - width - 8);
      const below = rect.bottom + 14;
      const top = below + popover.offsetHeight <= window.innerHeight - 8 ? below : Math.max(8, rect.top - popover.offsetHeight - 14);
      setLayout({ ring: { left: rect.left - 6, top: rect.top - 6, width: rect.width + 12, height: rect.height + 12 }, left, top });
    }
    update();
    const timer = window.setTimeout(update, 250);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => { window.clearTimeout(timer); window.removeEventListener("resize", update); window.removeEventListener("scroll", update, true); };
  }, [current.anchor]);

  useEffect(() => { headingRef.current?.focus(); }, [step]);
  useEffect(() => {
    function onKey(event) { if (event.key === "Escape") onClose(); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const last = step === TOUR_STEPS.length - 1;
  return <>
    {layout?.ring && <div className="tour-ring" aria-hidden="true" style={layout.ring} />}
    <aside ref={popoverRef} className="tour-popover guide-surface" role="dialog" aria-modal="false" aria-labelledby="tour-title"
      style={layout ? { left: layout.left, top: layout.top } : { visibility: "hidden" }}>
      <span className="mono-label">Step {step + 1} of {TOUR_STEPS.length}</span>
      <h2 id="tour-title" ref={headingRef} tabIndex={-1}>{current.title}</h2>
      <p>{current.text}</p>
      <div className="tour-actions">
        {step > 0 && <button type="button" className="tour-secondary" onClick={() => onStep(step - 1)}>Back</button>}
        <button type="button" className="tour-primary" onClick={() => (last ? onClose() : onStep(step + 1))}>{last ? "Done" : "Next"}</button>
        <button type="button" className="link-button" onClick={onClose}>Close tour</button>
      </div>
    </aside>
  </>;
}
