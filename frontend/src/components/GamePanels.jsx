export function PlayerSummaryPanel({ playerSummary }) {
  return (
    <section className="panel player-summary-panel">
      <h2>Players</h2>
      {playerSummary.length === 0 ? (
        <p className="muted">Player names unavailable.</p>
      ) : (
        <div className="player-summary-list">
          {playerSummary.map((player) => (
            <p key={player.user_id} className="player-summary-row">
              <span className="player-summary-name">{player.name}{player.isCurrentUser ? " (you)" : ""}{player.color ? ` · ${player.color}` : ""}</span>
            </p>
          ))}
        </div>
      )}
    </section>
  );
}

export function GameActionPanel({
  isGameOver,
  onBack,
  onHistory,
  onReview,
  onFindGame,
  canResign,
  canClaimDraw,
  claimBusy,
  onCheckClaim,
  canOfferDraw,
  canRespondToDraw,
  drawOfferMessage,
  onAcceptDraw,
  onDeclineDraw,
  onOfferDraw,
  onResign
}) {
  const visible = isGameOver || canResign || canClaimDraw || canOfferDraw || canRespondToDraw;
  return (
    <section className={`panel button-panel${isGameOver ? " is-complete" : ""}`} aria-label="Game actions" data-coach="actions" style={{ visibility: visible ? "visible" : "hidden" }}>
      <h2>{isGameOver ? "Game complete" : "Game actions"}</h2>
      {isGameOver ? <div className={`game-action-grid game-result-actions${onReview || onFindGame ? " has-review" : ""}`}>
        {onReview && <button type="button" className="review-game-button" onClick={onReview}>Review game</button>}
        {onFindGame && <button type="button" className="secondary-button" onClick={onFindGame}>Find new game</button>}
        <button type="button" className={onReview || onFindGame ? "secondary-button" : undefined} onClick={onBack}>Back to dashboard</button>
        <button type="button" className="secondary-button" onClick={onHistory}>Game history</button>
      </div> : <div className="game-action-grid">
        <div className="game-action-slot">
          {canOfferDraw && <button type="button" className="secondary-button" onClick={onOfferDraw}>Offer draw</button>}
          {canRespondToDraw && <><button type="button" className="secondary-button" onClick={onAcceptDraw}>Accept draw</button>
            <button type="button" className="danger-button" onClick={onDeclineDraw}>Decline</button></>}
        </div>
        <div className="game-action-slot">
          {(canResign || canClaimDraw) && <button type="button" className="secondary-button" onClick={onCheckClaim} disabled={!canClaimDraw || claimBusy} title={!canClaimDraw ? "Draw claims are available on your turn" : undefined}>{claimBusy ? "Checking..." : "Check draw claim"}</button>}
        </div>
        <div className="game-action-slot">
          {canResign && <button type="button" className="danger-button" onClick={onResign}>Resign</button>}
        </div>
      </div>}
      {!isGameOver && <p className="game-actions-note" role="status">{drawOfferMessage || "A draw offer requires your opponent’s acceptance."}</p>}
    </section>
  );
}

export function DrawClaimPanel({ options, selectedMove, onSelect, onClaim, onCancel, busy }) {
  const hasCurrentClaim = options.current_reasons.length > 0;
  const hasClaim = hasCurrentClaim || options.moves.length > 0;
  const reasons = (values) => values.map((value) => value === "threefold" ? "threefold repetition" : "50-move rule").join(" and ");
  return (
    <section className="panel draw-claim-panel" aria-label="Draw claim">
      <h2>Claim a draw</h2>
      {hasClaim ? (
        <>
          <p>Choose the current position or a legal move you intend to play. A declared move is not played if the claim succeeds.</p>
          <label>
            Claim based on
            <select value={selectedMove} onChange={(event) => onSelect(event.target.value)} disabled={busy}>
              {hasCurrentClaim && <option value="">Current position: {reasons(options.current_reasons)}</option>}
              {options.moves.map((move) => <option key={move.uci} value={move.uci}>{move.san}: {reasons(move.reasons)}</option>)}
            </select>
          </label>
          <div className="actions"><button type="button" onClick={onClaim} disabled={busy}>{busy ? "Claiming..." : "Claim draw"}</button></div>
        </>
      ) : <p>No draw claim is currently available.</p>}
      <button type="button" className="secondary-button" onClick={onCancel} disabled={busy}>Close</button>
    </section>
  );
}

export function DrawOfferPanel({ drawOfferByUserId, hasPendingDrawOffer, isOwnDrawOffer, playerNamesById }) {
  return (
    <div className="draw-offer-slot">{hasPendingDrawOffer && <section className="panel draw-offer-panel">
      <p className="muted draw-offer-copy">
        {isOwnDrawOffer
          ? "½ Draw offered. Waiting for opponent response."
          : `½ ${playerNamesById[drawOfferByUserId] ?? "Opponent"} offered a draw.`}
      </p>
    </section>}</div>
  );
}
