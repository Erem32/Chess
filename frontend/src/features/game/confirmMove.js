import { Chess } from "chess.js";

const PIECE_NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };

// Describes a chosen move for the "Confirm move" bar. The server still
// validates the move when it is sent.
export function describeMove(fen, uci) {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci ?? "")) return null;
  try {
    const board = new Chess(fen);
    const move = board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    if (!move) return null;
    const piece = PIECE_NAMES[move.piece];
    return {
      uci,
      fen,
      from: move.from,
      to: move.to,
      san: move.san,
      piece,
      label: `${piece} selected`,
      question: `Move to ${move.to}?`,
      confirmLabel: `Confirm ${move.san}`
    };
  } catch {
    return null;
  }
}

// Confirmation intercepts a move only when enabled; otherwise moves are sent at once.
export function routeBoardMove({ confirm, fen, uci }) {
  if (!confirm) return { action: "send", uci };
  const pending = describeMove(fen, uci);
  return pending ? { action: "confirm", pending } : { action: "send", uci };
}
