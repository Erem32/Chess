import { FLAGGED } from "./review.js";

// MOCK(guided:review-tips): rule-based beginner tips for a finished game. They
// read only the player's own moves (SAN and UCI) and give general advice; they
// are not an evaluation. A real provider can return the same shape:
//   { ply, kind: "good" | "watch", title, text, link? }
const GLOSSARY = {
  castling: { to: "/glossary#castling", label: "What is castling?" },
  check: { to: "/glossary#check", label: "Check and checkmate" },
  promotion: { to: "/glossary#promotion", label: "How promotion works" }
};

// Rules in priority order; each matches at most once per game.
const RULES = [
  {
    id: "castle",
    match: (move) => move.san.startsWith("O-O"),
    tip: () => ({ kind: "good", title: "Your king found safety", link: GLOSSARY.castling,
      text: "Castling tucked your king behind its pawns and brought a rook towards the centre. Aim to castle within your first ten moves." })
  },
  {
    id: "king-in-centre",
    match: (move, context) => context.ownIndex === 9 && !context.castledBefore && !move.san.startsWith("O-O"),
    tip: () => ({ kind: "watch", title: "King still in the centre", link: GLOSSARY.castling,
      text: "Ten moves in and your king had not castled yet. Once the centre opens, an uncastled king is the easiest target on the board." })
  },
  {
    id: "centre",
    match: (move, context) => context.ownIndex < 3 && /^[de][45]$/.test(move.san),
    tip: (move) => ({ kind: "good", title: "A pawn in the centre",
      text: `${move.san} claimed the middle of the board. Central pawns give your pieces room and keep your opponent's pieces out.` })
  },
  {
    id: "develop",
    match: (move, context) => context.ownIndex < 8 && /^[NB]/.test(move.san) && ["1", "8"].includes(move.uci?.[1]),
    tip: (move) => ({ kind: "good", title: `Your ${move.san[0] === "N" ? "knight" : "bishop"} joined the game`,
      text: "Knights and bishops do little on their starting squares. Bring each one out once before moving any piece twice." })
  },
  {
    id: "early-queen",
    match: (move, context) => context.ownIndex > 0 && context.ownIndex < 4 && move.san.startsWith("Q"),
    tip: () => ({ kind: "watch", title: "An early queen trip",
      text: "Smaller pieces can chase an early queen around and win time. Develop knights and bishops first, then bring the queen out." })
  },
  {
    id: "promotion",
    match: (move) => move.san.includes("="),
    tip: () => ({ kind: "good", title: "A pawn became a new piece", link: GLOSSARY.promotion,
      text: "A pawn that reaches the last rank is promoted, usually to a queen. Passed pawns are worth pushing in the endgame." })
  },
  {
    id: "check",
    match: (move) => /[+#]$/.test(move.san),
    tip: () => ({ kind: "good", title: "Checks come first", link: GLOSSARY.check,
      text: "A check forces a reply. Before each move, look at every check you have, then every capture, then every threat." })
  },
  {
    id: "capture",
    match: (move) => move.san.includes("x"),
    tip: () => ({ kind: "watch", title: "Count before you capture",
      text: "Before taking, count who attacks the square and who defends it, so the trade does not cost you material." })
  }
];

// A few tips (at most `limit`) for the player's own unflagged moves, in move order.
export function beginnerTips(moves, playerColor = "white", limit = 3) {
  const parity = playerColor === "black" ? 0 : 1;
  const own = (moves ?? []).filter((move) => move.ply % 2 === parity && move.san);
  const found = new Map();
  let castledBefore = false;
  own.forEach((move, ownIndex) => {
    if (!FLAGGED.has(move.cls)) {
      for (const rule of RULES) {
        if (!found.has(rule.id) && rule.match(move, { ownIndex, castledBefore })) found.set(rule.id, { id: rule.id, ply: move.ply, ...rule.tip(move) });
      }
    }
    if (move.san.startsWith("O-O")) castledBefore = true;
  });
  const chosen = [];
  const usedPlies = new Set();
  for (const rule of RULES) {
    const tip = found.get(rule.id);
    if (!tip || usedPlies.has(tip.ply) || chosen.length >= limit) continue;
    chosen.push(tip);
    usedPlies.add(tip.ply);
  }
  return chosen.sort((a, b) => a.ply - b.ply);
}
