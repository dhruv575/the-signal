import { describe, expect, test } from "bun:test";

import { chipsFor, filterPeople } from "../src/components/PeopleBrowser";
import type { PersonCard } from "../src/lib/types";

const P = (slug: string, kind: PersonCard["kind"], classYear: string | null): PersonCard => ({
  slug,
  name: slug,
  kind,
  classYear,
  department: null,
  position: null,
  photo: null,
  cutout: null,
});
const people = [P("a", "student", "2024"), P("b", "student", "2023"), P("c", "professor", null), P("d", "alumni", "2023")];

describe("Anti-Resume filters", () => {
  test("chips: everyone, professors, then class years newest first, with counts", () => {
    expect(chipsFor(people).map((c) => [c.value, c.count])).toEqual([
      ["all", 4],
      ["professors", 1],
      ["2024", 1],
      ["2023", 2],
    ]);
  });

  test("filters match their chip counts (R22: counts never disagree with the grid)", () => {
    for (const c of chipsFor(people)) expect(filterPeople(people, c.value).length).toBe(c.count!);
  });
});
