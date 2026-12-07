import assert from "node:assert/strict";
import test from "node:test";
import { splitNotation } from "./notation.js";

test("move notation is found in explanatory text, bare squares are not", () => {
  assert.deepEqual(splitNotation("In notation, exd5 means the e-pawn captured on d5."), ["In notation, ", { notation: "exd5" }, " means the e-pawn captured on d5."]);
  assert.deepEqual(splitNotation("After Nf3 and Bc4, White plays O-O."), ["After ", { notation: "Nf3" }, " and ", { notation: "Bc4" }, ", White plays ", { notation: "O-O" }, "."]);
  assert.deepEqual(splitNotation("Qxf7# ends it; e8=Q+ too; O-O-O"), [{ notation: "Qxf7#" }, " ends it; ", { notation: "e8=Q+" }, " too; ", { notation: "O-O-O" }]);
  assert.deepEqual(splitNotation("Move the pawn from e2 to e4."), ["Move the pawn from e2 to e4."]);
  assert.deepEqual(splitNotation("Nbd7 and R1e2"), [{ notation: "Nbd7" }, " and ", { notation: "R1e2" }]);
  assert.deepEqual(splitNotation(""), []);
  assert.deepEqual(splitNotation(null), []);
});
