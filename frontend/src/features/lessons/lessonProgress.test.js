import assert from "node:assert/strict";
import test from "node:test";
import { lessonPlan, loadLessonProgress, markLessonCompleted, markLessonStarted, topicCounts } from "./lessonProgress.js";

function memoryStorage() {
  const data = new Map();
  return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)) };
}

const lessons = [
  { id: "a", topic_group: "Basics" }, { id: "b", topic_group: "Basics" },
  { id: "c", topic_group: "Special moves" }, { id: "d", topic_group: "Tactics" }
];

test("lesson progress is stored per user and tolerates invalid data", () => {
  const storage = memoryStorage();
  markLessonStarted(storage, 1, "a");
  markLessonCompleted(storage, 1, "b");
  assert.deepEqual(loadLessonProgress(storage, 1), { userId: "1", completed: ["b"], started: ["a", "b"] });
  assert.deepEqual(loadLessonProgress(storage, 2).completed, []);
  storage.data.set("lessons:progress:v1:user:3", "not json");
  assert.deepEqual(loadLessonProgress(storage, 3).completed, []);
  assert.deepEqual(loadLessonProgress(null, 1).completed, []);
});

test("the start point and next marker follow progress", () => {
  let plan = lessonPlan(lessons, { completed: [], started: [] });
  assert.equal(plan.start.id, "a");
  assert.equal(plan.inProgress, false);
  assert.deepEqual(lessons.map((lesson) => plan.statusFor(lesson.id)), ["Start here", "Next", "", ""]);

  plan = lessonPlan(lessons, { completed: ["a"], started: ["a", "b"] });
  assert.equal(plan.start.id, "b");
  assert.equal(plan.inProgress, true);
  assert.equal(plan.doneCount, 1);
  assert.deepEqual(lessons.map((lesson) => plan.statusFor(lesson.id)), ["", "Start here", "Next", ""]);

  plan = lessonPlan(lessons, { completed: ["a", "b", "c", "d"], started: [] });
  assert.equal(plan.start, null);
  assert.equal(plan.doneCount, 4);
});

test("topic counts are derived from lesson data", () => {
  assert.deepEqual(topicCounts(lessons), [["Basics", 2], ["Special moves", 1], ["Tactics", 1]]);
  assert.deepEqual(topicCounts([{ id: "x" }]), []);
});
