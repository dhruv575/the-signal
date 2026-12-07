// A project as a taped polaroid: the cover, a handwritten title on the white border, and the subtitle in the body font
// underneath. Internal projects navigate in-app; external ones open a new tab.
import Link from "next/link";
import { ViewTransition } from "react";

import { BadgeArt } from "@/components/Stickers";
import { isExternal } from "@/lib/site";
import { PAPER_IN, projectSheet } from "@/lib/transitions";
import type { Project } from "@/lib/types";
import { Img } from "@/ui/image";
import { Icon } from "@/ui/primitives";
import { Hand, Paper } from "@/ui/zine";

export function ProjectCard({ p, lcp, showDescription }: { p: Project; lcp?: boolean; showDescription?: boolean }) {
  const ext = isExternal(p.href);
  const body = (
    <>
      <div className="relative aspect-4/3 overflow-hidden">
        {p.cover ? (
          <Img src={p.cover} alt="" fallback={p.title} fill sizes="(min-width: 1024px) 340px, (min-width: 640px) 48vw, 92vw" lcp={lcp} />
        ) : (
          // No photo yet: the project's sticker, stuck on a sheet of kraft paper.
          <div aria-hidden className="flex size-full items-center justify-center bg-kraft">
            <BadgeArt badge={p.badge} title={p.title} className="h-24 w-auto -rotate-3" />
          </div>
        )}
      </div>
      <div className="flex items-start justify-between gap-3 px-1 pb-1">
        <div className="min-w-0">
          <Hand as="h3" size="lg" bold tone="ink" hoverLine={Boolean(p.href)}>
            {p.title}
          </Hand>
          <p className="text-14 leading-130 text-paper-muted">{p.subtitle}</p>
        </div>
        {ext ? <Icon name="arrow-up-right" className="mt-2 size-4 text-paper-muted" /> : null}
      </div>
      {showDescription && p.description ? <p className="clamp-3 px-1 pb-1 text-15 leading-150 text-paper-ink">{p.description}</p> : null}
      {ext ? <span className="sr-only">(opens in a new tab)</span> : null}
    </>
  );
  const card = (
    <Paper seed={p.slug} stock="white" pad="sm" tape="top" tilt={2.4} className="h-full">
      {p.href ? (
        <Link
          href={p.href}
          {...(ext ? { target: "_blank", rel: "noopener noreferrer" } : { transitionTypes: PAPER_IN })}
          className="press group flex flex-col gap-3 focus-visible:outline-offset-4"
        >
          {body}
        </Link>
      ) : (
        // A project with no page or link yet: the same card, not a link.
        <div className="flex flex-col gap-3">{body}</div>
      )}
    </Paper>
  );
  // Only projects with a page here travel: the card becomes that page's title (PageHeader).
  return p.href && !ext ? (
    <ViewTransition name={projectSheet(p.title)} share="sheet" default="none">
      {card}
    </ViewTransition>
  ) : (
    card
  );
}

export function ProjectGrid({ projects, showDescription, lcpFirst }: { projects: Project[]; showDescription?: boolean; lcpFirst?: boolean }) {
  return (
    <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((p, i) => (
        <li key={p.slug}>
          <ProjectCard p={p} showDescription={showDescription} lcp={lcpFirst && i === 0} />
        </li>
      ))}
    </ul>
  );
}
