"use client";
// Post-it notes on the LOVE statue. Each note is a button that opens the confession in a dialog;
// "Shuffle" deals a different set locally. Positions are percentages of the illustration's box.
import { type CSSProperties, useRef, useState } from "react";

import { SITE_IMAGES } from "@/lib/image";
import type { Confession } from "@/lib/types";
import { Img } from "@/ui/image";
import { Button, Icon, cx } from "@/ui/primitives";

const SPOTS: [top: number, left: number][] = [
  [16, 16],
  [17, 22],
  [22, 19],
  [27, 23],
  [40, 18],
  [36, 24],
  [46, 28],
  [50, 24],
  [53, 19],
  [66, 28],
  [60, 22],
  [72, 21],
  [24, 26],
  [74, 33],
  [80, 27],
  [22, 57],
  [28, 55],
  [18, 61],
  [36, 76],
  [42, 72],
  [46, 67],
  [44, 44],
  [48, 48],
  [50, 60],
  [55, 65],
  [60, 61],
  [58, 56],
  [58, 40],
  [64, 38],
  [64, 57],
  [70, 62],
  [77, 57],
  [67, 67],
  [70, 75],
  [78, 64],
  [56, 82],
  [84, 60],
  [82, 80],
];
const FILLS = ["bg-note-1", "bg-note-2", "bg-note-3", "bg-note-4", "bg-note-5"] as const;
const TILTS = ["-rotate-6", "rotate-3", "-rotate-2", "rotate-6", "rotate-1"] as const;

/** Deterministic deal (same on server and client); reshuffles use Math.random in the handler. */
function deal(all: Confession[], seed: number): Confession[] {
  const out = [...all];
  let s = seed;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out.slice(0, SPOTS.length);
}

export function ConfessionWall({ confessions }: { confessions: Confession[] }) {
  const [seed, setSeed] = useState(7);
  const [open, setOpen] = useState<Confession | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const notes = deal(confessions, seed);

  const show = (c: Confession) => {
    setOpen(c);
    dialog.current?.showModal();
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative aspect-square w-full max-w-160">
        <Img
          src={SITE_IMAGES.loveStatue}
          alt="The LOVE statue covered in sticky notes"
          fill
          sizes="(min-width: 768px) 640px, 100vw"
          className="object-contain"
        />
        {notes.map((c, i) => {
          const [top, left] = SPOTS[i]!;
          return (
            // oxlint-disable-next-line app/no-raw-controls -- a sticky note is a custom control positioned on the illustration
            <button
              key={c.id}
              type="button"
              onClick={() => show(c)}
              aria-label={`Read confession: ${c.body.slice(0, 60)}`}
              className={cx(
                "press absolute top-(--top) left-(--left) flex size-tap -translate-1/2 items-center justify-center rounded-sm transition-pop hover:scale-110 md:size-12",
                FILLS[i % FILLS.length],
                TILTS[i % TILTS.length],
              )}
              style={{ "--top": `${top}%`, "--left": `${left}%` } as CSSProperties}
            >
              <span className="sr-only">Read</span>
            </button>
          );
        })}
      </div>
      <Button variant="secondary" size="sm" onClick={() => setSeed(Math.floor(Math.random() * 100000))}>
        <Icon name="shuffle" className="size-4" />
        Shuffle notes
      </Button>

      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- backdrop tap closes; keyboard users have Escape and the Close button */}
      <dialog
        ref={dialog}
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        aria-label="Confession"
        className="m-auto w-full max-w-sm rounded-lg bg-transparent p-4 backdrop:bg-scrim"
      >
        {open ? (
          <div className="relative flex min-h-64 flex-col justify-center gap-4 rounded-md bg-note-1 p-8 text-note-ink shadow-dialog">
            <p className="text-24 leading-140 font-medium tracking-n010">{open.body}</p>
            <form method="dialog" className="absolute top-1 right-1">
              <Button variant="inherit" size="icon" type="submit" aria-label="Close">
                <Icon name="close" />
              </Button>
            </form>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
