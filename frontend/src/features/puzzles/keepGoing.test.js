import assert from "node:assert/strict";
import test from "node:test";
import { hintsUsedLabel, keepGoing } from "./keepGoing.js";

const catalog = [
  { id: "queen", level: "Beginner" }, { id: "mate", level: "Beginner" }, { id: "promo", level: "Beginner" },
  { id: "l1", level: "Intermediate" }, { id: "fork", level: "Intermediate" }, { id: "hard", level: "Advanced" }
];

test("keep going offers the next unsolved puzzle of the level and one harder puzzle", () => {
  assert.deepEqual(keepGoing(catalog, catalog[0], new Set(["queen"])).map((item) => item.id), ["mate", "l1"]);
  assert.deepEqual(keepGoing(catalog, catalog[0], new Set(["queen", "mate", "l1"])).map((item) => item.id), ["promo", "fork"]);
  assert.deepEqual(keepGoing(catalog, catalog[4], new Set()).map((item) => item.id), ["l1", "hard"]);
  assert.deepEqual(keepGoing(catalog, catalog[5], new Set()).map((item) => item.id), [], "no other advanced puzzle and no next level");
  assert.deepEqual(keepGoing(catalog, catalog[1], new Set(["queen", "promo", "l1", "fork"])).map((item) => item.id), ["l1"], "a solved harder puzzle is still offered");
  assert.deepEqual(keepGoing(null, null, new Set()), []);
});

test("hints used label", () => {
  assert.deepEqual([0, 1, 2].map(hintsUsedLabel), ["No hints used", "1 hint used", "2 hints used"]);
});
