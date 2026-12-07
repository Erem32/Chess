// Finds move notation in explanatory text (e.g. Nf3, exd5, O-O, e8=Q, Qxf7#).
// Bare squares such as "e4" are left alone so plain directions stay readable.
const NOTATION = /(?<![\w-])(O-O-O|O-O|[KQRBN][a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?|[a-h]x[a-h][1-8](?:=[QRBN])?[+#]?|[a-h][18]=[QRBN][+#]?)(?![\w-])/g;

export const NOTATION_TIP = {
  term: "Notation",
  text: "The first letter is the piece (none means pawn), then the square it lands on.",
  anchor: "notation"
};

// Splits text into plain strings and { notation } parts.
export function splitNotation(text) {
  if (typeof text !== "string" || text === "") return [];
  const parts = [];
  let last = 0;
  for (const match of text.matchAll(NOTATION)) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push({ notation: match[0] });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
