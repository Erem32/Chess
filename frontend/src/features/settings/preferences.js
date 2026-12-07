// Learning and display preferences, stored per user in browser storage.
// There is no server-side settings model; keys match the guided-experience spec.

export const PREFERENCES_KEY_PREFIX = "preferences:v1:";
// Device-wide keys used before per-user preferences; read as defaults only.
export const LEGACY_TEXT_SIZE_KEY = "text_size";
export const LEGACY_MOVE_GUIDANCE_KEY = "move_guidance";

export const TEXT_SIZES = ["default", "large", "xlarge"];
export const COACH_MARKS = ["board", "actions", "tips"];
export const CONFIRM_MOVE_TOUCH_GAMES = 3;

export const PREFERENCE_DEFAULTS = Object.freeze({
  coachTips: true,
  showLegalMoves: true,
  confirmMoves: false,
  textSize: "default",
  startGuideHidden: false,
  tourSeen: false,
  coachMarksSeen: Object.freeze([]),
  detailedReview: false,
  // Internal: whether the user changed confirmMoves themselves, and the first
  // games they played on a touch screen (used to auto-enable confirmation).
  confirmMovesChosen: false,
  touchGames: Object.freeze([])
});

const LEGACY_TEXT_SIZES = { normal: "default", large: "large", larger: "xlarge" };
const BOOLEAN_KEYS = ["coachTips", "showLegalMoves", "confirmMoves", "startGuideHidden", "tourSeen", "detailedReview", "confirmMovesChosen"];

export const LAST_USER_KEY = `${PREFERENCES_KEY_PREFIX}last-user`;

// While a stored session is being checked, use the last signed-in user's
// preferences so text size and aids do not flash to defaults.
export function resolvePreferenceUser(storage, { token, userId }) {
  if (!token) return null;
  if (userId != null) {
    try { storage?.setItem(LAST_USER_KEY, String(userId)); } catch { /* Preferences still load for this session. */ }
    return String(userId);
  }
  return safeGet(storage, LAST_USER_KEY);
}

export function preferencesKey(userId) {
  return `${PREFERENCES_KEY_PREFIX}${userId == null ? "guest" : `user:${String(userId)}`}`;
}

function safeGet(storage, key) {
  try { return storage?.getItem(key) ?? null; } catch { return null; }
}

function legacyDefaults(storage) {
  const defaults = {};
  const textSize = LEGACY_TEXT_SIZES[safeGet(storage, LEGACY_TEXT_SIZE_KEY)];
  if (textSize) defaults.textSize = textSize;
  if (safeGet(storage, LEGACY_MOVE_GUIDANCE_KEY) === "false") defaults.showLegalMoves = false;
  return defaults;
}

function stringList(value, allowed) {
  if (!Array.isArray(value)) return null;
  return [...new Set(value.filter((item) => typeof item === "string" && (!allowed || allowed.includes(item))))];
}

export function normalizePreferences(raw, fallback = {}) {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const result = { ...PREFERENCE_DEFAULTS, ...fallback };
  for (const key of BOOLEAN_KEYS) {
    if (typeof source[key] === "boolean") result[key] = source[key];
  }
  if (TEXT_SIZES.includes(source.textSize)) result.textSize = source.textSize;
  result.coachMarksSeen = stringList(source.coachMarksSeen, COACH_MARKS) ?? [...result.coachMarksSeen];
  result.touchGames = (stringList(source.touchGames) ?? [...result.touchGames]).slice(0, CONFIRM_MOVE_TOUCH_GAMES);
  return result;
}

export function readPreferences(storage, userId) {
  const fallback = legacyDefaults(storage);
  const raw = safeGet(storage, preferencesKey(userId));
  try {
    return normalizePreferences(raw === null ? null : JSON.parse(raw), fallback);
  } catch {
    return normalizePreferences(null, fallback);
  }
}

export function writePreferences(storage, userId, preferences) {
  if (!storage) return false;
  try {
    storage.setItem(preferencesKey(userId), JSON.stringify(normalizePreferences(preferences)));
    return true;
  } catch {
    return false;
  }
}

export function applyPreference(preferences, key, value) {
  const next = { ...preferences, [key]: value };
  if (key === "confirmMoves") next.confirmMovesChosen = true;
  return normalizePreferences(next);
}

export function markCoachMarksSeen(preferences, marks) {
  return normalizePreferences({ ...preferences, coachMarksSeen: [...preferences.coachMarksSeen, ...marks] });
}

// Records a game played on a touch screen; only the first few are retained.
export function recordTouchGame(preferences, gameId) {
  const id = String(gameId);
  if (preferences.touchGames.includes(id) || preferences.touchGames.length >= CONFIRM_MOVE_TOUCH_GAMES) return preferences;
  return normalizePreferences({ ...preferences, touchGames: [...preferences.touchGames, id] });
}

// Confirmation follows the user's choice once they have changed the setting;
// until then it is on automatically for their first touch-screen games.
// The setting applies to touch screens only.
export function shouldConfirmMoves(preferences, { isTouch, gameId }) {
  if (!isTouch) return false;
  if (preferences.confirmMovesChosen || preferences.confirmMoves) return Boolean(preferences.confirmMoves);
  return Boolean(gameId != null && preferences.touchGames.includes(String(gameId)));
}
