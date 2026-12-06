"use client";
// A YouTube video that costs nothing until it's wanted: the poster (optimized by next/image, so YouTube isn't
// contacted on page load) and a play button; pressing it swaps in the privacy-enhanced player, already playing.
import { useState } from "react";

import { embedSrc } from "@/lib/embeds";
import { Img } from "@/ui/image";
import { Icon } from "@/ui/primitives";

export function YouTubeFacade({ id, title }: { id: string; title: string }) {
  const [playing, setPlaying] = useState(false);
  const frame = embedSrc("youtube", id, `https://www.youtube.com/watch?v=${id}`);
  if (!frame) return null;
  return (
    <div className="relative aspect-video w-full overflow-hidden bg-paper-ink">
      {playing ? (
        <iframe
          src={`${frame.src}?autoplay=1&rel=0`}
          title={title}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          // oxlint-disable-next-line react/iframe-missing-sandbox -- the src is rebuilt from a parsed id for youtube-nocookie only, so same-origin can't reach this page
          sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
          className="absolute inset-0 size-full border-0"
        />
      ) : (
        // oxlint-disable-next-line app/no-raw-controls -- the poster itself is the play control
        <button type="button" onClick={() => setPlaying(true)} aria-label={`Play ${title}`} className="press group absolute inset-0 block size-full">
          <Img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" fill sizes="(min-width: 1024px) 760px, 92vw" />
          <span aria-hidden className="absolute inset-0 flex items-center justify-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-cover text-cover-ink shadow-paper transition-pop group-hover:scale-110 md:size-20">
              <Icon name="play" className="size-8 md:size-10" />
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
