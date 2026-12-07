import assert from "node:assert/strict";
import test from "node:test";
import {
  clampPly, classificationLabel, classificationMark, fenAfterUci, findingChips, historySentence, isFlagged,
  moveLabel, moveRows, nextFlaggedPly, positionsFromMoves, STARTING_FEN, uciArrow, whiteShare
} from "./review.js";

test("classification marks and labels follow the review legend", () => {
  assert.deepEqual(["best", "good", "slip", "mistake", "blunder"].map(classificationMark), ["!", "", "?!", "?", "??"]);
  assert.deepEqual(["best", "slip", "mistake", "blunder"].map(classificationLabel), ["Best", "Slip", "Mistake", "Blunder"]);
  assert.equal(isFlagged({ cls: "slip" }), true);
  assert.equal(isFlagged({ cls: "good" }), false);
  assert.equal(moveLabel(10, "Nxd5"), "5… Nxd5");
  assert.equal(moveLabel(9, "exd5"), "5. exd5");
});

test("findings chips use words and pluralise", () => {
  assert.deepEqual(findingChips({ mistakes: 1, slips: 1 }), [{ kind: "mistake", text: "1 mistake" }, { kind: "slip", text: "1 slip" }]);
  assert.deepEqual(findingChips({ mistakes: 0, slips: 2 }), [{ kind: "slip", text: "2 slips" }]);
  assert.deepEqual(findingChips({ mistakes: 0, slips: 0 }), []);
  assert.deepEqual(findingChips(null), []);
  assert.equal(historySentence({ key_moment: { history_text: "your knight left f7 unprotected on move 5" } }), "One key moment found: your knight left f7 unprotected on move 5.");
  assert.equal(historySentence({ key_moment: null }), "No key mistakes found in this game.");
});

test("moves are paired into rows and positions are indexed by ply", () => {
  const moves = [{ ply: 1, san: "e4" }, { ply: 2, san: "e5" }, { ply: 3, san: "Nf3" }];
  assert.deepEqual(moveRows(moves).map((row) => [row.number, row.white?.san, row.black?.san ?? null]), [[1, "e4", "e5"], [2, "Nf3", null]]);
  assert.deepEqual(positionsFromMoves([{ fen_after_move: "a" }, { fen_after_move: "b" }]), [STARTING_FEN, "a", "b"]);
  assert.equal(clampPly("4", 14), 4);
  assert.equal(clampPly("99", 14), 14);
  assert.equal(clampPly("-3", 14), 0);
  assert.equal(clampPly(null, 14), 14);
});

test("next mistake cycles through the player's flagged moves", () => {
  const moves = [{ ply: 3, cls: "slip" }, { ply: 6, cls: "mistake" }, { ply: 10, cls: "blunder" }, { ply: 11, cls: "mistake" }];
  assert.equal(nextFlaggedPly(moves, 6, "black"), 10);
  assert.equal(nextFlaggedPly(moves, 10, "black"), 6);
  assert.equal(nextFlaggedPly(moves, 0, "white"), 3);
  assert.equal(nextFlaggedPly([{ ply: 2, cls: "good" }], 0, "black"), null);
});

test("evaluation bar share, arrows and better-move positions", () => {
  assert.equal(whiteShare(0), 50);
  assert.ok(whiteShare(2) > 75 && whiteShare(-2) < 25);
  assert.equal(whiteShare("x"), 50);
  assert.deepEqual(uciArrow("c6a5", "green"), { startSquare: "c6", endSquare: "a5", color: "green" });
  assert.equal(uciArrow(null, "red"), null);
  assert.equal(fenAfterUci(STARTING_FEN, "e2e4").san, "e4");
  assert.equal(fenAfterUci(STARTING_FEN, "e2e5"), null);
});
