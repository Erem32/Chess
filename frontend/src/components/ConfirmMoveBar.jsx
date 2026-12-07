// Second step of "Confirm move": the move is sent only after confirmation.
export default function ConfirmMoveBar({ pending, onConfirm, onCancel }) {
  return <section className="confirm-move-bar guide-surface" role="group" aria-labelledby="confirm-move-question">
    <span className="mono-label">{pending.label}</span>
    <p id="confirm-move-question" aria-live="polite">{pending.question}</p>
    <div className="confirm-move-actions">
      <button type="button" className="confirm-move-cancel" onClick={onCancel}>Cancel</button>
      <button type="button" className="confirm-move-confirm" onClick={onConfirm}>{pending.confirmLabel}</button>
    </div>
  </section>;
}
