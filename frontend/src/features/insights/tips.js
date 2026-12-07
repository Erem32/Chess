import { Chess } from "chess.js";

// MOCK(guided:tips): static coaching tips keyed by move range. This is the
// stub tips provider; a real provider can replace `getTip` with the same shape:
//   getTip(position, moveNumber) -> { title, text, why, phase, piece? }
// Tips are general advice, not an evaluation of the current position.
export const TIPS = [
  {
    from: 1, to: 2, phase: "Opening", piece: "p", title: "Take the centre",
    text: "Pawns on e4 and d4 claim the middle of the board and open lines for your pieces.",
    textBlack: "Pawns on e5 and d5 claim the middle of the board and open lines for your pieces.",
    why: "Pieces near the centre reach more squares, and central pawns keep your opponent's pieces from settling there."
  },
  {
    from: 2, to: 2, phase: "Opening", piece: "n", title: "Develop a knight",
    text: "Knights belong on f3 and c3 early on, where they watch the centre.",
    textBlack: "Knights belong on f6 and c6 early on, where they watch the centre.",
    why: "A knight on the edge reaches only a few squares; from the third rank it controls the centre and helps you castle."
  },
  {
    from: 3, to: 3, phase: "Opening", piece: "b", title: "Develop a bishop",
    text: "Bring your pieces into the game early. A bishop on c4 or b5 watches the centre and gets you ready to castle.",
    textBlack: "Bring your pieces into the game early. A bishop on c5 or b4 watches the centre and gets you ready to castle.",
    why: "Once the bishop leaves, only the knight stands between your king and its castling square, and the bishop already presses on the centre."
  },
  {
    from: 4, to: 6, phase: "Opening", piece: "k", title: "Castle early",
    text: "Castling tucks your king behind pawns and brings a rook towards the middle.",
    why: "A king left in the centre is easy to attack once files open; castling solves king safety and rook activity in one move."
  },
  {
    from: 7, to: 9, phase: "Opening", piece: "q", title: "Connect your rooks",
    text: "Clear the back rank so your rooks can see each other and move to open files.",
    why: "Rooks are strongest on open files. Moving the queen and minor pieces off the back rank lets both rooks join the game."
  },
  {
    from: 10, to: 15, phase: "Middlegame", piece: null, title: "Look for loose pieces",
    text: "Before each move, check which pieces are unprotected, yours and your opponent's.",
    why: "Undefended pieces are the easiest targets for forks and double attacks, so protecting your own and spotting theirs wins material."
  },
  {
    from: 16, to: 25, phase: "Middlegame", piece: null, title: "Checks, captures, threats",
    text: "Scan forcing moves first: every check, every capture, then every threat.",
    why: "Forcing moves limit your opponent's replies, so they are where combinations hide, for both sides."
  },
  {
    from: 26, to: Number.POSITIVE_INFINITY, phase: "Endgame", piece: "k", title: "Bring your king forward",
    text: "With fewer pieces left, the king becomes a fighting piece. Walk it towards the centre.",
    why: "In the endgame there is little danger of mate, and an active king supports passed pawns and attacks weak ones."
  }
];

export function moveNumberFromFen(fen) {
  const value = Number(String(fen ?? "").split(" ")[5]);
  return Number.isInteger(value) && value > 0 ? value : 1;
}

export function getTip(position, moveNumber = moveNumberFromFen(position)) {
  const tip = TIPS.find((item) => moveNumber >= item.from && moveNumber <= item.to) ?? TIPS[TIPS.length - 1];
  const black = String(position ?? "").split(" ")[1] === "b";
  return { title: tip.title, text: black && tip.textBlack ? tip.textBlack : tip.text, why: tip.why, phase: tip.phase, piece: tip.piece };
}

// "Show a hint" highlights a piece of the tip's type that can move, preferring
// one still on its starting rank; without a piece type it points at any
// piece that can capture something.
export function hintSquare(fen, piece) {
  let board;
  try { board = new Chess(fen); } catch { return null; }
  const moves = board.moves({ verbose: true });
  if (moves.length === 0) return null;
  const color = board.turn();
  const homeRank = color === "w" ? ["1", "2"] : ["8", "7"];
  const candidates = piece ? moves.filter((move) => move.piece === piece) : moves.filter((move) => move.captured);
  const preferred = candidates.find((move) => homeRank.includes(move.from[1])) ?? candidates[0];
  return preferred?.from ?? null;
}
