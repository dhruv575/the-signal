// A project's page media (ProjectMedia in lib/types): videos as taped screens, photos as a scatter of prints,
// Instagram posts as cards that open instagram.com (no Instagram script on this site).
import Link from "next/link";

import { parseEmbed } from "@/lib/embeds";
import { imageUrl } from "@/lib/image";
import type { ProjectMedia as Media } from "@/lib/types";
import { Img } from "@/ui/image";
import { Icon } from "@/ui/primitives";
import { Hand, Paper } from "@/ui/zine";

import { YouTubeFacade } from "./VideoFacade";

type Of<K extends Media["kind"]> = Extract<Media, { kind: K }>;

export function ProjectVideos({ items, seed }: { items: (Of<"youtube"> | Of<"video">)[]; seed: string }) {
  return (
    <ul className="flex flex-col gap-12">
      {items.map((v, i) => (
        <li key={v.kind === "youtube" ? v.id : v.src}>
          <Paper seed={`${seed}:video:${i}`} stock="white" pad="sm" tape="top" tilt={1.2}>
            <div className="flex flex-col gap-2">
              {v.kind === "youtube" ? (
                <YouTubeFacade id={v.id} title={v.title} />
              ) : (
                // oxlint-disable-next-line jsx-a11y/media-has-caption -- archival club footage with no caption files; the title names it
                <video
                  controls
                  preload="none"
                  playsInline
                  poster={imageUrl(v.poster) ?? undefined}
                  className="aspect-video w-full bg-paper-ink"
                  aria-label={v.title}
                >
                  <source src={imageUrl(v.src) ?? undefined} />
                </video>
              )}
              <p className="px-1">
                <Hand size="md" tone="ink">
                  {v.title}
                </Hand>
              </p>
            </div>
          </Paper>
        </li>
      ))}
    </ul>
  );
}

export function ProjectPhotos({ items, seed }: { items: Of<"photo">[]; seed: string }) {
  return (
    <ul className="columns-2 gap-4 md:columns-3 md:gap-6">
      {items.map((p, i) => (
        <li key={p.src} className="mb-6 break-inside-avoid">
          <Paper seed={`${seed}:photo:${i}`} stock="white" pad="sm" tilt={2.6} tape={i % 3 === 0 ? "top" : "none"}>
            <Img src={p.src} alt={p.alt} width={p.width} height={p.height} sizes="(min-width: 768px) 360px, 46vw" className="h-auto w-full" />
          </Paper>
        </li>
      ))}
    </ul>
  );
}

function instagramPreview(post: Of<"instagram">) {
  if (post.image) return post.image;
  const embed = parseEmbed(post.url);
  return embed?.provider === "instagram" ? `https://www.instagram.com/p/${embed.id.split("/")[1]}/media/?size=l` : null;
}

export function ProjectInstagram({ items, seed }: { items: Of<"instagram">[]; seed: string }) {
  return (
    <ul className="grid items-start gap-8 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((g, i) => {
        const preview = instagramPreview(g);
        return (
          <li key={g.url}>
            <Paper seed={`${seed}:ig:${i}`} stock="white" pad="sm" tape="top" tilt={2} className="h-full">
              <Link href={g.url} target="_blank" rel="noopener noreferrer" className="press group flex h-full flex-col gap-3">
                {preview ? (
                  <span className="relative block aspect-square overflow-hidden">
                    <Img src={preview} alt="" fill sizes="(min-width: 1024px) 340px, (min-width: 640px) 46vw, 92vw" />
                  </span>
                ) : null}
                {g.caption ? <p className="clamp-3 px-1 text-15 leading-150 text-paper-ink">{g.caption}</p> : null}
                <span className="mt-auto flex items-center gap-1.5 px-1 pb-1 text-14 font-medium text-paper-ink group-hover:underline">
                  <Icon name="instagram" className="size-4" />
                  See it on Instagram
                  <span className="sr-only">(opens in a new tab)</span>
                </span>
              </Link>
            </Paper>
          </li>
        );
      })}
    </ul>
  );
}
