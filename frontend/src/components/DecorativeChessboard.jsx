const rows = ["♜♞♝♛♚♝♞♜", "♟♟♟♟♟♟♟♟", "♙♙♙♙♙♙♙♙", "♖♘♗♕♔♗♘♖"];

export default function DecorativeChessboard() {
  return <div className="decorative-chessboard" aria-hidden="true">{rows.flatMap((row, rowIndex) => Array.from(row, (piece, column) =>
    <span key={`${rowIndex}-${column}`} style={{ gridRow: rowIndex < 2 ? rowIndex + 1 : rowIndex + 5, gridColumn: column + 1 }}>{piece}</span>))}</div>;
}
