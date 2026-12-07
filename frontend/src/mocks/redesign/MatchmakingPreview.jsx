import { useState } from "react";
import DecorativeChessboard from "../../components/DecorativeChessboard.jsx";

// MOCK(redesign:match-found): local-only states; replace when the real flow is specified.
export default function MatchmakingPreview() {
  const [state, setState] = useState("waiting");
  return <section className="match-preview">
    <h1>Find a game</h1>
    <p role="status">Preview — not implemented. This screen uses a sample opponent and does not join a queue.</p>
    <div className="match-preview-card">
      <div className="match-preview-copy"><span>Matchmaking preview</span>
      {state === "waiting" ? <><h2>Finding an opponent…</h2><p>Waiting for another player to join.</p>
        <button type="button" onClick={() => setState("cancelled")}>Cancel search</button>{" "}
        <button type="button" onClick={() => setState("found")}>Simulate opponent found</button></> :
        state === "found" ? <><h2>Opponent found</h2><p>Sample opponent · You play White.</p>
          <button type="button" disabled>Open game — not implemented</button>{" "}
          <button type="button" onClick={() => setState("waiting")}>Restart preview</button></> :
          <><h2>Search cancelled</h2><button type="button" onClick={() => setState("waiting")}>Restart preview</button></>}
      </div>
      <DecorativeChessboard />
    </div>
  </section>;
}
