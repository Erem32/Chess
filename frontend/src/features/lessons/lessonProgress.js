// Lesson progress is browser-local and separated by user, like puzzle progress.
const KEY_PREFIX = "lessons:progress:v1:user:";

function keyFor(userId) {
  return userId == null ? null : `${KEY_PREFIX}${String(userId)}`;
}

function ids(value) {
  return Array.isArray(value) ? [...new Set(value.filter((id) => typeof id === "string"))] : [];
}

export function loadLessonProgress(storage, userId) {
  const key = keyFor(userId);
  const empty = { userId: userId == null ? null : String(userId), completed: [], started: [] };
  if (!storage || !key) return empty;
  try {
    const value = JSON.parse(storage.getItem(key) ?? "{}");
    return { ...empty, completed: ids(value?.completed), started: ids(value?.started) };
  } catch {
    return empty;
  }
}

function save(storage, userId, progress) {
  const key = keyFor(userId);
  if (!storage || !key) return false;
  try {
    storage.setItem(key, JSON.stringify({ completed: progress.completed, started: progress.started }));
    return true;
  } catch {
    return false;
  }
}

export function markLessonStarted(storage, userId, lessonId) {
  const progress = loadLessonProgress(storage, userId);
  const next = { ...progress, started: ids([...progress.started, lessonId]) };
  save(storage, userId, next);
  return next;
}

export function markLessonCompleted(storage, userId, lessonId) {
  const progress = loadLessonProgress(storage, userId);
  const next = { ...progress, completed: ids([...progress.completed, lessonId]), started: ids([...progress.started, lessonId]) };
  save(storage, userId, next);
  return next;
}

// The first incomplete lesson is the start point; it is "in progress" once
// opened without being completed. The following incomplete lesson is "next".
export function lessonPlan(lessons, progress) {
  const completed = new Set(progress?.completed ?? []);
  const started = new Set(progress?.started ?? []);
  const incomplete = (lessons ?? []).filter((lesson) => !completed.has(lesson.id));
  const start = incomplete[0] ?? null;
  return {
    start,
    next: incomplete[1] ?? null,
    inProgress: Boolean(start && started.has(start.id)),
    doneCount: (lessons ?? []).filter((lesson) => completed.has(lesson.id)).length,
    statusFor(lessonId) {
      if (start?.id === lessonId) return "Start here";
      if (incomplete[1]?.id === lessonId) return "Next";
      return "";
    }
  };
}

export const LESSON_TOPIC_GROUPS = ["Basics", "Special moves", "Tactics"];

export function topicCounts(lessons) {
  return LESSON_TOPIC_GROUPS.map((group) => [group, (lessons ?? []).filter((lesson) => lesson.topic_group === group).length])
    .filter(([, count]) => count > 0);
}
