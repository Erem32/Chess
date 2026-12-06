import { useState } from "react";

// MOCK(redesign:puzzle-levels): replace with agreed real difficulty rules.
const examples = [
  { id: "sample-a", title: "Sample position A", level: "Beginner" },
  { id: "sample-b", title: "Sample position B", level: "Intermediate" },
  { id: "sample-c", title: "Sample position C", level: "Advanced" }
];

export default function PuzzleLevelPreview() {
  const [level, setLevel] = useState("All levels");
  const visible = examples.filter((item) => level === "All levels" || item.level === level);
  return <section className="study-page">
    <h1>Puzzle difficulty preview</h1>
    <p role="status">Preview — not implemented. These are sample positions, not real puzzles or ratings.</p>
    <label>Level: <select value={level} onChange={(event) => setLevel(event.target.value)}>
      {["All levels", "Beginner", "Intermediate", "Advanced"].map((item) => <option key={item}>{item}</option>)}
    </select></label>
    <ul>{visible.map((item) => <li key={item.id}>{item.title} — {item.level}</li>)}</ul>
  </section>;
}
