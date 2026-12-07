import assert from "node:assert/strict";
import test from "node:test";
import { accuracyTrend, focusNextLinks, trendPoints } from "./focusNext.js";

const game = (id, summary) => ({ id, analysis_summary: summary });

test("focus next suggests at most a puzzle and a lesson for the latest themed mistakes", () => {
  const games = [game(3, { themes: [], accuracy: 80 }), game(2, { themes: ["fork"], accuracy: 71 }), game(1, { themes: ["pin"], accuracy: 84 })];
  assert.deepEqual(focusNextLinks(games).map((link) => `${link.kind}: ${link.title}`), ["Puzzle: Knight fork", "Lesson: Knight fork"]);
  assert.deepEqual(focusNextLinks([game(1, { themes: ["pin"] })]).map((link) => link.to), ["/lessons?lesson=lesson-absolute-pin"]);
  assert.deepEqual(focusNextLinks([game(1, { themes: ["unknown"] }), game(2, null)]), []);
  assert.deepEqual(focusNextLinks([]), []);
});

test("the accuracy trend runs oldest to newest and maps to points", () => {
  assert.deepEqual(accuracyTrend([game(3, { accuracy: 71 }), game(2, null), game(1, { accuracy: 84 })]), [84, 71]);
  const points = trendPoints([70, 80, 90]);
  assert.equal(points.length, 3);
  assert.ok(points[0].y > points[2].y, "higher accuracy is drawn higher");
  assert.deepEqual(trendPoints([75]), [{ x: 150, y: 35 }]);
  assert.deepEqual(trendPoints([]), []);
});
