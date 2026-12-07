const LEVELS = ["Beginner", "Intermediate", "Advanced"];

// After a puzzle: the next unsolved puzzle of the same level, and one puzzle
// from the next level (unsolved first), when they exist.
export function keepGoing(catalog, current, completed) {
  if (!catalog || !current) return [];
  const level = current.level ?? "Beginner";
  const index = catalog.findIndex((puzzle) => puzzle.id === current.id);
  const others = [...catalog.slice(index + 1), ...catalog.slice(0, Math.max(index, 0))].filter((puzzle) => puzzle.id !== current.id);
  const sameLevel = others.find((puzzle) => (puzzle.level ?? "Beginner") === level && !completed.has(puzzle.id));
  const nextLevel = LEVELS[LEVELS.indexOf(level) + 1];
  const harder = nextLevel ? (others.find((puzzle) => puzzle.level === nextLevel && !completed.has(puzzle.id)) ?? others.find((puzzle) => puzzle.level === nextLevel)) : null;
  return [sameLevel, harder].filter(Boolean);
}

export function hintsUsedLabel(count) {
  return count === 0 ? "No hints used" : `${count} hint${count === 1 ? "" : "s"} used`;
}
