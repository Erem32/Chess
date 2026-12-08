import assert from "node:assert/strict";
import test from "node:test";
import { beginnerTips } from "./beginnerTips.js";

const move = (ply, san, uci, cls = "good") => ({ ply, san, uci, cls });

// The sample game: 1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5? 6. Nxf7 Kxf7 7. Qf3+ Ke6
const SAMPLE = [
  move(1, "e4", "e2e4"), move(2, "e5", "e7e5"), move(3, "Nf3", "g1f3"), move(4, "Nc6", "b8c6"),
  move(5, "Bc4", "f1c4"), move(6, "Nf6", "g8f6"), move(7, "Ng5", "f3g5"), move(8, "d5", "d7d5"),
  move(9, "exd5", "e4d5"), move(10, "Nxd5", "f6d5", "mistake"), move(11, "Nxf7", "g5f7"), move(12, "Kxf7", "e8f7"),
  move(13, "Qf3+", "d1f3"), move(14, "Ke6", "f7e6")
];

test("a few tips for the player's own moves, in move order", () => {
  const tips = beginnerTips(SAMPLE, "white");
  assert.deepEqual(tips.map((tip) => [tip.id, tip.ply]), [["centre", 1], ["develop", 3], ["check", 13]]);
  assert.ok(tips.every((tip) => tip.ply % 2 === 1 && tip.title && tip.text));
});

test("flagged moves are left to the explanation", () => {
  const tips = beginnerTips(SAMPLE, "black");
  assert.ok(tips.every((tip) => tip.ply % 2 === 0 && tip.ply !== 10));
  assert.deepEqual(tips.map((tip) => tip.id), ["centre", "develop", "capture"]);
});

test("castling wins over lower-priority tips and an uncastled king is noticed", () => {
  const castled = [move(1, "e4", "e2e4"), move(3, "Nf3", "g1f3"), move(5, "Bc4", "f1c4"), move(7, "O-O", "e1g1"), move(9, "d3", "d2d3")];
  assert.deepEqual(beginnerTips(castled, "white").map((tip) => tip.id), ["centre", "develop", "castle"]);
  const shuffles = Array.from({ length: 10 }, (_, index) => move(index * 2 + 1, index % 2 ? "Kd1" : "Ke2", index % 2 ? "e2d1" : "e1e2"));
  assert.deepEqual(beginnerTips(shuffles, "white").map((tip) => [tip.id, tip.ply]), [["king-in-centre", 19]]);
});

test("limits and empty games", () => {
  assert.equal(beginnerTips(SAMPLE, "white", 1).length, 1);
  assert.deepEqual(beginnerTips([], "white"), []);
  assert.deepEqual(beginnerTips(undefined), []);
});
