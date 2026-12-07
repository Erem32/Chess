import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { useSettings } from "../context/SettingsContext.jsx";
import { NOTATION_TIP, splitNotation } from "../features/glossary/notation.js";

// A dotted-underline term; hover, focus or tap shows a short explanation.
export function GlossaryTerm({ children }) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const id = useId();
  const wrapRef = useRef(null);
  const tipRef = useRef(null);
  const [position, setPosition] = useState(null);
  // Fixed positioning keeps the tip visible inside scrolling text boxes.
  useLayoutEffect(() => {
    if (!open) return undefined;
    function place() {
      const term = wrapRef.current?.querySelector(".glossary-term")?.getBoundingClientRect();
      const tip = tipRef.current;
      if (!term || !tip) return;
      const left = Math.min(Math.max(8, term.left + term.width / 2 - tip.offsetWidth / 2), window.innerWidth - tip.offsetWidth - 8);
      const above = term.top - tip.offsetHeight - 8;
      setPosition({ left, top: above >= 8 ? above : term.bottom + 8 });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => { window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
  }, [open]);
  useEffect(() => {
    if (!open) return undefined;
    function onKey(event) { if (event.key === "Escape") { setOpen(false); setPinned(false); } }
    function onPointer(event) { if (!wrapRef.current?.contains(event.target)) { setOpen(false); setPinned(false); } }
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("pointerdown", onPointer); };
  }, [open]);
  return <span className="glossary-wrap" ref={wrapRef}
    onMouseEnter={() => setOpen(true)} onMouseLeave={() => { if (!pinned) setOpen(false); }}
    onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setPinned(false); } }}>
    <button type="button" className="glossary-term" aria-expanded={open} aria-controls={id}
      onFocus={() => setOpen(true)} onClick={() => { setPinned((value) => !value || !open); setOpen(true); }}>{children}</button>
    <span id={id} ref={tipRef} className="glossary-tip" role="status" hidden={!open} style={position ? { left: position.left, top: position.top } : { visibility: "hidden" }}>
      <strong>{NOTATION_TIP.term}</strong> {NOTATION_TIP.text} <Link to={`/glossary#${NOTATION_TIP.anchor}`}>Open glossary</Link>
    </span>
  </span>;
}

// A move heading such as "1. e4": the move itself is a glossary term.
export function GlossaryMove({ label }) {
  const { coachTips } = useSettings();
  const match = /^(\d+\.(?:\.\.|…)?\s*)?(\S+)$/.exec(label ?? "");
  if (!coachTips || !match) return label ?? null;
  return <>{match[1] ?? ""}<GlossaryTerm>{match[2]}</GlossaryTerm></>;
}

// Explanatory text with move notation wrapped in glossary terms (a coach aid).
export default function GlossaryText({ text }) {
  const { coachTips } = useSettings();
  if (!coachTips) return text ?? null;
  // Parts of one fixed string; their positions are stable keys.
  return splitNotation(text).map((part, index) => typeof part === "string" ? part
    : <GlossaryTerm key={`${index}-${part.notation}`}>{part.notation}</GlossaryTerm>);
}
