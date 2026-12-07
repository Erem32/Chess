import { useEffect, useRef, useState } from "react";

export default function ConfirmationDialog({ title, description, confirmLabel, onConfirm, onDismiss }) {
  const dialogRef = useRef(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);

  async function confirm() {
    if (busy) return;
    setBusy(true);
    try { await onConfirm(); } finally { setBusy(false); onDismiss(); }
  }

  return <dialog ref={dialogRef} className="confirmation-dialog" aria-labelledby="confirmation-title" aria-describedby="confirmation-description"
    onCancel={(event) => { event.preventDefault(); if (!busy) onDismiss(); }}>
    <h2 id="confirmation-title">{title}</h2>
    <p id="confirmation-description">{description}</p>
    <div className="confirmation-actions">
      <button type="button" className="secondary-button" onClick={onDismiss} disabled={busy} autoFocus>Keep playing</button>
      <button type="button" className="danger-button" onClick={confirm} disabled={busy}>{busy ? "Please wait..." : confirmLabel}</button>
    </div>
  </dialog>;
}
