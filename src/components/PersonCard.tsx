// One Anti-Resume entry in the grid: a polaroid with the portrait, the name in handwriting and the class typed
// underneath. The whole card navigates (ui U20).
import Link from "next/link";

import type { PersonCard as Card } from "@/lib/types";
import { Img } from "@/ui/image";
import { Hand, Paper } from "@/ui/zine";

export function personLine(p: Pick<Card, "kind" | "classYear" | "department" | "position">): string {
  if (p.kind === "professor") return [p.position, p.department].filter(Boolean).join(", ") || "Professor";
  return p.classYear ? `Class of ${p.classYear}` : p.kind === "alumni" ? "Alum" : "Student";
}

export function PersonCard({ p }: { p: Card }) {
  return (
    <Paper seed={p.slug} stock="white" pad="sm" tilt={2.6} cutIn className="h-full">
      <Link href={`/antiresume/${p.slug}`} className="press group flex flex-col gap-2 focus-visible:outline-offset-4">
        <div className="relative aspect-4/5 overflow-hidden">
          <Img src={p.photo} alt="" fallback={p.name} fill sizes="(min-width: 1024px) 200px, (min-width: 640px) 30vw, 45vw" />
        </div>
        <div className="min-w-0 px-0.5">
          <p className="truncate">
            <Hand size="md" bold tone="ink" hoverLine>
              {p.name}
            </Hand>
          </p>
          <p className="type truncate text-12 text-paper-muted">{personLine(p)}</p>
        </div>
      </Link>
    </Paper>
  );
}

export function PersonGrid({ people }: { people: Card[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
      {people.map((p) => (
        <li key={p.slug} data-filter={p.kind === "professor" ? "professors" : (p.classYear ?? "")}>
          <PersonCard p={p} />
        </li>
      ))}
    </ul>
  );
}
