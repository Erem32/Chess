import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { getLessonHint, getLessonSolution, submitAttempt } from "../api/practice.js";
import ChessBoard from "../components/ChessBoard.jsx";
import LoadingPlaceholder from "../components/LoadingPlaceholder.jsx";
import PageHeader from "../components/PageHeader.jsx";
import StudyPagination from "../components/StudyPagination.jsx";
import UiIcon from "../components/UiIcon.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useSettings } from "../context/SettingsContext.jsx";
import { lessonPlan, loadLessonProgress, markLessonCompleted, markLessonStarted, topicCounts } from "../features/lessons/lessonProgress.js";
import { useCatalogPageSize } from "../features/study/useCatalogPageSize.js";
import "./LessonsPage.css";

const ASSIST_AFTER_WRONG = 2;
const SOLUTION_AFTER_WRONG = 3;

function browserStorage() {
  try { return window.localStorage; } catch { return null; }
}

function lessonTitle(lesson) {
  return lesson.title ?? lesson.instruction.split(":", 1)[0];
}

export default function PracticePage({ title, singular, loadExercises }) {
  const { user } = useAuth();
  const { coachTips } = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const [lessons, setLessons] = useState(null);
  const [selected, setSelected] = useState(null);
  const [page, setPage] = useState(0);
  const [topic, setTopic] = useState(undefined);
  const [fen, setFen] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [complete, setComplete] = useState(false);
  const [wrongCount, setWrongCount] = useState(0);
  const [assist, setAssist] = useState(null);
  const [progress, setProgress] = useState(() => loadLessonProgress(browserStorage(), user?.id));
  const revision = useRef(0);

  useEffect(() => {
    let active = true;
    setError("");
    loadExercises().then((items) => { if (active) setLessons(items); })
      .catch((err) => { if (active) setError(`Could not load ${title.toLowerCase()}: ${err.message}`); });
    return () => { active = false; revision.current += 1; };
  }, [loadExercises, title, loadAttempt]);

  useEffect(() => { setProgress(loadLessonProgress(browserStorage(), user?.id)); }, [user?.id]);

  const plan = useMemo(() => lessonPlan(lessons, progress), [lessons, progress]);
  const counts = useMemo(() => topicCounts(lessons), [lessons]);
  // Start with the topic of the next lesson to take; selecting it again shows all.
  const activeTopic = topic !== undefined ? topic : (counts.length ? (plan.start ?? lessons?.[0])?.topic_group ?? null : null);

  function selectLesson(lesson) {
    revision.current += 1;
    setSelected(lesson);
    setFen(lesson?.fen ?? "");
    setFeedback("");
    setError("");
    setComplete(false);
    setPending(false);
    setWrongCount(0);
    setAssist(null);
    if (lesson) setProgress(markLessonStarted(browserStorage(), user?.id, lesson.id));
  }

  // Open a lesson linked from the start guide (?lesson=<id>).
  const linkedLessonId = searchParams.get("lesson");
  useEffect(() => {
    if (!linkedLessonId || !lessons) return;
    const lesson = lessons.find((item) => item.id === linkedLessonId);
    // Open the linked lesson once per link; later selections are the user's.
    if (lesson && selected?.id !== lesson.id) selectLesson(lesson);
  }, [linkedLessonId, lessons]);

  function backToList() {
    if (linkedLessonId) setSearchParams({}, { replace: true });
    selectLesson(null);
  }

  async function registerWrongTry(lesson, currentRevision) {
    const count = wrongCount + 1;
    setWrongCount(count);
    if (count !== ASSIST_AFTER_WRONG || !coachTips) return;
    try {
      const hint = await getLessonHint(lesson.id);
      if (currentRevision === revision.current) setAssist(hint);
    } catch {
      // The lesson remains playable without the extra highlight.
    }
  }

  async function attempt(move) {
    if (!selected || pending || complete) return;
    const currentRevision = revision.current;
    const lesson = selected;
    setPending(true);
    setError("");
    setFeedback("");
    try {
      const result = await submitAttempt(lesson.id, move);
      if (currentRevision !== revision.current) return;
      setFen(result.fen);
      setComplete(result.result === "correct");
      setFeedback(result.feedback || ({ illegal: "That move is not legal.", incorrect: "Not quite. Try another move.", correct: "Correct!" })[result.result]);
      if (result.result === "correct") {
        setAssist(null);
        setProgress(markLessonCompleted(browserStorage(), user?.id, lesson.id));
      } else {
        await registerWrongTry(lesson, currentRevision);
      }
    } catch (err) {
      if (currentRevision === revision.current) setError(`Could not check your move: ${err.message}`);
    } finally {
      if (currentRevision === revision.current) setPending(false);
    }
  }

  async function revealSolution() {
    if (!selected || pending || complete) return;
    const currentRevision = revision.current;
    setPending(true);
    setError("");
    try {
      const solution = await getLessonSolution(selected.id);
      if (currentRevision !== revision.current) return;
      setFen(solution.fen);
      setComplete(true);
      setAssist(null);
      setFeedback(`Solution: ${solution.move_uci}${solution.explanation ? ` — ${solution.explanation}` : ""}. Retry to play it yourself.`);
    } catch (err) {
      if (currentRevision === revision.current) setError(`Could not show the solution: ${err.message}`);
    } finally {
      if (currentRevision === revision.current) setPending(false);
    }
  }

  const selectedIndex = lessons?.findIndex((item) => item.id === selected?.id) ?? -1;
  const nextExercise = selectedIndex >= 0 ? lessons[selectedIndex + 1] : null;
  const filtered = lessons?.filter((lesson) => !activeTopic || lesson.topic_group === activeTopic) ?? [];
  const [catalogRef, pageSize] = useCatalogPageSize({ singleColumn: true });
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  const featured = plan.start ?? lessons?.[0];
  const featuredLabel = !plan.start ? "All lessons done" : plan.inProgress ? "Continue" : "Start here";
  const assistText = assist ? `The ${assist.piece}'s legal squares are marked on the board.` : "";
  const assistSquare = assist && !complete ? assist.square : null;

  return (
    <section className={`study-page lessons-page${selected ? " study-page--detail" : " study-catalog-page"}`}>
      <PageHeader eyebrow="LEARN & PRACTISE" title={selected ? lessonTitle(selected) : title} description="Practise the rules, king safety and basic tactics, one move at a time."
        backToList={selected ? { label: `All ${title.toLowerCase()}`, onClick: backToList } : null} />
      {error && <p className="error" role="alert">{error}</p>}
      {error && lessons === null && <button type="button" onClick={() => setLoadAttempt((value) => value + 1)}>Retry loading</button>}
      {lessons === null && !error && <LoadingPlaceholder variant="catalog" count={6} label={`Loading ${title.toLowerCase()}`} />}
      {lessons?.length === 0 && <p className="muted">No {title.toLowerCase()} are available yet.</p>}
      {lessons?.length > 0 && !selected && <div className="featured-catalog-layout">
        <aside className="catalog-featured lesson-start-card" aria-label={featuredLabel}>
          <span className="study-card-index">{featuredLabel}</span>
          <h2>{lessonTitle(featured)}</h2>
          <p>{featured.intro ?? featured.summary ?? featured.instruction}</p>
          <ChessBoard palette="study" playPieces hideNotation fen={featured.fen} playerColor={featured.fen.split(" ")[1] === "b" ? "black" : "white"} isInteractive={false} boardId="lesson-start-board" />
          <button type="button" onClick={() => selectLesson(featured)}>{plan.inProgress ? "Continue lesson" : `Start ${singular.toLowerCase()}`}</button>
          <p className="lesson-start-note">About 1 minute · you can retry as often as you like</p>
        </aside>
        <div className="featured-catalog-list lesson-library">
          <div className="lesson-library-heading"><h2>{singular} library</h2><span className="muted">{plan.doneCount} of {lessons.length} done</span></div>
          {counts.length > 0 && <div className="topic-chips" role="group" aria-label="Filter lessons by topic">
            {counts.map(([group, count]) => <button key={group} type="button" className="topic-chip" aria-pressed={activeTopic === group}
              onClick={() => { setTopic(activeTopic === group ? null : group); setPage(0); }}>{group} · {count}</button>)}
          </div>}
          <div className="catalog-columns lesson-columns" aria-hidden="true"><span>No.</span><span>{singular}</span><span>What you will learn</span><span>Exercise</span><span>Status</span></div>
          <div className="study-catalog-scroll" ref={catalogRef}><div className="study-cards">{visible.map((lesson) => {
            const index = lessons.indexOf(lesson);
            const cardTitle = lessonTitle(lesson);
            const status = plan.statusFor(lesson.id);
            return <button key={lesson.id} type="button" className={`study-card lesson-row${status === "Start here" ? " is-start" : ""}`} aria-label={`${singular} ${index + 1}: ${cardTitle}`} onClick={() => selectLesson(lesson)}>
              <span className="study-card-content lesson-row-content">
                <span className="study-card-index">{String(index + 1).padStart(2, "0")}</span>
                <strong>{cardTitle}</strong>
                <span className="study-card-meta lesson-summary">{lesson.summary ?? lesson.category ?? "Practice"}</span>
                <span className="lesson-exercise-count">1 move</span>
                <span className="lesson-status">{status && <span className={`chip ${status === "Start here" ? "chip--lime" : "chip--neutral"}`}>{status}</span>}</span>
              </span>
            </button>;
          })}</div></div>
          <StudyPagination page={currentPage} pageCount={pageCount} onChange={setPage} />
          <p className="lesson-stuck-note"><strong>Stuck on a lesson?</strong> After two wrong tries the piece's legal squares light up, then the solution can be shown.</p>
        </div></div>}
      {selected && <>
        <div className="lesson-exercise">
          <div className="lesson-board"><ChessBoard palette="study" playPieces fen={fen} playerColor={selected.fen.split(" ")[1] === "b" ? "black" : "white"}
            isInteractive={!pending && !complete} onMove={attempt} assistSquare={assistSquare}
            onInvalidAttempt={({ sourceSquare, targetSquare }) => attempt(sourceSquare + targetSquare)} /></div>
          <div className="lesson-copy">
            <span className="study-card-index">{singular} {String(selectedIndex + 1).padStart(2, "0")} / {String(lessons.length).padStart(2, "0")}</span>
            <h2>{lessonTitle(selected)}</h2>
            <p className="study-instruction">{selected.instruction}</p>
            <div className="study-feedback-slot" role="status">
              {(pending || feedback) && <p className={`study-feedback${complete ? " is-success" : ""}`}>{pending ? "Checking move..." : feedback}</p>}
              {assistText && !pending && !complete && <p className="study-feedback">{assistText}</p>}
            </div>
            <div className="actions study-actions">
              {!complete && wrongCount >= SOLUTION_AFTER_WRONG && <button type="button" className="secondary-button" onClick={revealSolution} disabled={pending}>Show solution</button>}
              {complete && nextExercise && <button type="button" onClick={() => selectLesson(nextExercise)}>Next {singular.toLowerCase()} <UiIcon name="arrow" /></button>}
              <button type="button" className="secondary-button" onClick={() => selectLesson(selected)}><UiIcon name="refresh" /> Retry</button>
            </div>
          </div>
        </div>
      </>}
    </section>
  );
}
