import assert from "node:assert/strict";
import test from "node:test";
import { getTip, hintSquare, moveNumberFromFen, TIPS } from "./tips.js";

test("tips cover every move number and include the bishop example", () => {
  assert.ok(TIPS.length >= 5 && TIPS.length <= 10);
  for (let move = 1; move <= 80; move += 1) assert.ok(getTip("8/8/8/8/8/8/8/8 w - - 0 1", move).title);
  const fen = "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3";
  const tip = getTip(fen, moveNumberFromFen(fen));
  assert.equal(tip.title, "Develop a bishop");
  assert.equal(tip.text, "Bring your pieces into the game early. A bishop on c4 or b5 watches the centre and gets you ready to castle.");
  assert.equal(tip.phase, "Opening");
  assert.match(getTip(fen.replace(" w ", " b "), 3).text, /c5 or b4/);
});

test("the hint points at a piece of the tip's type that can move", () => {
  const fen = "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3";
  assert.equal(hintSquare(fen, "b"), "f1");
  assert.equal(hintSquare(fen, "n"), "b1", "prefers the knight that has not moved yet");
  assert.equal(hintSquare("7k/8/8/8/3q4/8/3R4/7K w - - 0 1", null), "d2");
  assert.equal(hintSquare("not a fen", "b"), null);
  assert.equal(moveNumberFromFen("bad"), 1);
});
