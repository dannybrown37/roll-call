import { describe, expect, test } from "vitest";
import { parseRoster } from "./match";
import {
  absentees,
  emptySession,
  mark,
  toggle,
  undo,
  unseenFirst,
} from "./session";

describe("session", () => {
  test.each([
    ["mark adds once", () => mark(mark(emptySession(), "a"), "a"), ["a"]],
    [
      "mark keeps card order",
      () => mark(mark(emptySession(), "b"), "a"),
      ["b", "a"],
    ],
    ["toggle marks", () => toggle(emptySession(), "a"), ["a"]],
    ["toggle unmarks", () => toggle(mark(emptySession(), "a"), "a"), []],
    [
      "undo removes last card",
      () => undo(mark(mark(emptySession(), "a"), "b")),
      ["a"],
    ],
    ["undo on empty is a no-op", () => undo(emptySession()), []],
  ])("%s", (_label, run, expected) => {
    expect(run().seen).toEqual(expected);
  });

  test("unseenFirst keeps match order but moves marked students last", () => {
    const roster = parseRoster("A One\nB Two\nC Three\nD Four");
    const [a, b, c, d] = roster;
    const session = mark(mark(emptySession(), a?.id ?? ""), c?.id ?? "");
    expect(unseenFirst(roster, session)).toEqual([b, d, a, c]);
  });

  test("absentees are the unseen students, sorted by last name", () => {
    const roster = parseRoster("Zoe Adams\nAmy Young\nGarcia, Maria\nBo Kim");
    const [zoe, , , bo] = roster;
    const session = mark(mark(emptySession(), zoe?.id ?? ""), bo?.id ?? "");
    expect(absentees(roster, session).map((s) => s.name)).toEqual([
      "Maria Garcia",
      "Amy Young",
    ]);
  });
});
