// One Anti-Resume entry in the grid: portrait, name, class or position. The whole card navigates (ui U20).
import Link from "next/link";

import type { PersonCard as Card } from "@/lib/types";
import { Img } from "@/ui/image";

export function personLine(p: Pick<Card, "kind" | "classYear" | "department" | "position">): string {
  if (p.kind === "professor") return [p.position, p.department].filter(Boolean).join(", ") || "Professor";
  return p.classYear ? `Class of ${p.classYear}` : p.kind === "alumni" ? "Alum" : "Student";
}

export function PersonCard({ p }: { p: Card }) {
  return (
    <Link href={`/antiresume/${p.slug}`} className="press group flex flex-col gap-2.5 rounded-lg focus-visible:outline-offset-4">
      <div className="relative aspect-4/5 overflow-hidden rounded-lg outline -outline-offset-1 outline-image-outline">
        <Img src={p.photo} alt="" fallback={p.name} fill sizes="(min-width: 1024px) 220px, (min-width: 640px) 30vw, 45vw" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-15 font-semibold group-hover:underline group-hover:underline-offset-4">{p.name}</p>
        <p className="truncate text-13 text-muted">{personLine(p)}</p>
      </div>
    </Link>
  );
}

export function PersonGrid({ people }: { people: Card[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
      {people.map((p) => (
        <li key={p.slug} data-filter={p.kind === "professor" ? "professors" : (p.classYear ?? "")}>
          <PersonCard p={p} />
        </li>
      ))}
    </ul>
  );
}
