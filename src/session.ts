import type { Student } from "./match";

export type Session = { seen: string[] };

export const emptySession = (): Session => ({ seen: [] });

export const mark = (session: Session, id: string): Session =>
  session.seen.includes(id) ? session : { seen: [...session.seen, id] };

export const toggle = (session: Session, id: string): Session =>
  session.seen.includes(id)
    ? { seen: session.seen.filter((s) => s !== id) }
    : mark(session, id);

export const undo = (session: Session): Session => ({
  seen: session.seen.slice(0, -1),
});

export const unseenFirst = (
  matches: Student[],
  session: Session,
): Student[] => [
  ...matches.filter((s) => !session.seen.includes(s.id)),
  ...matches.filter((s) => session.seen.includes(s.id)),
];

export const absentees = (roster: Student[], session: Session): Student[] =>
  roster
    .filter((s) => !session.seen.includes(s.id))
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey));
