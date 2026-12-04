import { describe, expect, test } from "vitest";
import { findMatches, parseRoster, type Student } from "./match";

describe("parseRoster", () => {
  test.each([
    ["First Last", "Maria Garcia", "Maria Garcia"],
    ["Last, First", "Garcia, Maria", "Maria Garcia"],
    ["Last, First Middle", "Garcia, Maria Elena", "Maria Elena Garcia"],
    ["tab-separated cells", "Garcia\tMaria", "Garcia Maria"],
    ["extra whitespace", "  Maria   Garcia  ", "Maria Garcia"],
    ["quoted CSV cell", '"Garcia, Maria"', "Maria Garcia"],
  ])("%s", (_label, line, expected) => {
    expect(parseRoster(line).map((s) => s.name)).toEqual([expected]);
  });

  test("skips blank lines and gives each student a unique id", () => {
    const roster = parseRoster("Ann Lee\n\n  \nAnn Lee\nBo Kim\n");
    expect(roster.map((s) => s.name)).toEqual(["Ann Lee", "Ann Lee", "Bo Kim"]);
    expect(new Set(roster.map((s) => s.id)).size).toBe(3);
  });
});

const roster: Student[] = parseRoster(
  [
    "Maria Garcia",
    "Mario Gomez",
    "Marcus Lee",
    "Ann Lee",
    "José Ñúñez",
    "Mary-Kate O'Brien",
    "Sam Smith",
    "Samantha Jones",
    "Leeann Park",
    "Gabe Hill",
  ].join("\n"),
);

const names = (query: string): string[] =>
  findMatches(query, roster).map((s) => s.name);

describe("findMatches", () => {
  test.each([
    ["empty query matches nothing", "", []],
    ["whitespace query matches nothing", "   ", []],
    ["no match", "zzz", []],
    ["unique first-name prefix", "ann", ["Ann Lee"]],
    ["unique last-name prefix", "smi", ["Sam Smith"]],
    ["case-insensitive", "ANN", ["Ann Lee"]],
    ["accents ignored", "jose", ["José Ñúñez"]],
    ["accents ignored in last name", "nun", ["José Ñúñez"]],
    ["hyphen splits name parts", "kate", ["Mary-Kate O'Brien"]],
    ["apostrophe ignored", "obr", ["Mary-Kate O'Brien"]],
    ["two tokens narrow down", "mar g", ["Maria Garcia", "Mario Gomez"]],
    ["two tokens, unique", "mar ga", ["Maria Garcia"]],
    ["tokens in either order", "lee mar", ["Marcus Lee"]],
    ["one token cannot match two parts", "lee lee", []],
    ["initials as fallback", "mg", ["Maria Garcia", "Mario Gomez"]],
  ])("%s", (_label, query, expected) => {
    expect(names(query).sort()).toEqual([...expected].sort());
  });

  test.each([
    ["exact part beats prefix", "sam", ["Sam Smith", "Samantha Jones"]],
    [
      "exact last name beats first-name prefix",
      "lee",
      ["Ann Lee", "Marcus Lee", "Leeann Park"],
    ],
    [
      "first-name prefix beats last-name prefix",
      "ga",
      ["Gabe Hill", "Maria Garcia"],
    ],
    ["ties sort alphabetically", "mari", ["Maria Garcia", "Mario Gomez"]],
  ])("ranking: %s", (_label, query, expected) => {
    expect(names(query)).toEqual(expected);
  });
});
