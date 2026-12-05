// Counts the words of the deliverable drafts (the text between the first two
// lines that are exactly "---"). Markdown symbols are stripped; inline code and
// [PENDIENTE ...] markers count as words, so the number is conservative.
// Usage (PowerShell or bash): node docs/entregables/count-words.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const dir = dirname(fileURLToPath(import.meta.url));
const limits = {
  "descripcion.md": 500,
  "TESTING.md": 1000,
};

function body(text) {
  const lines = text.split(/\r?\n/);
  const marks = lines.reduce((acc, l, i) => (l.trim() === "---" ? [...acc, i] : acc), []);
  if (marks.length < 2) return text;
  return lines.slice(marks[0] + 1, marks[1]).join("\n");
}

export function countWords(text) {
  const cleaned = text
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/[*_#>`|]/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  return cleaned.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

let failed = false;
for (const [file, limit] of Object.entries(limits)) {
  const words = countWords(body(readFileSync(join(dir, file), "utf8")));
  const ok = words <= limit;
  if (!ok) failed = true;
  console.log(`${ok ? "OK " : "MAL"} ${file}: ${words} / ${limit} palabras`);
}
process.exit(failed ? 1 : 0);
