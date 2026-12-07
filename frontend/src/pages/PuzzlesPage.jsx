import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { getPuzzleHint, getPuzzleSolution, getPuzzles, submitPuzzleMove } from "../api/practice.js";
import ChessBoard from "../components/ChessBoard.jsx";
import PuzzleExercise from "../components/PuzzleExercise.jsx";
import { KeepGoing, WhyItWorks } from "../components/PuzzleInsights.jsx";
import LoadingPlaceholder from "../components/LoadingPlaceholder.jsx";
import PageHeader from "../components/PageHeader.jsx";
import StudyPagination from "../components/StudyPagination.jsx";
import UiIcon from "../components/UiIcon.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useCatalogPageSize } from "../features/study/useCatalogPageSize.js";
import { keepGoing } from "../features/puzzles/keepGoing.js";
import { loadPuzzleProgress, savePuzzleProgress } from "../features/puzzles/puzzleProgress.js";
import "./LessonsPage.css";
import "./PuzzlesPage.css";

const TITLES = { "puzzle-win-queen": "Win the queen", "puzzle-mate-one": "Find checkmate", "puzzle-promotion": "Pawn promotion", "puzzle-knight-fork": "Knight fork" };

function browserStorage() {
  try { return window.localStorage; } catch { return null; }
}

export default function PuzzlesPage() {
  const { user } = useAuth();
  const userId = user?.id == null ? null : String(user.id);
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [selected, setSelected] = useState(null);
  const [attemptKey, setAttemptKey] = useState(0);
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(0);
  const [progress, setProgress] = useState(() => loadPuzzleProgress(browserStorage(), user?.id));
  const [searchParams, setSearchParams] = useSearchParams();
  const linkedPuzzleId = searchParams.get("puzzle");
  const completed = useMemo(() => new Set(progress.userId === userId ? progress.completed : []), [progress, userId]);

  useEffect(() => {
    let active = true;
    setError("");
    getPuzzles().then((items) => { if (active) setCatalog(items); })
      .catch((err) => { if (active) setError(`Could not load puzzles: ${err.message}`); });
    return () => { active = false; };
  }, [loadAttempt]);

  useEffect(() => {
    function refresh() { setProgress(loadPuzzleProgress(browserStorage(), user?.id)); }
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [user?.id]);

  function selectPuzzle(puzzle) {
    setSelected(puzzle);
    setAttemptKey((key) => key + 1);
    setError("");
  }

  // Open a puzzle linked from the start guide or review (?puzzle=<id>).
  useEffect(() => {
    if (!linkedPuzzleId || !catalog) return;
    const puzzle = catalog.find((item) => item.id === linkedPuzzleId);
    if (puzzle && selected?.id !== puzzle.id) selectPuzzle(puzzle);
  }, [linkedPuzzleId, catalog]);

  function backToList() {
    if (linkedPuzzleId) setSearchParams({}, { replace: true });
    selectPuzzle(null);
  }

  function markSolved(id) {
    const storage = browserStorage();
    const saved = loadPuzzleProgress(storage, user?.id);
    const current = progress.userId === userId ? progress.completed : [];
    const next = [...new Set([...saved.completed, ...current, id])];
    const persistent = savePuzzleProgress(storage, user?.id, next);
    setProgress({ userId, completed: next, persistent });
  }

  const puzzleAdapter = {
    attempt: (moves, move) => submitPuzzleMove(selected.id, moves, move),
    hint: (moves) => getPuzzleHint(selected.id, moves),
    solution: (moves) => getPuzzleSolution(selected.id, moves)
  };

  const completedCount = catalog?.filter((puzzle) => completed.has(puzzle.id)).length ?? 0;
  const visible = catalog?.filter((puzzle) => filter === "all" || (filter === "solved" ? completed.has(puzzle.id) : !completed.has(puzzle.id))) ?? [];
  const [catalogRef, pageSize] = useCatalogPageSize({ singleColumn: true });
  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const selectedIndex = catalog?.findIndex((puzzle) => puzzle.id === selected?.id) ?? -1;
  const nextPuzzle = selectedIndex >= 0 ? catalog[selectedIndex + 1] : null;
  const featuredPuzzle = catalog?.find((puzzle) => !completed.has(puzzle.id)) ?? catalog?.[0];
  const storageWarning = progress.userId === userId && !progress.persistent;

  return <section className={`study-page puzzles-page${selected ? " study-page--detail" : " study-catalog-page"}`}>
    <PageHeader eyebrow="LEARN & PRACTISE" title={selected ? (TITLES[selected.id] ?? "Find the move") : "Puzzles"} description="Find the best continuation in each position."
      backToList={selected ? { label: "All puzzles", onClick: backToList } : null} />
    {storageWarning && <p className="puzzle-warning" role="status">Progress could not be saved in this browser. You can still solve puzzles.</p>}
    {error && <p className="error" role="alert">{error}</p>}
    {error && catalog === null && <button type="button" onClick={() => setLoadAttempt((value) => value + 1)}>Retry loading</button>}
    {catalog === null && !error && <LoadingPlaceholder variant="catalog" count={3} label="Loading puzzles" />}
    {catalog?.length === 0 && <p className="muted">No puzzles are available yet.</p>}
    {catalog?.length > 0 && !selected && <div className="featured-catalog-layout">
      <aside className="catalog-featured">
        <span className="study-card-index">{completed.has(featuredPuzzle.id) ? "Solved puzzle" : "Next unsolved"}</span>
        <h2>{TITLES[featuredPuzzle.id] ?? "Find the move"}</h2>
        <p>{featuredPuzzle.fen.split(" ")[1] === "b" ? "Black" : "White"} to move</p>
        <ChessBoard palette="study" playPieces hideNotation fen={featuredPuzzle.fen} playerColor={featuredPuzzle.fen.split(" ")[1] === "b" ? "black" : "white"} isInteractive={false} />
        <button type="button" className="puzzle-start" onClick={() => selectPuzzle(featuredPuzzle)}>{completed.has(featuredPuzzle.id) ? "Repeat puzzle" : "Start next unsolved"} <UiIcon name="arrow" /></button>
      </aside>
      <div className="featured-catalog-list"><h2>Puzzle library</h2>
      <div className="puzzle-toolbar">
        <strong>{completedCount} / {catalog.length} solved</strong>
        <div className="puzzle-filters" role="group" aria-label="Filter puzzles">
          {[["all", "All"], ["new", "Unsolved"], ["solved", "Solved"]].map(([value, label]) => <button key={value} type="button"
            className={filter === value ? "is-active" : ""} aria-pressed={filter === value}
            onClick={() => { setFilter(value); setPage(0); }}>{label}</button>)}
        </div>
      </div>
      <div className="study-catalog-scroll" ref={catalogRef}>
      {visible.length === 0 ? <p className="muted">No puzzles match this filter.</p> : <>
        <div className="study-cards">
          {visible.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map((puzzle) => {
            const index = catalog.indexOf(puzzle);
            return <button key={puzzle.id} type="button" className="study-card" aria-label={`Puzzle ${index + 1}: ${puzzle.instruction}`}
              onClick={() => selectPuzzle(puzzle)}>
              <span className="study-card-art" aria-hidden="true"><UiIcon name="spark" /></span>
              <span className="study-card-content"><span className="study-card-index">Puzzle {String(index + 1).padStart(2, "0")}</span>
                <strong>{TITLES[puzzle.id] ?? "Find the move"}</strong>
                <span className="study-card-meta">{puzzle.fen.split(" ")[1] === "b" ? "Black" : "White"} to move{puzzle.rating != null ? ` · Lichess ${puzzle.rating}` : ""} · {completed.has(puzzle.id) ? "Solved" : "Unsolved"}</span>
              </span><UiIcon name="arrow" className="study-card-arrow" />
            </button>;
          })}
        </div>
      </>}
      </div>
      <StudyPagination page={currentPage} pageCount={pageCount} onChange={setPage} />
    </div></div>}
    {selected && <PuzzleExercise key={`${selected.id}:${attemptKey}`} startFen={selected.fen} playerColor={selected.fen.split(" ")[1] === "b" ? "black" : "white"}
      meta={`Puzzle ${selectedIndex + 1} / ${catalog.length} · ${completedCount} solved`} title={TITLES[selected.id] ?? "Find the move"}
      instruction={`${selected.instruction}${selected.rating != null ? ` Lichess puzzle rating: ${selected.rating}.` : ""}`}
      adapter={puzzleAdapter} onSolved={() => markSolved(selected.id)} onError={setError}
      renderActions={({ status }) => <>
        {status !== "playing" && nextPuzzle && <button type="button" onClick={() => selectPuzzle(nextPuzzle)}>Next puzzle <UiIcon name="arrow" /></button>}
        <button type="button" className="secondary-button" onClick={() => selectPuzzle(selected)}><UiIcon name="refresh" /> Retry</button>
      </>}
      renderInsight={({ hintsUsed, insight }) => <WhyItWorks text={insight?.whyItWorks} pattern={insight?.pattern} hintsUsed={hintsUsed} />}
      renderNext={() => <KeepGoing puzzles={keepGoing(catalog, selected, completed)} titleFor={(puzzle) => TITLES[puzzle.id] ?? `Puzzle ${catalog.indexOf(puzzle) + 1}`} onSelect={selectPuzzle} />}
      renderAfter={({ status }) => status !== "playing" && selected.source_url && <p className="puzzle-source"><a href={selected.source_url} target="_blank" rel="noreferrer noopener">View original puzzle on Lichess</a></p>} />}
  </section>;
}
