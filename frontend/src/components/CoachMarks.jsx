import { useEffect, useLayoutEffect, useRef, useState } from "react";

// First-game coach marks. Each points at an element marked data-coach="<id>".
// The popover is not modal and never covers the board, so play continues.
export const COACH_MARK_COPY = {
  board: <><strong>Your move.</strong> Tap a piece, then tap a square, or drag it. Dots show where the selected piece can go.</>,
  actions: <><strong>Offer draw</strong> asks your opponent for a tie. <strong>Resign</strong> ends the game and opens the review. You can always do both from here.</>,
  tips: <><strong>Tips</strong> has short advice for your next move. Turn tips off at any time in Settings.</>
};

const GAP = 14;

function visibleAnchor(id) {
  return [...document.querySelectorAll(`[data-coach="${id}"]`)].find((element) => element.getClientRects().length > 0) ?? null;
}

function placement(anchor, popover) {
  const rect = anchor.getBoundingClientRect();
  const width = popover.offsetWidth;
  const height = popover.offsetHeight;
  const maxLeft = window.innerWidth - width - 8;
  const fits = (top) => top >= 8 && top + height <= window.innerHeight - 8;
  if (rect.right + GAP + width <= window.innerWidth - 8) {
    return { left: rect.right + GAP, top: Math.min(Math.max(8, rect.top), window.innerHeight - height - 8) };
  }
  // Otherwise sit above (or below) the control, aligned with its right edge.
  const left = Math.min(Math.max(8, rect.right - width), maxLeft);
  const above = rect.top - GAP - height;
  if (fits(above)) return { left, top: above };
  const below = rect.bottom + GAP;
  if (fits(below)) return { left, top: below };
  return { left, top: Math.max(8, window.innerHeight - height - 8) };
}

export default function CoachMarks({ pending, total = 3, onGotIt, onSkip }) {
  const current = pending[0];
  const popoverRef = useRef(null);
  const [position, setPosition] = useState(null);
  const step = total - pending.length + 1;

  useLayoutEffect(() => {
    if (!current) return undefined;
    function update() {
      const anchor = visibleAnchor(current);
      if (!anchor || !popoverRef.current) { setPosition(null); return; }
      setPosition(placement(anchor, popoverRef.current));
    }
    update();
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => { observer.disconnect(); window.removeEventListener("resize", update); window.removeEventListener("scroll", update, true); };
  }, [current]);

  useEffect(() => {
    if (!current) return undefined;
    function onKey(event) { if (event.key === "Escape") onGotIt(current); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, onGotIt]);

  if (!current) return null;
  return <aside ref={popoverRef} className="coach-mark guide-surface" role="dialog" aria-modal="false" aria-labelledby="coach-mark-step"
    style={position ? { left: position.left, top: position.top } : { visibility: "hidden" }}>
    <span id="coach-mark-step" className="mono-label">Tip {step} of {total}</span>
    <p>{COACH_MARK_COPY[current]}</p>
    <div className="coach-mark-actions">
      <button type="button" className="coach-mark-primary" onClick={() => onGotIt(current)}>Got it</button>
      <button type="button" className="link-button" onClick={onSkip}>Skip tips</button>
    </div>
  </aside>;
}
