// People cut out of their photos and pasted in an overlapping row, each with a handwritten name, like the
// "From the humans" spread in Humans of Penn. Heights, tilts and overlaps are seeded per person.
import Link from "next/link";
import type { CSSProperties } from "react";

import type { ImageRef } from "@/lib/types";
import { Img } from "@/ui/image";
import { cx } from "@/ui/primitives";
import { Hand, seeded, tiltFor } from "@/ui/zine";

export interface CollagePerson {
  key: string;
  name: string;
  cutout: ImageRef;
  href?: string;
}

const HEIGHTS = ["h-44 md:h-60", "h-48 md:h-64", "h-40 md:h-56", "h-52 md:h-72"] as const;

export function Collage({
  people,
  tone = "desk",
  phoneMax = 4,
  wrap,
  names = true,
  className,
}: {
  people: CollagePerson[];
  tone?: "desk" | "cover";
  /** How many fit across a phone; the rest show from md up. */
  phoneMax?: number;
  /** Wrap into rows (a whole wall of people) instead of one overlapping line. */
  wrap?: boolean;
  /** Handwritten first names under each person; off for a packed crowd. */
  names?: boolean;
  className?: string;
}) {
  return (
    <ul className={cx("collage flex items-end justify-center", wrap && "flex-wrap gap-y-6", !names && "collage-tight", className)}>
      {people.map((p, i) => {
        const r = seeded(`collage:${p.key}`);
        const h = HEIGHTS[Math.floor(r() * HEIGHTS.length)]!;
        const vars = {
          "--tilt": `${tiltFor(p.key, 4)}deg`,
          "--in-x": `${Math.round((r() - 0.5) * 40)}px`,
          "--in-y": "36px",
          "--z": i % 2 ? 2 : 1,
        } as CSSProperties;
        const body = (
          <>
            <span className={cx("relative block w-28 md:w-40", h)}>
              <Img src={p.cutout} alt="" cutout fill sizes="(min-width: 768px) 160px, 112px" />
            </span>
            {names ? (
              <Hand size="sm" bold tone={tone === "cover" ? "cover" : "ink"} className="collage-name">
                {p.name.split(" ")[0]}
              </Hand>
            ) : null}
          </>
        );
        return (
          <li key={p.key} style={vars} className={cx("collage-item tilt cut-in", !wrap && i >= phoneMax && "max-md:hidden")}>
            {p.href ? (
              <Link href={p.href} aria-label={p.name} className="press flex flex-col items-center">
                {body}
              </Link>
            ) : (
              <span className="flex flex-col items-center">{body}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
