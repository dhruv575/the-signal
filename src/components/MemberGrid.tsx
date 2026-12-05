// Members as index cards pinned to the desk: a taped snapshot (or the filler mark), the name in handwriting, the
// role highlighted, the class on a label-maker strip, then schools, projects, interests and public profile links.
import Link from "next/link";

import { SITE_IMAGES } from "@/lib/image";
import type { Member } from "@/lib/types";
import { Img } from "@/ui/image";
import { Icon, type IconName } from "@/ui/primitives";
import { Hand, Highlight, Label, Paper } from "@/ui/zine";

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
    <Paper as="li" seed={`card:${m.slug}`} stock="lined-plain" pad="md" tilt={1.8} className="h-full">
      <div className="flex h-full flex-col gap-3">
        <div className="flex items-start gap-4">
          <Paper seed={`snap:${m.slug}`} stock="white" pad="sm" tape="top" tilt={4} className="shrink-0">
            <span className="relative block size-20 overflow-hidden md:size-24">
              <Img src={m.photo ?? SITE_IMAGES.memberDefault} alt={m.photo ? m.name : ""} fallback={m.name} fill sizes="96px" />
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
          </div>
        </div>
        {m.projects.length > 0 ? (
          <p className="text-14 leading-150 text-paper-ink">
            <span className="font-medium">Works on</span> {m.projects.join(", ")}
          </p>
        ) : null}
        {m.interests.length > 0 ? (
          <p className="clamp-2">
            <Hand size="sm" tone="pen">
              into {m.interests.slice(0, 4).join(", ")}
            </Hand>
          </p>
        ) : null}
        {links.length > 0 ? (
          <ul className="-ml-2.5 mt-auto flex" aria-label={`${m.name}'s profiles`}>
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
    </Paper>
  );
}

export function MemberGrid({ members }: { members: Member[] }) {
  return (
    <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
      {members.map((m) => (
        <MemberCard key={m.slug} m={m} />
      ))}
    </ul>
  );
}
