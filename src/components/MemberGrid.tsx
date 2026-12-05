// The Signal's current members (About page): portrait or the filler mark, name, year and school, projects,
// interests, and their public profile links.
import Link from "next/link";

import { SITE_IMAGES } from "@/lib/image";
import type { Member } from "@/lib/types";
import { Img } from "@/ui/image";
import { Icon, type IconName, Sep } from "@/ui/primitives";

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
  return (
    <li className="flex flex-col gap-3">
      <div className="relative aspect-square overflow-hidden rounded-lg outline -outline-offset-1 outline-image-outline">
        <Img
          src={m.photo ?? SITE_IMAGES.memberDefault}
          alt={m.photo ? m.name : ""}
          fallback={m.name}
          fill
          sizes="(min-width: 1024px) 260px, (min-width: 640px) 30vw, 45vw"
        />
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-16 font-semibold">{m.name}</p>
        {m.position ? <p className="text-14 font-medium text-accent">{m.position}</p> : null}
        {m.active ? null : <p className="text-13 text-muted">Former member</p>}
        <p className="text-13 text-muted">
          {m.gradYear ? <span className="num">Class of {m.gradYear}</span> : null}
          {m.gradYear && m.pennSchools.length > 0 ? <Sep /> : null}
          {m.pennSchools.join(", ")}
        </p>
        {m.projects.length > 0 ? <p className="text-13 text-muted-strong">{m.projects.join(", ")}</p> : null}
        {m.interests.length > 0 ? <p className="clamp-2 text-13 text-muted">Into {m.interests.slice(0, 4).join(", ")}</p> : null}
        {links.length > 0 ? (
          <ul className="-ml-2.5 flex" aria-label={`${m.name}'s profiles`}>
            {links.map((l) => (
              <li key={l.icon}>
                <Link
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={l.label}
                  className="press flex size-tap items-center justify-center rounded-md text-muted hover:text-fg"
                >
                  <Icon name={l.icon} className="size-4" />
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </li>
  );
}

export function MemberGrid({ members }: { members: Member[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
      {members.map((m) => (
        <MemberCard key={m.slug} m={m} />
      ))}
    </ul>
  );
}
