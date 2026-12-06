// A member's projects as small die-cut stickers on their card, each with its name hand-lettered underneath.
// A project with a page or site links there (external ones open a new tab); one without is just the sticker.
import Link from "next/link";
import type { CSSProperties } from "react";

import { isExternal } from "@/lib/site";
import type { ProjectBadge } from "@/lib/types";
import { VisuallyHidden } from "@/ui/primitives";
import { tiltFor } from "@/ui/zine";

import { BadgeArt } from "./Stickers";

export function ProjectBadges({ projects, name }: { projects: ProjectBadge[]; name: string }) {
  if (projects.length === 0) return null;
  return (
    <ul className="flex flex-wrap items-start gap-x-3 gap-y-2" aria-label={`Projects ${name} works on`}>
      {projects.map((p) => {
        const tilt = { "--tilt": `${tiltFor(`badge:${p.slug}`, 8)}deg` } as CSSProperties;
        const body = (
          <>
            <span className="sticker peel flex h-11 items-end" style={tilt}>
              <BadgeArt badge={p.badge} title={p.title} className="h-11 w-auto max-w-20" />
            </span>
            <span className="hand clamp-2 max-w-24 text-center text-15 leading-115 text-paper-ink">{p.title}</span>
          </>
        );
        const box = "peel-host flex min-h-tap min-w-tap flex-col items-center gap-1 pt-1";
        if (!p.href) {
          return (
            <li key={p.slug} className={box}>
              {body}
            </li>
          );
        }
        const ext = isExternal(p.href);
        return (
          <li key={p.slug}>
            <Link href={p.href} {...(ext ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={`press rounded-sm hover:text-pen ${box}`}>
              {body}
              {ext ? <VisuallyHidden>(opens in a new tab)</VisuallyHidden> : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
