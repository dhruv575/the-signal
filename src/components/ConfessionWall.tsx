"use client";
// Post-it notes on the LOVE statue. Each note is a button that opens the confession in a dialog;
// "Shuffle" deals a different set locally. Positions are percentages of the illustration's box.
// "Write your own" sends a confession to the moderation queue (POST /api/confessions on the Worker, which screens
// and rate-limits it) and tapes your note onto the statue here while a co-director reads it.
import { type CSSProperties, type FormEvent, useRef, useState } from "react";

import { IMG_ORIGIN, SITE_IMAGES } from "@/lib/image";
import { CONFESSION_LIMITS, type Confession } from "@/lib/types";
import { Field, Honeypot, TextArea } from "@/ui/form";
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
/** Where your own notes go: open spots on the statue's face, in order. */
const MINE_SPOTS: [top: number, left: number][] = [
  [34, 47],
  [62, 47],
  [30, 64],
  [70, 40],
  [40, 36],
];
const MAX_NOTE = CONFESSION_LIMITS.max;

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
  const [open, setOpen] = useState<(Confession & { mine?: boolean }) | null>(null);
  const [mine, setMine] = useState<Confession[]>([]);
  const [draft, setDraft] = useState("");
  const [trap, setTrap] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const writer = useRef<HTMLDialogElement>(null);
  const notes = deal(confessions, seed);

  const show = (c: Confession, isMine = false) => {
    setOpen({ ...c, mine: isMine });
    dialog.current?.showModal();
  };

  const tapeUp = async (e: FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`${IMG_ORIGIN}/api/confessions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ body, website: trap }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        setError(data.message ?? "That didn't send. Try again in a moment.");
        return;
      }
      setMine((m) => [...m, { id: -(m.length + 1), body }].slice(-MINE_SPOTS.length));
      setDraft("");
      writer.current?.close();
    } catch {
      setError("That didn't send. Check your connection and try again.");
    } finally {
      setSending(false);
    }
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
        {mine.map((c, i) => {
          const [top, left] = MINE_SPOTS[i]!;
          return (
            // oxlint-disable-next-line app/no-raw-controls -- your own sticky note, taped onto the illustration
            <button
              key={c.id}
              type="button"
              onClick={() => show(c, true)}
              aria-label={`Read your note: ${c.body.slice(0, 60)}`}
              className="taped-note press absolute top-(--top) left-(--left) z-1 flex size-16 -translate-1/2 items-start overflow-hidden rounded-sm bg-note-4 p-1.5 text-left text-note-ink md:size-20"
              style={{ "--top": `${top}%`, "--left": `${left}%` } as CSSProperties}
            >
              <span aria-hidden className="hand clamp-3 text-13 leading-115">
                {c.body}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => setSeed(Math.floor(Math.random() * 100000))}>
          <Icon name="shuffle" className="size-4" />
          Shuffle notes
        </Button>
        <Button variant="secondary" size="sm" onClick={() => writer.current?.showModal()}>
          Write your own
        </Button>
      </div>

      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- backdrop tap closes; keyboard users have Escape and the Cancel button */}
      <dialog
        ref={writer}
        onClick={(e) => e.target === e.currentTarget && writer.current?.close()}
        aria-labelledby="write-title"
        className="m-auto w-full max-w-sm rounded-lg bg-transparent p-4 backdrop:bg-scrim"
      >
        <form onSubmit={(e) => void tapeUp(e)} className="paper flex flex-col gap-4 rounded-md bg-note-4 p-6 text-note-ink shadow-dialog">
          <h2 id="write-title" className="text-20 leading-130 font-semibold">
            Write a confession
          </h2>
          <Field
            id="my-confession"
            label="What's on your mind?"
            hint="Anonymous: we don't keep your name or email. A co-director reads every note before it goes on the wall, so leave out names and anything that could identify someone."
            error={error}
          >
            {(p) => <TextArea {...p} value={draft} maxLength={MAX_NOTE} onChange={(e) => setDraft(e.target.value)} rows={4} required />}
          </Field>
          <Honeypot value={trap} onChange={setTrap} />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={!draft.trim() || sending}>
              {sending ? "Sending…" : "Send it"}
            </Button>
            <Button variant="ghost" onClick={() => writer.current?.close()}>
              Cancel
            </Button>
          </div>
        </form>
      </dialog>

      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- backdrop tap closes; keyboard users have Escape and the Close button */}
      <dialog
        ref={dialog}
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        aria-label="Confession"
        className="m-auto w-full max-w-sm rounded-lg bg-transparent p-4 backdrop:bg-scrim"
      >
        {open ? (
          <div
            className={cx(
              "relative flex min-h-64 flex-col justify-center gap-4 rounded-md p-8 text-note-ink shadow-dialog",
              open.mine ? "bg-note-4" : "bg-note-1",
            )}
          >
            <p className="text-24 leading-140 font-medium tracking-n010">{open.body}</p>
            {open.mine ? <p className="hand text-17 leading-130">yours, waiting for a co-director to read it</p> : null}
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
