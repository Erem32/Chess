// Suggestions that match the themes of a player's recent mistakes.
const THEME_LINKS = {
  fork: [
    { kind: "Puzzle", title: "Knight fork", detail: "Spot a double attack", to: "/puzzles?puzzle=puzzle-knight-fork" },
    { kind: "Lesson", title: "Knight fork", detail: "Attack two pieces at once", to: "/lessons?lesson=lesson-knight-fork" }
  ],
  "loose-piece": [
    { kind: "Puzzle", title: "Win the queen", detail: "Take what is left unprotected", to: "/puzzles?puzzle=puzzle-win-queen" },
    { kind: "Lesson", title: "Win an unprotected rook", detail: "Look for pieces nobody defends", to: "/lessons?lesson=lesson-capture-attacker" }
  ],
  pin: [{ kind: "Lesson", title: "Pin a knight", detail: "Freeze a piece in front of the king", to: "/lessons?lesson=lesson-absolute-pin" }],
  skewer: [{ kind: "Lesson", title: "Rook skewer", detail: "Attack through a valuable piece", to: "/lessons?lesson=lesson-skewer" }],
  "king-safety": [{ kind: "Lesson", title: "Escape a check", detail: "Keep your king safe", to: "/lessons?lesson=lesson-escape-check" }],
  mate: [{ kind: "Puzzle", title: "Find checkmate", detail: "Check with no way out", to: "/puzzles?puzzle=puzzle-mate-one" }]
};

// At most two links: one puzzle and/or one lesson, from the most recent game
// whose summary names a theme.
export function focusNextLinks(games, limit = 2) {
  const recent = games.find((game) => game.analysis_summary?.themes?.length);
  if (!recent) return [];
  const links = recent.analysis_summary.themes.flatMap((theme) => THEME_LINKS[theme] ?? []);
  const chosen = [];
  for (const kind of ["Puzzle", "Lesson"]) {
    const link = links.find((item) => item.kind === kind);
    if (link) chosen.push(link);
  }
  return chosen.slice(0, limit);
}

// Accuracy of recent reviewed games, oldest first, for a small trend line.
export function accuracyTrend(games, count = 8) {
  return games.filter((game) => game.analysis_summary).slice(0, count).map((game) => game.analysis_summary.accuracy).reverse();
}

export function trendPoints(values, width = 300, height = 70, padding = 6) {
  if (values.length === 0) return [];
  const min = Math.min(...values) - 5;
  const max = Math.max(...values) + 5;
  const step = values.length > 1 ? (width - padding * 2) / (values.length - 1) : 0;
  return values.map((value, index) => ({
    x: Math.round((values.length > 1 ? padding + index * step : width / 2) * 10) / 10,
    y: Math.round((height - padding - ((value - min) / (max - min)) * (height - padding * 2)) * 10) / 10
  }));
}
