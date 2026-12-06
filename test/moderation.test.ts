import { describe, expect, test } from "bun:test";

import { screenConfession } from "../worker/src/moderation";

const refused = (s: string) => {
  const v = screenConfession(s);
  return v.ok ? null : v.message;
};
const flags = (s: string) => {
  const v = screenConfession(s);
  if (!v.ok) throw new Error(v.message);
  return v.flags;
};

describe("screenConfession", () => {
  test("passes an ordinary confession and tidies whitespace", () => {
    const v = screenConfession("  I still have my\n\nfreshman year library book.  ");
    expect(v).toEqual({ ok: true, body: "I still have my freshman year library book.", flags: [] });
  });
  test("refuses anything that would identify someone or spam", () => {
    for (const s of ["mail me at someone@upenn.edu", "call 215-555-0199", "follow @pennkid", "see myblog.com", "https://x.co/abc"])
      expect(refused(s)).not.toBeNull();
  });
  test("refuses too short, too long and non-text", () => {
    expect(refused("hi")).not.toBeNull();
    expect(refused("a".repeat(241))).not.toBeNull();
    expect(screenConfession(42).ok).toBe(false);
  });
  test("keeps numbers that aren't phone numbers", () => {
    expect(flags("I took 6 classes in 2024 and slept 4 hours a night")).toEqual([]);
  });
  test("flags strong language, full names and shouting for a closer read", () => {
    expect(flags("this semester is shit")).toContain("language");
    expect(flags("I think about Jane Doe every day")).toContain("names someone?");
    expect(flags("I NEVER WENT TO A SINGLE LECTURE")).toContain("all caps");
  });
  test("a capitalised sentence start isn't a name", () => {
    expect(flags("Penn is hard. Honestly I love it")).not.toContain("names someone?");
  });
});
