export type Student = {
  id: string;
  name: string;
  parts: string[];
  sortKey: string;
};

const EXACT = 3;
const PREFIX = 2;
const FIRST_PART_BONUS = 0.5;
const INITIALS = 1;

const normalize = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’]/g, "");

const toParts = (text: string): string[] =>
  normalize(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

const parseLine = (raw: string): { first: string; last: string } | null => {
  const line = raw
    .trim()
    .replace(/^"(.*)"$/, "$1")
    .replace(/\s+/g, " ")
    .trim();
  if (!line) return null;
  const comma = line.indexOf(",");
  if (comma >= 0) {
    return {
      first: line.slice(comma + 1).trim(),
      last: line.slice(0, comma).trim(),
    };
  }
  const space = line.lastIndexOf(" ");
  return space < 0
    ? { first: "", last: line }
    : { first: line.slice(0, space), last: line.slice(space + 1) };
};

export const parseRoster = (text: string): Student[] =>
  text
    .split(/\r?\n/)
    .map(parseLine)
    .filter((n): n is { first: string; last: string } => n !== null)
    .map(({ first, last }, i) => {
      const name = [first, last].filter(Boolean).join(" ");
      return {
        id: `s${i}`,
        name,
        parts: toParts(name),
        sortKey: `${normalize(last)} ${normalize(first)}`,
      };
    });

const tokenScore = (tokens: string[], parts: string[]): number | null => {
  const used = new Set<number>();
  let total = 0;
  for (const token of [...tokens].sort((a, b) => b.length - a.length)) {
    let best: { index: number; score: number } | null = null;
    parts.forEach((part, index) => {
      if (used.has(index) || !part.startsWith(token)) return;
      const score =
        (part === token ? EXACT : PREFIX) +
        (index === 0 ? FIRST_PART_BONUS : 0);
      if (!best || score > best.score) best = { index, score };
    });
    if (!best) return null;
    const { index, score } = best;
    used.add(index);
    total += score;
  }
  return total;
};

const initialsScore = (tokens: string[], parts: string[]): number | null => {
  const [token] = tokens;
  if (tokens.length !== 1 || !token || token.length < 2) return null;
  const firstLast = `${parts[0]?.[0] ?? ""}${parts.at(-1)?.[0] ?? ""}`;
  const all = parts.map((p) => p[0]).join("");
  return token === firstLast || token === all ? INITIALS : null;
};

export const findMatches = (query: string, students: Student[]): Student[] => {
  const tokens = toParts(query);
  if (tokens.length === 0) return [];
  return students
    .map((student) => ({
      student,
      score:
        tokenScore(tokens, student.parts) ??
        initialsScore(tokens, student.parts),
    }))
    .filter((m): m is { student: Student; score: number } => m.score !== null)
    .sort(
      (a, b) =>
        b.score - a.score || a.student.name.localeCompare(b.student.name),
    )
    .map((m) => m.student);
};
