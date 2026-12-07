import assert from "node:assert/strict";
import test from "node:test";
import { describeMove, routeBoardMove } from "./confirmMove.js";

const ITALIAN = "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3";

test("a chosen move is described for the confirmation bar", () => {
  assert.deepEqual(describeMove(ITALIAN, "f1c4"), {
    uci: "f1c4", fen: ITALIAN, from: "f1", to: "c4", san: "Bc4", piece: "bishop",
    label: "bishop selected", question: "Move to c4?", confirmLabel: "Confirm Bc4"
  });
  assert.equal(describeMove("7k/P7/8/8/8/8/8/7K w - - 0 1", "a7a8q").confirmLabel, "Confirm a8=Q+");
  assert.equal(describeMove(ITALIAN, "f1f5"), null);
  assert.equal(describeMove(ITALIAN, "bad"), null);
});

test("moves go straight to the server unless confirmation is on", () => {
  assert.deepEqual(routeBoardMove({ confirm: false, fen: ITALIAN, uci: "f1c4" }), { action: "send", uci: "f1c4" });
  const routed = routeBoardMove({ confirm: true, fen: ITALIAN, uci: "f1c4" });
  assert.equal(routed.action, "confirm");
  assert.equal(routed.pending.confirmLabel, "Confirm Bc4");
  assert.deepEqual(routeBoardMove({ confirm: true, fen: ITALIAN, uci: "f1f5" }), { action: "send", uci: "f1f5" });
});
