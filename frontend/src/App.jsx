import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";

import { getMyStats } from "./api/auth.js";
import { getMyActiveGame, getMyHistory } from "./api/games.js";
import { GuidedTour, WelcomeModal } from "./components/WelcomeTour.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import { useSettings } from "./context/SettingsContext.jsx";
import GlossaryPage from "./pages/GlossaryPage.jsx";

import Navbar from "./components/Navbar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import GamePage from "./pages/GamePage.jsx";
import HistoryPage from "./pages/HistoryPage.jsx";
import LessonsPage from "./pages/LessonsPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import OpeningPage from "./pages/OpeningPage.jsx";
import PuzzlesPage from "./pages/PuzzlesPage.jsx";
import ReviewPage from "./pages/ReviewPage.jsx";
import ReviewPracticePage from "./pages/ReviewPracticePage.jsx";
import SettingsPage from "./pages/SettingsPage.jsx";
import TeachingPage from "./pages/TeachingPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";

// MOCK(redesign:puzzle-levels): development-only visual preview.
const PuzzleLevelPreview = import.meta.env.DEV ? lazy(() => import("./mocks/redesign/PuzzleLevelPreview.jsx")) : null;

// MOCK(redesign:match-found): development-only visual preview.
const MatchmakingPreview = import.meta.env.DEV ? lazy(() => import("./mocks/redesign/MatchmakingPreview.jsx")) : null;

const THEME_STORAGE_KEY = "theme_mode";

export default function App() {
  const [theme, setTheme] = useState(() => {
    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    return storedTheme === "light" ? "light" : "dark";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  // First visit: a welcome modal for new players, and a replayable four-step tour.
  const { token, user } = useAuth();
  const { tourSeen, setPreference } = useSettings();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [tourStep, setTourStep] = useState(null);
  const [newPlayer, setNewPlayer] = useState(false);
  useEffect(() => {
    if (!token || !user?.id || tourSeen) return undefined;
    let active = true;
    // Only players with no games at all count as new; others never see the welcome.
    Promise.all([getMyStats(), getMyHistory({ limit: 1 }), getMyActiveGame()]).then(([stats, history, activeGame]) => {
      if (!active) return;
      const isNew = Number(stats?.games_played ?? 0) === 0 && (history?.games ?? []).length === 0 && !activeGame?.id;
      if (isNew) setNewPlayer(true);
      else setPreference("tourSeen", true);
    }).catch(() => {});
    return () => { active = false; };
  }, [token, user?.id, tourSeen, setPreference]);
  const showWelcome = Boolean(token && user && !tourSeen && newPlayer && tourStep === null && !["/login", "/register"].includes(pathname));
  const startTour = useCallback(() => {
    setPreference("tourSeen", true);
    navigate("/dashboard");
    setTourStep(0);
  }, [navigate, setPreference]);
  const closeTour = useCallback(() => setTourStep(null), []);

  return (
    <div className="app-shell">
      <Navbar
        theme={theme}
        onToggleTheme={() => setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"))}
        onReplayTour={startTour}
      />
      {showWelcome && <WelcomeModal onStart={startTour} onSkip={() => setPreference("tourSeen", true)} />}
      {tourStep !== null && token && <GuidedTour step={tourStep} onStep={setTourStep} onClose={closeTour} />}
      <main className="page">
        <Routes>
          {PuzzleLevelPreview && <Route path="/dev/redesign/puzzle-levels" element={<Suspense fallback={<p>Loading preview…</p>}><PuzzleLevelPreview /></Suspense>} />}
          {MatchmakingPreview && <Route path="/dev/redesign/matchmaking" element={<Suspense fallback={<p>Loading preview…</p>}><MatchmakingPreview /></Suspense>} />}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/settings" element={<SettingsPage theme={theme} onThemeChange={setTheme} />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/glossary" element={<GlossaryPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/games/:gameId"
            element={
              <ProtectedRoute>
                <GamePage />
              </ProtectedRoute>
            }
          />
          <Route path="/examples" element={<ProtectedRoute><TeachingPage /></ProtectedRoute>} />
          <Route path="/opening" element={<ProtectedRoute><OpeningPage /></ProtectedRoute>} />
          <Route path="/opening-guide" element={<Navigate to="/opening" replace />} />
          <Route path="/puzzles" element={<ProtectedRoute><PuzzlesPage /></ProtectedRoute>} />
          <Route path="/lessons" element={<ProtectedRoute><LessonsPage /></ProtectedRoute>} />
          <Route path="/history/:gameId/review" element={<ProtectedRoute><ReviewPage /></ProtectedRoute>} />
          <Route path="/history/:gameId/review/try" element={<ProtectedRoute><ReviewPracticePage /></ProtectedRoute>} />
          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <HistoryPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
