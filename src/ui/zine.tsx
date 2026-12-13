// Zine primitives: paper, tape, torn edges and cut-out ransom letters. Every irregularity (tilt, tear, which
// scrap a letter is cut from) is seeded from content, so a page renders the same on the server and the client
// and the same card looks the same on every visit. Styles live in src/styles/zine.css.
import type { CSSProperties, ElementType, ReactNode } from "react";

import { cx } from "./primitives";

/* ---------- Seeded randomness ---------- */

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** A small deterministic PRNG (mulberry32) seeded from a string. */
export function seeded(seed: string): () => number {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const range = (r: () => number, min: number, max: number) => min + r() * (max - min);
const pick = <T,>(r: () => number, items: readonly T[]): T => items[Math.floor(r() * items.length)]!;
const fix = (n: number) => Math.round(n * 100) / 100;

/** A tilt in degrees, never quite zero. */
export function tiltFor(seed: string, max = 2.2): number {
  const r = seeded(`tilt:${seed}`);
  const t = range(r, 0.4, max) * (r() < 0.5 ? -1 : 1);
  return fix(t);
}

type Edge = "top" | "right" | "bottom" | "left";

/** A clip-path polygon whose chosen edges are torn: jagged by up to `depth` px. */
export function tornClip(seed: string, edges: readonly Edge[] = ["bottom"], depth = 7): string {
  const r = seeded(`torn:${seed}`);
  const n = 22;
  const jag = () => fix(range(r, 0, depth));
  const pts: string[] = [];
  const has = (e: Edge) => edges.includes(e);
  // top: left to right
  if (has("top")) for (let i = 0; i <= n; i++) pts.push(`${fix((i / n) * 100)}% ${jag()}px`);
  else pts.push("0% 0%", "100% 0%");
  // right: top to bottom
  if (has("right")) for (let i = 1; i < n; i++) pts.push(`calc(100% - ${jag()}px) ${fix((i / n) * 100)}%`);
  // bottom: right to left
  if (has("bottom")) for (let i = n; i >= 0; i--) pts.push(`${fix((i / n) * 100)}% calc(100% - ${jag()}px)`);
  else pts.push("100% 100%", "0% 100%");
  // left: bottom to top
  if (has("left")) for (let i = n - 1; i > 0; i--) pts.push(`${jag()}px ${fix((i / n) * 100)}%`);
  return `polygon(${pts.join(", ")})`;
}

/* ---------- Paper ---------- */

/** A wrapper class that already positions the paper (so it must not also get `relative`). */
const POSITIONED = /(^|\s)(absolute|fixed|sticky)(\s|$)/;

export type Stock = "white" | "lined" | "lined-plain" | "grid" | "kraft" | "cover" | "highlight" | "ink" | "note-1" | "note-2" | "note-3" | "note-4";

const STOCK: Record<Stock, string> = {
  white: "paper paper-white",
  lined: "paper paper-lined",
  "lined-plain": "paper paper-lined-plain",
  grid: "paper paper-grid",
  kraft: "paper paper-kraft",
  cover: "paper paper-cover",
  highlight: "paper paper-highlight",
  ink: "paper paper-ink",
  "note-1": "paper paper-note-1",
  "note-2": "paper paper-note-2",
  "note-3": "paper paper-note-3",
  "note-4": "paper paper-note-4",
};

/** Inner padding (ui U4: looks live on the owner). */
const PAD = {
  none: "",
  sm: "px-3 py-2.5",
  md: "px-5 pt-6 pb-5 md:px-7",
  lg: "px-6 pt-8 pb-7 md:px-10 md:pt-10 md:pb-9",
  // Notebook pages: clear of the red margin line.
  lined: "pt-7 pr-6 pb-7 pl-14 md:pr-10 md:pl-16",
  notebook: "notebook-padding px-5 md:px-7",
  "notebook-margin": "notebook-padding pr-5 pl-14 md:pr-10 md:pl-16",
  // Full-bleed bands that hold a .shell: vertical room only.
  band: "pt-14 pb-10",
  // An article's cover page: a full-width band whose torn bottom tucks under the article sheet.
  spread: "px-(--gutter) pt-10 pb-16 md:pt-14 md:pb-24",
  // A print's white border around a photo.
  print: "p-2 md:p-3",
} as const;

interface PaperProps {
  stock?: Stock;
  pad?: keyof typeof PAD;
  /** Seeds the tilt, tear and tape; usually the content's id. */
  seed: string;
  as?: ElementType;
  /** Max tilt in degrees (0 for none). */
  tilt?: number;
  tape?: "top" | "corners" | "none";
  /** Torn edges. Torn paper casts its shadow through a wrapper (.lift). */
  torn?: readonly Edge[];
  className?: string;
  /** Classes for the outer wrapper when torn (layout only). */
  wrapClassName?: string;
  children?: ReactNode;
  id?: string;
  "aria-labelledby"?: string;
  "aria-label"?: string;
}

/** A piece of paper on the desk: a stock, a seeded tilt, optional tape and torn edges. */
export function Paper({
  stock = "white",
  pad = "none",
  seed,
  as: As = "div",
  tilt = 1.6,
  tape = "none",
  torn,
  className,
  wrapClassName,
  children,
  ...rest
}: PaperProps) {
  const r = seeded(`in:${seed}`);
  const vars = {
    "--tilt": `${tilt ? tiltFor(seed, tilt) : 0}deg`,
    "--tape-r": `${fix(range(r, -5, 5))}deg`,
    "--torn": torn ? tornClip(seed, torn) : "none",
  } as CSSProperties;
  const tapeEl =
    tape === "top" ? (
      <span aria-hidden className="tape tape-top" />
    ) : tape === "corners" ? (
      <>
        <span aria-hidden className="tape tape-corner-l" />
        <span aria-hidden className="tape tape-corner-r" />
      </>
    ) : null;
  if (torn) {
    // The tilt and entrance move the wrapper so the drop shadow follows; the paper itself is clipped.
    return (
      <As className={cx("lift tilt", !POSITIONED.test(wrapClassName ?? "") && "relative", wrapClassName)} style={vars} {...rest}>
        <div className={cx(STOCK[stock], PAD[pad], "torn shadow-none", className)}>{children}</div>
        {tapeEl}
      </As>
    );
  }
  return (
    <As className={cx(STOCK[stock], PAD[pad], "tilt", className)} style={vars} {...rest}>
      {tapeEl}
      {children}
    </As>
  );
}

/* ---------- Ransom letters ---------- */

// Each face is paired with how it reads best cut out: weight and whether to flip case.
const FACES = [
  { font: "var(--font-cut-heavy-family)", upper: true },
  { font: "var(--font-cut-serif-family)", upper: false },
  { font: "var(--font-cut-condensed-family)", upper: true },
  { font: "var(--font-cut-italic-family)", upper: false },
  { font: "var(--font-type-family)", upper: false },
] as const;
// Scrap / ink pairs, all at least 4.5:1.
const SCRAPS = [
  ["var(--paper)", "var(--paper-ink)"],
  ["var(--paper)", "var(--cover)"],
  ["var(--paper-ink)", "var(--paper)"],
  ["var(--cover)", "var(--cover-ink)"],
  ["var(--highlight)", "var(--paper-ink)"],
  ["var(--kraft)", "var(--paper-ink)"],
  ["var(--note-2)", "var(--cover-deep)"],
  ["var(--note-4)", "var(--brand)"],
  ["var(--cover-deep)", "var(--cover-ink)"], // not navy: it would vanish on the navy covers
  ["var(--note-3)", "var(--paper-ink)"],
] as const;
const QUIET = [
  ["var(--paper)", "var(--paper-ink)"],
  ["var(--kraft)", "var(--paper-ink)"],
  ["var(--paper-ink)", "var(--paper)"],
] as const;

const RANSOM_SIZE = {
  sm: "text-17",
  md: "text-28 md:text-32",
  lg: "text-32 min-[400px]:text-40 md:text-56",
  xl: "text-48 md:text-80",
  hero: "text-56 sm:text-80 lg:text-128",
} as const;

interface RansomProps {
  text: string;
  size?: keyof typeof RANSOM_SIZE;
  as?: ElementType;
  /** Letters twitch between held frames (the cover only). */
  boil?: boolean;
  /** "loud" mixes every scrap color; "quiet" stays on paper, kraft and ink. */
  palette?: "loud" | "quiet";
  className?: string;
  id?: string;
}

/** An irregular scrap outline: a few points per side, each nicked in a little, like scissors cut it. */
function scrapClip(r: () => number): string {
  const j = (a: number, b: number) => fix(range(r, a, b));
  return `polygon(${j(0, 7)}% ${j(0, 9)}%, ${j(30, 55)}% ${j(0, 5)}%, ${j(93, 100)}% ${j(0, 10)}%, ${j(96, 100)}% ${j(40, 60)}%, ${j(92, 100)}% ${j(91, 100)}%, ${j(45, 70)}% ${j(95, 100)}%, ${j(0, 8)}% ${j(92, 100)}%, ${j(0, 4)}% ${j(40, 60)}%)`;
}

/**
 * A heading spelled in letters cut from magazines. Screen readers and search engines get the plain text; the
 * letters are decoration (aria-hidden).
 */
export function Ransom({ text, size = "md", as: As = "span", boil, palette = "loud", className, id }: RansomProps) {
  const r = seeded(`ransom:${text}`);
  const scraps = palette === "loud" ? SCRAPS : QUIET;
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <As id={id} className={cx("ransom", RANSOM_SIZE[size], boil && "boil", className)}>
      <span className="sr-only">{text}</span>
      {words.map((w, wi) => (
        // oxlint-disable-next-line app/no-index-key -- the words of a fixed string never reorder
        <span key={`${w}-${wi}`} aria-hidden className="ransom-word">
          {[...w].map((ch, ci) => {
            const face = pick(r, FACES);
            const [bg, fg] = pick(r, scraps);
            // Some letters are cut out on their own, with no scrap behind them.
            const bare = palette === "loud" && ci > 0 && r() < 0.14;
            const letter = face.upper ? ch.toUpperCase() : ci === 0 ? ch.toUpperCase() : ch.toLowerCase();
            const vars = {
              "--cut-font": face.font,
              "--cut-bg": bare ? "transparent" : bg,
              "--cut-fg": bare ? "var(--paper-ink)" : fg,
              "--cut-r": `${fix(range(r, -9, 9))}deg`,
              "--cut-s": fix(range(r, 0.82, 1.22)),
              "--cut-y": `${fix(range(r, -0.08, 0.08))}em`,
              "--cut-px": `${fix(range(r, 0.06, 0.2))}em`,
              "--cut-pt": `${fix(range(r, 0.02, 0.14))}em`,
              "--cut-pb": `${fix(range(r, 0.04, 0.16))}em`,
              "--cut-d": `${fix(-range(r, 0, 0.9))}s`,
              "--cut-clip": bare ? "none" : scrapClip(r),
            } as CSSProperties;
            return (
              // oxlint-disable-next-line app/no-index-key -- letters of a fixed word never reorder
              <span key={ci} className={cx("cut", bare && "cut-bare", ch === "&" && "cut-plain")} style={vars}>
                {letter}
              </span>
            );
          })}
        </span>
      ))}
    </As>
  );
}

/* ---------- Small marks ---------- */

/** Highlighter over a run of text (the zine marks every question this way). */
export function Highlight({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx("highlight", className)}>{children}</span>;
}

const HAND_SIZE = {
  sm: "text-18 leading-130",
  md: "text-22 leading-130",
  lg: "text-28 leading-115",
  xl: "text-40 leading-105 md:text-48",
} as const;
const HAND_TONE = {
  inherit: "",
  ink: "text-paper-ink",
  muted: "text-paper-muted",
  pen: "text-pen",
  cover: "text-cover-ink",
  red: "text-cover",
  // The logo yellow, for writing on the navy covers.
  yellow: "text-highlight",
} as const;

/** Handwriting: names, captions, sign-offs. */
export function Hand({
  children,
  as: As = "span",
  size = "md",
  tone = "inherit",
  bold,
  hoverLine,
  className,
  id,
}: {
  children: ReactNode;
  as?: ElementType;
  /** Underlined when its link (a parent .group) is hovered. */
  hoverLine?: boolean;
  id?: string;
  size?: keyof typeof HAND_SIZE;
  tone?: keyof typeof HAND_TONE;
  bold?: boolean;
  className?: string;
}) {
  return (
    <As
      id={id}
      className={cx(
        bold ? "hand-bold" : "hand",
        "text-balance",
        HAND_SIZE[size],
        HAND_TONE[tone],
        hoverLine && "group-hover:underline group-hover:underline-offset-4",
        className,
      )}
    >
      {children}
    </As>
  );
}

/** A typewriter / label-maker strip: small facts like a class year. */
export function Label({ children, className, seed }: { children: ReactNode; className?: string; seed: string }) {
  return (
    <span
      className={cx("type paper paper-ink tilt inline-block px-1.5 py-0.5 text-12 leading-130", className)}
      style={{ "--tilt": `${tiltFor(seed, 1.5)}deg` } as CSSProperties}
    >
      {children}
    </span>
  );
}
