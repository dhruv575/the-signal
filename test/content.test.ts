// Integrity of content/*.json, the source of truth seeded into D1.
import { describe, expect, test } from "bun:test";

import members from "../content/members.json";
import people from "../content/people.json";
import projects from "../content/projects.json";
import { SECTIONS } from "../src/lib/types";

describe("content", () => {
  test("person slugs are unique and URL-safe", () => {
    const slugs = people.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  test("no private submission emails are stored (seo S17)", () => {
    for (const p of people) expect(Object.keys(p)).not.toContain("email");
  });

  test("members carry no contact or payment details, only public profile links", () => {
    const allowed = [
      "slug",
      "name",
      "gradYear",
      "signalClass",
      "pennSchools",
      "projects",
      "interests",
      "linkedin",
      "website",
      "instagram",
      "github",
      "position",
      "photo",
      "cutout",
      "active",
    ];
    for (const m of members) {
      expect(Object.keys(m).filter((k) => !allowed.includes(k))).toEqual([]);
      if (m.linkedin) expect(m.linkedin).toMatch(/^https:\/\/www\.linkedin\.com\/in\/[^/?#]+\/?$/);
      if (m.instagram) expect(m.instagram).toMatch(/^[a-z0-9._]+$/);
    }
    const slugs = members.map((m) => m.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  test("published people have a name and only known sections", () => {
    for (const p of people.filter((x) => x.published)) {
      expect(p.name.length).toBeGreaterThan(0);
      for (const s of p.sections) expect(Object.keys(SECTIONS)).toContain(s.key);
    }
  });

  test("images are R2 keys, never third-party URLs", () => {
    const refs = [...people.map((p) => p.photo), ...members.map((m) => m.photo), ...projects.map((p) => p.cover)].filter((r): r is string => !!r);
    for (const r of refs) expect(r).not.toMatch(/^https?:/);
  });

  test("project links are internal paths or https URLs", () => {
    for (const p of projects) expect(p.href).toMatch(/^(\/[a-z0-9-]+|https:\/\/)/);
  });
});
