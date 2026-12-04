import "./style.css";
import { findMatches, parseRoster, type Student } from "./match";
import {
  absentees,
  emptySession,
  mark,
  toggle,
  undo,
  unseenFirst,
} from "./session";
import { type ClassRoll, load, save, today } from "./storage";

type View = "roll" | "absent" | "classes";

const MAX_MATCHES = 9;

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new TypeError(`Missing #${id}`);
  return el as T;
};

const ui = {
  picker: $<HTMLSelectElement>("class-picker"),
  manage: $<HTMLButtonElement>("manage"),
  views: {
    roll: $("view-roll"),
    absent: $("view-absent"),
    classes: $("view-classes"),
  },
  q: $<HTMLInputElement>("q"),
  status: $("status"),
  matches: $<HTMLOListElement>("matches"),
  count: $("count"),
  undo: $<HTMLButtonElement>("undo"),
  finish: $<HTMLButtonElement>("finish"),
  roster: $<HTMLUListElement>("roster"),
  absentTitle: $("absent-title"),
  absentList: $<HTMLUListElement>("absent-list"),
  copy: $<HTMLButtonElement>("copy"),
  back: $<HTMLButtonElement>("back"),
  reset: $<HTMLButtonElement>("reset"),
  classList: $<HTMLUListElement>("class-list"),
  form: $<HTMLFormElement>("class-form"),
  formTitle: $("form-title"),
  className: $<HTMLInputElement>("class-name"),
  classRoster: $<HTMLTextAreaElement>("class-roster"),
  cancelEdit: $<HTMLButtonElement>("cancel-edit"),
};

let state = load();
let view: View = state.activeId ? "roll" : "classes";
let editingId: string | null = null;
let matches: Student[] = [];

const active = (): ClassRoll | undefined =>
  state.classes.find((c) => c.id === state.activeId);

const students = (): Student[] => parseRoster(active()?.roster ?? "");

const updateActive = (change: (c: ClassRoll) => ClassRoll): void => {
  state = {
    ...state,
    classes: state.classes.map((c) =>
      c.id === state.activeId ? change(c) : c,
    ),
  };
  save(state);
};

const li = (text: string, className?: string): HTMLLIElement => {
  const item = document.createElement("li");
  item.textContent = text;
  if (className) item.className = className;
  return item;
};

const button = (
  text: string,
  onClick: () => void,
  className?: string,
): HTMLButtonElement => {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  if (className) b.className = className;
  b.addEventListener("click", onClick);
  return b;
};

const say = (text: string, tone: "ok" | "warn"): void => {
  ui.status.textContent = text;
  ui.status.dataset.tone = tone;
};

const markStudent = (student: Student): void => {
  const seen = active()?.session.seen ?? [];
  if (seen.includes(student.id)) {
    say(`Already marked: ${student.name}`, "warn");
  } else {
    updateActive((c) => ({ ...c, session: mark(c.session, student.id) }));
    say(`✓ ${student.name}`, "ok");
  }
  ui.q.value = "";
  matches = [];
  render();
  ui.q.focus();
};

const renderPicker = (): void => {
  ui.picker.replaceChildren(
    ...state.classes.map(
      (c) => new Option(c.name, c.id, false, c.id === state.activeId),
    ),
  );
  ui.picker.hidden = state.classes.length === 0;
};

const renderRoll = (): void => {
  const roster = students();
  const seen = new Set(active()?.session.seen ?? []);
  ui.count.textContent = `${seen.size} / ${roster.length}`;
  ui.undo.disabled = seen.size === 0;

  ui.matches.replaceChildren(
    ...matches.slice(0, MAX_MATCHES).map((s, i) => {
      const item = document.createElement("li");
      const b = button(`${i + 1}  ${s.name}`, () => markStudent(s), "match");
      if (i === 0) b.classList.add("top");
      if (seen.has(s.id)) b.classList.add("seen");
      item.append(b);
      return item;
    }),
  );
  if (ui.q.value.trim() && matches.length === 0) say("No match", "warn");

  ui.roster.replaceChildren(
    ...[...roster]
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
      .map((s) => {
        const item = document.createElement("li");
        const b = button(s.name, () => {
          updateActive((c) => ({ ...c, session: toggle(c.session, s.id) }));
          render();
        });
        b.setAttribute("aria-pressed", String(seen.has(s.id)));
        item.append(b);
        return item;
      }),
  );
};

const renderAbsent = (): void => {
  const c = active();
  const missing = c ? absentees(students(), c.session) : [];
  ui.absentTitle.textContent = `Absent: ${missing.length}`;
  ui.absentList.replaceChildren(
    ...(missing.length
      ? missing.map((s) => li(s.name))
      : [li("Everyone is here.", "muted")]),
  );
  ui.copy.disabled = missing.length === 0;
  ui.copy.textContent = "Copy list";
};

const renderClasses = (): void => {
  ui.classList.replaceChildren(
    ...state.classes.map((c) => {
      const item = document.createElement("li");
      item.className = "class-row";
      const label = document.createElement("span");
      label.textContent = `${c.name} · ${parseRoster(c.roster).length} students`;
      item.append(
        label,
        button("Edit", () => startEdit(c)),
        button(
          "Delete",
          () => {
            if (!confirm(`Delete ${c.name}?`)) return;
            state = {
              classes: state.classes.filter((x) => x.id !== c.id),
              activeId: state.activeId === c.id ? null : state.activeId,
            };
            state.activeId ??= state.classes[0]?.id ?? null;
            save(state);
            render();
          },
          "danger",
        ),
      );
      return item;
    }),
  );
  ui.manage.textContent =
    view === "classes" && state.activeId ? "Back to roll" : "Classes";
};

const render = (): void => {
  for (const [name, el] of Object.entries(ui.views)) el.hidden = name !== view;
  renderPicker();
  if (view === "roll") renderRoll();
  if (view === "absent") renderAbsent();
  if (view === "classes") renderClasses();
};

const show = (next: View): void => {
  view = next;
  render();
  if (next === "roll") ui.q.focus();
};

const startEdit = (c: ClassRoll | null): void => {
  editingId = c?.id ?? null;
  ui.formTitle.textContent = c ? `Edit ${c.name}` : "Add a class";
  ui.className.value = c?.name ?? "";
  ui.classRoster.value = c?.roster ?? "";
  ui.cancelEdit.hidden = !c;
  if (c) ui.className.focus();
};

ui.q.addEventListener("input", () => {
  matches = unseenFirst(
    findMatches(ui.q.value, students()),
    active()?.session ?? emptySession(),
  );
  ui.status.textContent = "";
  render();
});

ui.q.addEventListener("keydown", (e) => {
  const digit = Number.parseInt(e.key, 10);
  const top = matches[0];
  if (e.key === "Enter" && top) {
    e.preventDefault();
    markStudent(top);
  } else if (digit >= 1 && digit <= MAX_MATCHES && matches[digit - 1]) {
    e.preventDefault();
    const pick = matches[digit - 1];
    if (pick) markStudent(pick);
  } else if (e.key === "Escape") {
    ui.q.value = "";
    matches = [];
    ui.status.textContent = "";
    render();
  }
});

const undoLast = (): void => {
  const c = active();
  const lastId = c?.session.seen.at(-1);
  if (!c || !lastId) return;
  const name = students().find((s) => s.id === lastId)?.name ?? "";
  updateActive((x) => ({ ...x, session: undo(x.session) }));
  say(`Undid ${name}`, "warn");
  render();
  ui.q.focus();
};

document.addEventListener("keydown", (e) => {
  if (view === "roll" && (e.ctrlKey || e.metaKey) && e.key === "z") {
    e.preventDefault();
    undoLast();
  }
});

ui.undo.addEventListener("click", undoLast);
ui.finish.addEventListener("click", () => show("absent"));
ui.back.addEventListener("click", () => show("roll"));
ui.reset.addEventListener("click", () => {
  if (!confirm("Clear today's marks and start over?")) return;
  updateActive((c) => ({ ...c, date: today(), session: emptySession() }));
  ui.status.textContent = "";
  show("roll");
});

ui.copy.addEventListener("click", () => {
  const c = active();
  if (!c) return;
  const text = absentees(students(), c.session)
    .map((s) => s.name)
    .join("\n");
  navigator.clipboard.writeText(text).then(
    () => {
      ui.copy.textContent = "Copied";
    },
    () => {
      ui.copy.textContent = "Copy failed";
    },
  );
});

ui.picker.addEventListener("change", () => {
  state = { ...state, activeId: ui.picker.value };
  save(state);
  matches = [];
  ui.q.value = "";
  ui.status.textContent = "";
  show("roll");
});

ui.manage.addEventListener("click", () => {
  if (view === "classes" && state.activeId) {
    show("roll");
  } else {
    startEdit(null);
    show("classes");
  }
});

ui.cancelEdit.addEventListener("click", () => startEdit(null));

ui.form.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = ui.className.value.trim();
  const roster = ui.classRoster.value;
  if (!name || parseRoster(roster).length === 0) return;
  if (editingId) {
    const id = editingId;
    state = {
      ...state,
      classes: state.classes.map((c) =>
        c.id === id
          ? {
              ...c,
              name,
              roster,
              session: c.roster === roster ? c.session : emptySession(),
            }
          : c,
      ),
    };
  } else {
    const id = crypto.randomUUID();
    state = {
      classes: [
        ...state.classes,
        { id, name, roster, date: today(), session: emptySession() },
      ],
      activeId: id,
    };
  }
  save(state);
  startEdit(null);
  show("roll");
});

render();
if (view === "roll") ui.q.focus();
