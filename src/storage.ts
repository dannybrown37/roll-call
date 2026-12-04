import { emptySession, type Session } from "./session";

export type ClassRoll = {
  id: string;
  name: string;
  roster: string;
  date: string;
  session: Session;
};

export type State = { classes: ClassRoll[]; activeId: string | null };

const KEY = "roll-call:v1";

export const today = (): string => new Date().toLocaleDateString("en-CA");

const isClassRoll = (value: unknown): value is ClassRoll => {
  if (typeof value !== "object" || value === null) return false;
  const c = value as Record<string, unknown>;
  const session = c.session as Record<string, unknown> | undefined;
  return (
    typeof c.id === "string" &&
    typeof c.name === "string" &&
    typeof c.roster === "string" &&
    typeof c.date === "string" &&
    Array.isArray(session?.seen) &&
    session.seen.every((s) => typeof s === "string")
  );
};

export const load = (): State => {
  const empty: State = { classes: [], activeId: null };
  const raw = localStorage.getItem(KEY);
  if (!raw) return empty;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error: unknown) {
    if (error instanceof SyntaxError) return empty;
    throw error;
  }
  const data = parsed as Partial<State> | null;
  const classes = Array.isArray(data?.classes)
    ? data.classes
        .filter(isClassRoll)
        .map((c) =>
          c.date === today()
            ? c
            : { ...c, date: today(), session: emptySession() },
        )
    : [];
  const activeId = classes.some((c) => c.id === data?.activeId)
    ? (data?.activeId ?? null)
    : (classes[0]?.id ?? null);
  return { classes, activeId };
};

export const save = (state: State): void => {
  localStorage.setItem(KEY, JSON.stringify(state));
};
