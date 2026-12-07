// First-run guide on the Play overview: three linked (not locked) steps.
export const START_LESSON_ID = "lesson-pawn";
export const START_PUZZLE_ID = "puzzle-win-queen";

export const START_GUIDE_STEPS = [
  { id: "lesson", title: "Learn how the pawn moves", detail: "Lesson 1 · about 1 minute · you move one piece", action: "Start lesson" },
  { id: "puzzle", title: "Win your first piece", detail: "Puzzle 1 · about 2 minutes", action: "Open puzzle" },
  {
    id: "game",
    title: "Play your first game",
    detail: "About 10 minutes. You are matched with another player and White moves first. You can offer a draw or resign at any time.",
    action: "Find opponent"
  }
];

export function buildStartGuide({ lessonDone, puzzleDone, gameStarted }) {
  const done = { lesson: Boolean(lessonDone), puzzle: Boolean(puzzleDone), game: Boolean(gameStarted) };
  const currentId = START_GUIDE_STEPS.find((step) => !done[step.id])?.id ?? null;
  const steps = START_GUIDE_STEPS.map((step, index) => ({ ...step, number: index + 1, done: done[step.id], current: step.id === currentId }));
  const doneCount = steps.filter((step) => step.done).length;
  return { steps, doneCount, complete: doneCount === steps.length };
}

// The guide replaces the "Find a game" hero only for new players, and never
// hides an active game or a running matchmaking search.
export function shouldShowStartGuide({ completedGames, hidden, guide, hasActiveGame, isSearching }) {
  if (hidden || guide.complete || hasActiveGame || isSearching) return false;
  return Number.isFinite(completedGames) && completedGames === 0;
}
