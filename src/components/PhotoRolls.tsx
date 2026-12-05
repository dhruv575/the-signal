"use client";
// Three disposable-camera rolls. The viewer is a native scroll-snap carousel (swipe on phones, buttons and
// keyboard focus scrolls it natively elsewhere); the frame counter follows the scroll position. A contact sheet jumps to any frame.
import Link from "next/link";
import { useRef, useState } from "react";

import { imageUrl } from "@/lib/image";
import type { Photo } from "@/lib/types";
import { FilterChips } from "@/ui/chips";
import { Img } from "@/ui/image";
import { Button, Icon, cx } from "@/ui/primitives";

export function PhotoRolls({ photos }: { photos: Photo[] }) {
  const rolls = [...new Set(photos.map((p) => p.roll))];
  const [roll, setRoll] = useState(rolls[0] ?? 1);
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const frames = photos.filter((p) => p.roll === roll);
  const current = frames[index];

  const go = (i: number, smooth = true) => {
    const el = track.current;
    if (!el) return;
    const n = Math.max(0, Math.min(frames.length - 1, i));
    el.scrollTo({ left: n * el.clientWidth, behavior: smooth ? "smooth" : "instant" });
  };
  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== index) setIndex(i);
  };
  const pickRoll = (v: string) => {
    setRoll(Number(v));
    setIndex(0);
    track.current?.scrollTo({ left: 0, behavior: "instant" });
  };

  return (
    <div className="flex flex-col gap-5">
      <FilterChips
        label="Choose a camera"
        chips={rolls.map((r) => ({ value: String(r), label: `Camera ${r}`, count: photos.filter((p) => p.roll === r).length }))}
        value={String(roll)}
        onChange={pickRoll}
      />

      <section aria-roledescription="carousel" aria-label={`Camera ${roll}`} className="flex flex-col gap-3">
        <div
          ref={track}
          onScroll={onScroll}
          data-scroll-lock
          // A keyboard-scrollable region (arrow keys) needs focus and a name (WCAG scrollable-region-focusable).
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scroll containers must be focusable
          tabIndex={0}
          role="region"
          aria-label={`Camera ${roll} photos`}
          className="paper paper-kraft no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        >
          {frames.map((p, i) => (
            <figure
              key={p.image}
              aria-roledescription="slide"
              aria-label={`Frame ${p.frame} of ${frames.length}`}
              className="relative aspect-3/2 w-full shrink-0 snap-center snap-always"
            >
              <Img
                src={p.image}
                alt={`Camera ${roll}, frame ${p.frame}: a candid photo of Penn student life`}
                fill
                sizes="(min-width: 1168px) 1120px, 100vw"
                lcp={roll === rolls[0] && i === 0}
                className="object-contain"
              />
            </figure>
          ))}
        </div>
        <div className="flex items-center justify-between gap-3">
          <p className="num text-15 text-muted" aria-live="polite">
            Frame {index + 1} of {frames.length}
          </p>
          <div className="flex items-center gap-2">
            {current?.original ? (
              <Link
                href={imageUrl(current.original) ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-tap items-center gap-1.5 px-2 text-14 font-medium text-accent hover:underline"
              >
                <Icon name="download" className="size-4" />
                Full size
              </Link>
            ) : null}
            <Button variant="secondary" size="icon" aria-label="Previous photo" disabled={index === 0} onClick={() => go(index - 1)}>
              <Icon name="arrow-left" />
            </Button>
            <Button variant="secondary" size="icon" aria-label="Next photo" disabled={index >= frames.length - 1} onClick={() => go(index + 1)}>
              <Icon name="arrow-right" />
            </Button>
          </div>
        </div>
      </section>

      <section aria-label={`All frames from camera ${roll}`}>
        <ul className="grid grid-cols-5 gap-1.5 sm:grid-cols-7 lg:grid-cols-9">
          {frames.map((p, i) => (
            <li key={p.image}>
              {/* oxlint-disable-next-line app/no-raw-controls -- a contact-sheet thumbnail is an image button */}
              <button
                type="button"
                onClick={() => go(i, false)}
                aria-label={`Show frame ${p.frame}`}
                aria-current={i === index ? "true" : undefined}
                className={cx(
                  "press relative block aspect-square w-full overflow-hidden border-3 border-paper shadow-paper outline-2 -outline-offset-2",
                  i === index ? "outline-fg" : "outline-transparent",
                )}
              >
                <Img src={p.image} alt="" fill sizes="(min-width: 1024px) 120px, 20vw" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
