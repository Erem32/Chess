const rows = ["♜♞♝♛♚♝♞♜", "♟♟♟♟♟♟♟♟", "♙♙♙♙♙♙♙♙", "♖♘♗♕♔♗♘♖"];

export default function AuthArtwork() {
  return <aside className="auth-artwork" aria-hidden="true">
    <span>szachy2.pl</span>
    <div className="auth-artwork-board">{rows.flatMap((row, rowIndex) => Array.from(row, (piece, column) =>
      <span key={`${rowIndex}-${column}`} style={{ gridRow: rowIndex < 2 ? rowIndex + 1 : rowIndex + 5, gridColumn: column + 1 }}>{piece}</span>))}</div>
  </aside>;
}
