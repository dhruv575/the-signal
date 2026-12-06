"use client";
// Three disposable-camera rolls. The viewer is a strip of film: a native scroll-snap carousel (swipe on phones,
// buttons and keyboard elsewhere) whose sprocket holes run past as it advances; the counter follows the scroll.
// Photos develop from an orange negative the first time they come into view (styles/photos.css). Tapping a frame
// turns the print over to its back; picking a frame on the contact sheet fires the flash and winds to it.
import Link from "next/link";
import { useCallback, useRef, useState } from "react";

import { imageUrl } from "@/lib/image";
import type { Photo } from "@/lib/types";
import { FilterChips } from "@/ui/chips";
import { Img } from "@/ui/image";
import { Button, Icon, Sep, cx } from "@/ui/primitives";
import { Hand } from "@/ui/zine";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A ref for photos that develop once: when 40% of one is on screen (swiped in or scrolled to) and it has loaded. */
function useDevelop() {
  const io = useRef<IntersectionObserver | null>(null);
  return useCallback((el: HTMLElement | null) => {
    if (!el || el.hasAttribute("data-developed")) return;
    io.current ??= new IntersectionObserver(
      (entries, obs) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          obs.unobserve(e.target);
          const target = e.target;
          const done = () => target.setAttribute("data-developed", "");
          const img = target.querySelector("img");
          if (!img || (img.complete && img.naturalWidth > 0)) done();
          else {
            img.addEventListener("load", done, { once: true });
            img.addEventListener("error", done, { once: true });
          }
        }
      },
      { threshold: 0.4 },
    );
    const obs = io.current;
    obs.observe(el);
    return () => obs.unobserve(el);
  }, []);
}

export function PhotoRolls({ photos }: { photos: Photo[] }) {
  const rolls = [...new Set(photos.map((p) => p.roll))];
  const [roll, setRoll] = useState(rolls[0] ?? 1);
  const [index, setIndex] = useState(0);
  const [turned, setTurned] = useState<string | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const flashEl = useRef<HTMLDivElement>(null);
  const frames = photos.filter((p) => p.roll === roll);
  const current = frames[index];

  const develop = useDevelop();

  const flash = () => {
    if (reducedMotion()) return;
    flashEl.current?.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 160, easing: "ease-out" });
  };

  const go = (i: number, smooth = true) => {
    const el = track.current;
    if (!el) return;
    const n = Math.max(0, Math.min(frames.length - 1, i));
    setTurned(null);
    el.scrollTo({ left: n * el.clientWidth, behavior: smooth && !reducedMotion() ? "smooth" : "instant" });
  };
  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== index) {
      setIndex(i);
      setTurned(null);
    }
  };
  const pickRoll = (v: string) => {
    setRoll(Number(v));
    setIndex(0);
    setTurned(null);
    track.current?.scrollTo({ left: 0, behavior: "instant" });
  };

  return (
    <div className="flex flex-col gap-5">
      <div ref={flashEl} aria-hidden className="camera-flash" />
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
          className="film-strip no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        >
          {frames.map((p, i) => {
            const isTurned = turned === p.image;
            return (
              <figure
                key={p.image}
                aria-roledescription="slide"
                aria-label={`Frame ${p.frame} of ${frames.length}`}
                className="film-frame relative w-full shrink-0 snap-center snap-always"
              >
                {/* oxlint-disable-next-line app/no-raw-controls -- the print itself is the control: tap to turn it over */}
                <button
                  type="button"
                  aria-pressed={isTurned}
                  aria-label={isTurned ? `Turn frame ${p.frame} back over` : `Turn frame ${p.frame} over`}
                  onClick={() => {
                    if (!isTurned) flash();
                    setTurned(isTurned ? null : p.image);
                  }}
                  className="photo-turn relative block aspect-3/2 w-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-highlight"
                >
                  <span className="photo-card">
                    <span ref={develop} aria-hidden={isTurned} className="photo-face photo-front develop block overflow-hidden">
                      <Img
                        src={p.image}
                        alt={`Camera ${roll}, frame ${p.frame}: a candid photo of Penn student life`}
                        fill
                        sizes="(min-width: 1168px) 1120px, 100vw"
                        lcp={roll === rolls[0] && i === 0}
                        className="object-contain"
                      />
                    </span>
                    <span className="photo-face photo-back" aria-hidden={!isTurned}>
                      <span className="photo-back-stamp">Penn Through My Eyes</span>
                      <Hand size="xl" tone="pen" className="-rotate-2">
                        camera {roll}, frame {p.frame}
                      </Hand>
                      <Hand size="md" tone="muted" className="max-w-60 rotate-1">
                        one photo a day, then pass the camera on
                      </Hand>
                    </span>
                  </span>
                </button>
                <span aria-hidden className="film-edge num">
                  {roll}A {String(p.frame).padStart(2, "0")} ▸
                </span>
              </figure>
            );
          })}
        </div>
        <div className="flex items-center justify-between gap-3">
          <p className="num text-15 text-muted">
            <span aria-live="polite">
              Frame {index + 1} of {frames.length}
            </span>
            <span className="hidden sm:inline">
              <Sep />
              tap a photo to turn it over
            </span>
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
                onClick={() => {
                  flash();
                  setTurned(null);
                  go(i, false);
                }}
                aria-label={`Show frame ${p.frame}`}
                aria-current={i === index ? "true" : undefined}
                className={cx(
                  "press relative block aspect-square w-full overflow-hidden border-3 border-paper shadow-paper outline-2 -outline-offset-2",
                  i === index ? "outline-fg" : "outline-transparent",
                )}
              >
                <span ref={develop} className="develop absolute inset-0 block">
                  <Img src={p.image} alt="" fill sizes="(min-width: 1024px) 120px, 20vw" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
