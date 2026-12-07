import assert from "node:assert/strict";
import test from "node:test";
import {
  applyPreference,
  LEGACY_MOVE_GUIDANCE_KEY,
  LEGACY_TEXT_SIZE_KEY,
  markCoachMarksSeen,
  PREFERENCE_DEFAULTS,
  preferencesKey,
  readPreferences,
  recordTouchGame,
  resolvePreferenceUser,
  shouldConfirmMoves,
  writePreferences
} from "./preferences.js";

function memoryStorage() {
  const data = new Map();
  return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)) };
}

const defaults = { ...PREFERENCE_DEFAULTS, coachMarksSeen: [], touchGames: [] };

test("preferences use defaults for missing or invalid values and persist valid choices", () => {
  const storage = memoryStorage();
  assert.deepEqual(readPreferences(storage, 7), defaults);
  storage.data.set(preferencesKey(7), JSON.stringify({ textSize: "huge", coachTips: "no", coachMarksSeen: ["board", 4, "unknown"] }));
  assert.deepEqual(readPreferences(storage, 7), { ...defaults, coachMarksSeen: ["board"] });
  storage.data.set(preferencesKey(7), "{not json");
  assert.deepEqual(readPreferences(storage, 7), defaults);

  let preferences = readPreferences(storage, 7);
  preferences = applyPreference(preferences, "textSize", "xlarge");
  preferences = applyPreference(preferences, "showLegalMoves", false);
  preferences = applyPreference(preferences, "startGuideHidden", true);
  assert.equal(writePreferences(storage, 7, preferences), true);
  assert.deepEqual(readPreferences(storage, 7), { ...defaults, textSize: "xlarge", showLegalMoves: false, startGuideHidden: true });
  assert.deepEqual(readPreferences({ getItem() { throw new Error("blocked"); } }, 7), defaults);
  assert.equal(writePreferences({ setItem() { throw new Error("full"); } }, 7, preferences), false);
});

test("preferences are kept separately for each user and for guests", () => {
  const storage = memoryStorage();
  writePreferences(storage, 1, applyPreference(defaults, "coachTips", false));
  assert.equal(readPreferences(storage, 1).coachTips, false);
  assert.equal(readPreferences(storage, 2).coachTips, true);
  assert.equal(readPreferences(storage, null).coachTips, true);
  assert.equal(preferencesKey(null), "preferences:v1:guest");
});

test("earlier device-wide settings become defaults until the user saves their own", () => {
  const storage = memoryStorage();
  storage.data.set(LEGACY_TEXT_SIZE_KEY, "larger");
  storage.data.set(LEGACY_MOVE_GUIDANCE_KEY, "false");
  assert.equal(readPreferences(storage, 3).textSize, "xlarge");
  assert.equal(readPreferences(storage, 3).showLegalMoves, false);
  writePreferences(storage, 3, applyPreference(readPreferences(storage, 3), "showLegalMoves", true));
  assert.equal(readPreferences(storage, 3).showLegalMoves, true);
  assert.equal(readPreferences(storage, 3).textSize, "xlarge");
});

test("coach marks are recorded once and skipping marks all of them", () => {
  let preferences = markCoachMarksSeen(defaults, ["board"]);
  preferences = markCoachMarksSeen(preferences, ["board", "actions"]);
  assert.deepEqual(preferences.coachMarksSeen, ["board", "actions"]);
  assert.deepEqual(markCoachMarksSeen(defaults, ["board", "actions", "tips"]).coachMarksSeen, ["board", "actions", "tips"]);
});

test("confirm moves turns on for the first three touch games unless the user chose a setting", () => {
  let preferences = defaults;
  for (const id of [10, 11, 12, 13]) preferences = recordTouchGame(preferences, id);
  assert.deepEqual(preferences.touchGames, ["10", "11", "12"]);
  assert.equal(shouldConfirmMoves(preferences, { isTouch: true, gameId: 12 }), true);
  assert.equal(shouldConfirmMoves(preferences, { isTouch: true, gameId: 13 }), false);
  assert.equal(shouldConfirmMoves(preferences, { isTouch: false, gameId: 10 }), false);

  const off = applyPreference(preferences, "confirmMoves", false);
  assert.equal(off.confirmMovesChosen, true);
  assert.equal(shouldConfirmMoves(off, { isTouch: true, gameId: 10 }), false);
  const on = applyPreference(preferences, "confirmMoves", true);
  assert.equal(shouldConfirmMoves(on, { isTouch: true, gameId: 99 }), true);
  assert.equal(shouldConfirmMoves(on, { isTouch: false, gameId: 99 }), false, "applies to touch screens only");
});

test("the last signed-in account is used while a stored session is checked", () => {
  const storage = memoryStorage();
  assert.equal(resolvePreferenceUser(storage, { token: null, userId: null }), null);
  assert.equal(resolvePreferenceUser(storage, { token: "t", userId: null }), null);
  assert.equal(resolvePreferenceUser(storage, { token: "t", userId: 5 }), "5");
  assert.equal(resolvePreferenceUser(storage, { token: "t", userId: null }), "5");
  assert.equal(resolvePreferenceUser(storage, { token: null, userId: null }), null);
});
