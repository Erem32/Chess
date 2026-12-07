import assert from "node:assert/strict";
import test from "node:test";
import { buildStartGuide, shouldShowStartGuide } from "./startGuide.js";

test("the first incomplete step is current and progress counts finished steps in any order", () => {
  let guide = buildStartGuide({});
  assert.equal(guide.doneCount, 0);
  assert.deepEqual(guide.steps.map((step) => step.current), [true, false, false]);

  guide = buildStartGuide({ puzzleDone: true });
  assert.equal(guide.doneCount, 1);
  assert.deepEqual(guide.steps.map((step) => [step.id, step.done, step.current]), [["lesson", false, true], ["puzzle", true, false], ["game", false, false]]);

  guide = buildStartGuide({ lessonDone: true, puzzleDone: true });
  assert.equal(guide.steps.find((step) => step.current).id, "game");

  guide = buildStartGuide({ lessonDone: true, puzzleDone: true, gameStarted: true });
  assert.equal(guide.complete, true);
  assert.equal(guide.steps.some((step) => step.current), false);
});

test("the guide is shown only to new players who have not hidden or finished it", () => {
  const guide = buildStartGuide({});
  const base = { completedGames: 0, hidden: false, guide, hasActiveGame: false, isSearching: false };
  assert.equal(shouldShowStartGuide(base), true);
  assert.equal(shouldShowStartGuide({ ...base, completedGames: 1 }), false);
  assert.equal(shouldShowStartGuide({ ...base, completedGames: Number.NaN }), false);
  assert.equal(shouldShowStartGuide({ ...base, hidden: true }), false);
  assert.equal(shouldShowStartGuide({ ...base, hasActiveGame: true }), false);
  assert.equal(shouldShowStartGuide({ ...base, isSearching: true }), false);
  assert.equal(shouldShowStartGuide({ ...base, guide: buildStartGuide({ lessonDone: true, puzzleDone: true, gameStarted: true }) }), false);
});
