import { useEffect, useRef } from "react";

// Phone game actions in a bottom sheet. Focus starts on the title, never on Resign.
export default function GameActionsSheet({ open, onClose, actions }) {
  const dialogRef = useRef(null);
  const titleRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      titleRef.current?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function run(action) {
    onClose();
    action.onSelect();
  }

  return <dialog ref={dialogRef} className="bottom-sheet guide-surface" aria-labelledby="game-actions-sheet-title"
    onCancel={(event) => { event.preventDefault(); onClose(); }}
    onClick={(event) => { if (event.target === dialogRef.current) onClose(); }}>
    <h2 id="game-actions-sheet-title" ref={titleRef} tabIndex={-1}>Game actions</h2>
    <ul className="bottom-sheet-list">
      {actions.map((action) => <li key={action.id}>
        <button type="button" className={`bottom-sheet-row${action.danger ? " is-danger" : ""}`} disabled={action.disabled} onClick={() => run(action)}
          aria-describedby={`sheet-${action.id}-description`}>
          <strong>{action.label}</strong>
          <span id={`sheet-${action.id}-description`}>{action.description}</span>
        </button>
      </li>)}
    </ul>
    <button type="button" className="outline-button bottom-sheet-close" onClick={onClose}>Close</button>
  </dialog>;
}
