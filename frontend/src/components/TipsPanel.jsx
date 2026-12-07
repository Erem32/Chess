import { useEffect, useId, useState } from "react";

import { Switch } from "./Controls.jsx";
import { useSettings } from "../context/SettingsContext.jsx";
import { getTip, hintSquare, moveNumberFromFen } from "../features/insights/tips.js";

// Optional advice for the current move. Nothing here blocks play.
export default function TipsPanel({ fen, playerColor, isPlayerTurn, isGameOver, hintActive, onHint }) {
  const { showLegalMoves, setPreference } = useSettings();
  const [whyOpen, setWhyOpen] = useState(false);
  const whyId = useId();
  // The tip addresses the player's own next move, even while waiting.
  const playerFen = playerColor && fen ? fen.replace(/ [wb] /, ` ${playerColor === "black" ? "b" : "w"} `) : fen;
  const moveNumber = moveNumberFromFen(fen) + (playerColor === "white" && fen?.split(" ")[1] === "b" ? 1 : 0);
  const tip = getTip(playerFen, moveNumber);
  useEffect(() => { setWhyOpen(false); }, [tip.title]);
  const square = isPlayerTurn ? hintSquare(fen, tip.piece) : null;

  return <section className="panel tips-panel guide-surface" aria-labelledby="tips-title">
    {isGameOver ? <p className="muted">Tips appear while a game is in progress.</p> : <>
      <span className="mono-label tips-phase">{tip.phase} tip · Move {moveNumber}</span>
      <h2 id="tips-title">{tip.title}</h2>
      <p className="tips-text">{tip.text}</p>
      <div className="tips-actions">
        <button type="button" className="outline-button" aria-pressed={hintActive} disabled={!square}
          title={!square ? "Hints are available on your move" : undefined} onClick={() => onHint(hintActive ? null : square)}>
          {hintActive ? "Hide hint" : "Show a hint"}
        </button>
        <button type="button" className="outline-button" aria-expanded={whyOpen} aria-controls={whyId} onClick={() => setWhyOpen((open) => !open)}>Why?</button>
      </div>
      <p id={whyId} className="tips-why" hidden={!whyOpen}>{tip.why}</p>
    </>}
    <Switch className="tips-switch" label="Show legal moves" checked={showLegalMoves} onChange={(value) => setPreference("showLegalMoves", value)} />
  </section>;
}
