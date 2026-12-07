import { Chess } from "chess.js";

export const STARTING_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

const CLASSIFICATIONS = {
  best: { mark: "!", label: "Best" },
  good: { mark: "", label: "Good" },
  slip: { mark: "?!", label: "Slip" },
  mistake: { mark: "?", label: "Mistake" },
  blunder: { mark: "??", label: "Blunder" }
};
export const FLAGGED = new Set(["slip", "mistake", "blunder"]);

export function classificationMark(cls) {
  return CLASSIFICATIONS[cls]?.mark ?? "";
}

export function classificationLabel(cls) {
  return CLASSIFICATIONS[cls]?.label ?? "";
}

export function isFlagged(move) {
  return FLAGGED.has(move?.cls);
}

export function moveLabel(ply, san) {
  const number = Math.ceil(ply / 2);
  return ply % 2 === 1 ? `${number}. ${san}` : `${number}… ${san}`;
}

// Findings chips always pair colour with words.
export function findingChips(summary) {
  if (!summary) return [];
  const chips = [];
  if (summary.mistakes > 0) chips.push({ kind: "mistake", text: `${summary.mistakes} mistake${summary.mistakes === 1 ? "" : "s"}` });
  if (summary.slips > 0) chips.push({ kind: "slip", text: `${summary.slips} slip${summary.slips === 1 ? "" : "s"}` });
  return chips;
}

export function historySentence(summary) {
  if (!summary) return "";
  if (summary.key_moment) return `One key moment found: ${summary.key_moment.history_text}.`;
  return "No key mistakes found in this game.";
}

// Pairs moves into numbered rows: [{ number, white, black }].
export function moveRows(moves) {
  const rows = [];
  for (const move of moves) {
    const index = Math.ceil(move.ply / 2) - 1;
    rows[index] ??= { number: index + 1, white: null, black: null };
    rows[index][move.ply % 2 === 1 ? "white" : "black"] = move;
  }
  return rows;
}

// FEN before each ply: positions[0] is the start, positions[n] is after ply n.
export function positionsFromMoves(storedMoves) {
  return [STARTING_FEN, ...storedMoves.map((move) => move.fen_after_move)];
}

export function clampPly(ply, total) {
  const value = Number.parseInt(ply, 10);
  if (!Number.isInteger(value)) return total;
  return Math.max(0, Math.min(value, total));
}

export function nextFlaggedPly(moves, currentPly, playerColor) {
  const parity = playerColor === "black" ? 0 : 1;
  const flagged = moves.filter((move) => isFlagged(move) && (!playerColor || move.ply % 2 === parity));
  return (flagged.find((move) => move.ply > currentPly) ?? flagged[0])?.ply ?? null;
}

// The evaluation bar shows White's share of a 0–100 scale (never a score).
export function whiteShare(evaluation) {
  const value = Number(evaluation);
  if (!Number.isFinite(value)) return 50;
  return Math.round(100 / (1 + Math.exp(-value * 0.7)));
}

export function uciArrow(uci, color) {
  return /^[a-h][1-8][a-h][1-8]/.test(uci ?? "") ? { startSquare: uci.slice(0, 2), endSquare: uci.slice(2, 4), color } : null;
}

export function fenAfterUci(fen, uci) {
  try {
    const board = new Chess(fen);
    const move = board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return move ? { fen: board.fen(), san: move.san } : null;
  } catch {
    return null;
  }
}
