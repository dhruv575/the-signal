// Members as cards pinned to the desk: a taped snapshot (or the filler mark) beside the name in handwriting, the role
// highlighted, the class and schools on label-maker strips and the public profile links; then project stickers and interests.
import Link from "next/link";

import { SITE_IMAGES } from "@/lib/image";
import type { Member } from "@/lib/types";
import { Img } from "@/ui/image";
import { Icon, type IconName } from "@/ui/primitives";
import { Hand, Highlight, Label, Paper } from "@/ui/zine";

import { ProjectBadges } from "./ProjectBadges";

function profileLinks(m: Member): { href: string; label: string; icon: IconName }[] {
  return [
    m.linkedin ? { href: m.linkedin, label: `${m.name} on LinkedIn`, icon: "linkedin" as const } : null,
    m.instagram ? { href: `https://www.instagram.com/${m.instagram}/`, label: `${m.name} on Instagram`, icon: "instagram" as const } : null,
    m.github ? { href: m.github, label: `${m.name} on GitHub`, icon: "github" as const } : null,
    m.website ? { href: m.website, label: `${m.name}'s website`, icon: "globe" as const } : null,
  ].filter((l) => l !== null);
}

export function MemberCard({ m }: { m: Member }) {
  const links = profileLinks(m);
  const role = m.position && m.position !== "Member" ? m.position : null;
  return (
    <Paper as="li" seed={`card:${m.slug}`} stock="white" pad="md" tilt={1.8} className="mb-8 break-inside-avoid">
      <div className="flex flex-col gap-3">
        <div className="flex items-start gap-4">
          <Paper seed={`snap:${m.slug}`} stock="white" pad="sm" tape="top" tilt={4} className="shrink-0">
            <span className="relative block size-24 overflow-hidden md:size-28">
              <Img src={m.photo ?? SITE_IMAGES.memberDefault} alt={m.photo ? m.name : ""} fallback={m.name} fill sizes="112px" />
            </span>
          </Paper>
          <div className="flex min-w-0 flex-col items-start gap-1.5 pt-1">
            <Hand as="h3" size="lg" bold tone="ink">
              {m.name}
            </Hand>
            {role ? (
              <span className="text-15 font-medium text-paper-ink">
                <Highlight>{role}</Highlight>
              </span>
            ) : null}
            {m.gradYear || m.pennSchools.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {m.gradYear ? <Label seed={m.slug}>Class of {m.gradYear}</Label> : null}
                {m.pennSchools.map((school) => (
                  <Label key={school} seed={`${m.slug}:${school}`}>
                    {school}
                  </Label>
                ))}
              </div>
            ) : null}
            {links.length > 0 ? (
              <ul className="-mt-1 -ml-2.5 flex" aria-label={`${m.name}'s profiles`}>
                {links.map((l) => (
                  <li key={l.icon}>
                    <Link
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={l.label}
                      className="press flex size-tap items-center justify-center rounded-sm text-paper-ink hover:text-pen"
                    >
                      <Icon name={l.icon} className="size-4" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
        <ProjectBadges projects={m.projects} name={m.name} />
        {m.interests.length > 0 ? (
          <p className="clamp-2">
            <Hand size="sm" tone="pen">
              into {m.interests.slice(0, 4).join(", ")}
            </Hand>
          </p>
        ) : null}
      </div>
    </Paper>
  );
}

export function MemberGrid({ members }: { members: Member[] }) {
  return (
    // Masonry: three columns, no rows; each card is as tall as what it holds (CSS columns fill top to bottom).
    <ul className="gap-6 sm:columns-2 lg:columns-3">
      {members.map((m) => (
        <MemberCard key={m.slug} m={m} />
      ))}
    </ul>
  );
}
