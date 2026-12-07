import { useEffect } from "react";
import { useLocation } from "react-router-dom";

import PageHeader from "../components/PageHeader.jsx";
import "./LessonsPage.css";

const ENTRIES = [
  {
    id: "pieces", title: "Pieces",
    body: [
      "Each side starts with eight pawns, two knights, two bishops, two rooks, a queen and a king.",
      "In notation the pieces are K (king), Q (queen), R (rook), B (bishop) and N (knight). Pawns have no letter."
    ]
  },
  {
    id: "notation", title: "Notation",
    body: [
      "A move is written as the piece letter followed by the square it lands on: Nf3 means a knight moves to f3, and e4 means a pawn moves to e4.",
      "An x shows a capture. For a pawn capture the starting file comes first: exd5 means the e-pawn captured on d5.",
      "+ marks check and # marks checkmate. In a move list, 5. is a White move and 5… is Black's reply."
    ]
  },
  {
    id: "check", title: "Check and checkmate",
    body: [
      "A king is in check when an enemy piece attacks it. The player must get out of check at once: move the king, block the attack or capture the attacker.",
      "Checkmate is a check with no way out, and it ends the game."
    ]
  },
  {
    id: "castling", title: "Castling",
    body: [
      "Castling moves the king two squares towards a rook, and that rook jumps to the other side of the king. It is written O-O on the king side and O-O-O on the queen side.",
      "It is allowed only if neither piece has moved, the squares between them are empty, and the king is not in check, does not pass through an attacked square and does not land in check."
    ]
  },
  {
    id: "en-passant", title: "En passant",
    body: [
      "When a pawn moves two squares and lands beside an enemy pawn, that enemy pawn may capture it as if it had moved only one square.",
      "The capture must be made on the very next move, or the chance is gone."
    ]
  },
  {
    id: "promotion", title: "Promotion",
    body: [
      "A pawn that reaches the last rank becomes a queen, rook, bishop or knight of the same colour. It is written with = and the new piece, for example e8=Q.",
      "Most players choose a queen; another piece can avoid stalemate or give an immediate check."
    ]
  }
];

export default function GlossaryPage() {
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [hash]);
  return <section className="study-page glossary-page guide-surface">
    <PageHeader eyebrow="HELP" title="Chess glossary" description="Short answers to the words and symbols used in lessons, games and reviews." />
    <nav className="glossary-index" aria-label="Glossary topics">{ENTRIES.map((entry) => <a key={entry.id} href={`#${entry.id}`}>{entry.title}</a>)}</nav>
    <div className="glossary-entries">
      {ENTRIES.map((entry) => <section key={entry.id} id={entry.id} className="panel glossary-entry" aria-labelledby={`${entry.id}-title`} tabIndex={-1}>
        <h2 id={`${entry.id}-title`}>{entry.title}</h2>
        {entry.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </section>)}
    </div>
  </section>;
}
