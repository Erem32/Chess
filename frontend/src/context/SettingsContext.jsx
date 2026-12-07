import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { useAuth } from "./AuthContext.jsx";
import {
  applyPreference,
  normalizePreferences,
  PREFERENCE_DEFAULTS,
  preferencesKey,
  readPreferences,
  resolvePreferenceUser,
  writePreferences
} from "../features/settings/preferences.js";

const SettingsContext = createContext({ ...PREFERENCE_DEFAULTS, setPreference() {}, updatePreferences() {} });

function browserStorage() {
  try { return window.localStorage; } catch { return null; }
}

export function SettingsProvider({ children }) {
  const { user, token } = useAuth() ?? {};
  const userId = resolvePreferenceUser(browserStorage(), { token, userId: user?.id ?? null });
  const [state, setState] = useState(() => ({ userId, preferences: readPreferences(browserStorage(), userId) }));
  // Reload preferences when another account signs in.
  const preferences = state.userId === userId ? state.preferences : readPreferences(browserStorage(), userId);

  useEffect(() => {
    if (state.userId !== userId) setState({ userId, preferences: readPreferences(browserStorage(), userId) });
  }, [state.userId, userId]);

  useEffect(() => {
    document.documentElement.dataset.textSize = preferences.textSize;
  }, [preferences.textSize]);

  useEffect(() => {
    function refresh(event) {
      if (event.key === preferencesKey(userId)) setState({ userId, preferences: readPreferences(browserStorage(), userId) });
    }
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [userId]);

  const updatePreferences = useCallback((update) => {
    setState((current) => {
      const base = current.userId === userId ? current.preferences : readPreferences(browserStorage(), userId);
      const next = normalizePreferences(typeof update === "function" ? update(base) : { ...base, ...update });
      writePreferences(browserStorage(), userId, next);
      return { userId, preferences: next };
    });
  }, [userId]);

  const setPreference = useCallback((key, value) => updatePreferences((current) => applyPreference(current, key, value)), [updatePreferences]);

  const value = useMemo(() => ({ ...preferences, setPreference, updatePreferences }), [preferences, setPreference, updatePreferences]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  return useContext(SettingsContext);
}
