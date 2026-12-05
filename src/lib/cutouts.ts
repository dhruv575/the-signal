// Everyone with a cutout (members first, then Anti-Resume people), for collages.
import type { CollagePerson } from "@/components/Collage";

import { getMembers, getPeople } from "./api";

export async function getCutouts(): Promise<CollagePerson[]> {
  const [members, people] = await Promise.all([getMembers(), getPeople()]);
  const seen = new Set<string>();
  const out: CollagePerson[] = [];
  const add = (slug: string, person: CollagePerson) => {
    if (seen.has(slug)) return;
    seen.add(slug);
    out.push(person);
  };
  for (const m of members) if (m.cutout) add(m.slug, { key: `m:${m.slug}`, name: m.name, cutout: m.cutout, href: "/team" });
  for (const p of people) if (p.cutout) add(p.slug, { key: `p:${p.slug}`, name: p.name, cutout: p.cutout, href: `/antiresume/${p.slug}` });
  return out;
}

/** A stable shuffle so the same visit always shows the same arrangement. */
export function arrange<T extends { key: string }>(items: T[], seed: string): T[] {
  const h = (s: string) => [...s].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  return [...items].sort((a, b) => h(seed + a.key) - h(seed + b.key));
}
