// A project: cover, title, subtitle. Internal projects navigate in-app; external ones open a new tab.
import Link from "next/link";

import { isExternal } from "@/lib/site";
import type { Project } from "@/lib/types";
import { Img } from "@/ui/image";
import { Icon } from "@/ui/primitives";

export function ProjectCard({ p, lcp, showDescription }: { p: Project; lcp?: boolean; showDescription?: boolean }) {
  const ext = isExternal(p.href);
  return (
    <Link
      href={p.href}
      {...(ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="press group flex flex-col gap-3 rounded-lg focus-visible:outline-offset-4"
    >
      <div className="relative aspect-3/2 overflow-hidden rounded-lg outline -outline-offset-1 outline-image-outline">
        <Img src={p.cover} alt="" fallback={p.title} fill sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw" lcp={lcp} />
      </div>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-17 font-semibold tracking-n010 group-hover:underline group-hover:underline-offset-4">{p.title}</h3>
          <p className="text-15 text-muted">{p.subtitle}</p>
        </div>
        {ext ? <Icon name="arrow-up-right" className="mt-1 size-4 text-muted" /> : null}
      </div>
      {showDescription && p.description ? <p className="clamp-3 text-15 leading-150 text-muted-strong">{p.description}</p> : null}
      {ext ? <span className="sr-only">(opens in a new tab)</span> : null}
    </Link>
  );
}

export function ProjectGrid({ projects, showDescription, lcpFirst }: { projects: Project[]; showDescription?: boolean; lcpFirst?: boolean }) {
  return (
    <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((p, i) => (
        <li key={p.slug}>
          <ProjectCard p={p} showDescription={showDescription} lcp={lcpFirst && i === 0} />
        </li>
      ))}
    </ul>
  );
}
