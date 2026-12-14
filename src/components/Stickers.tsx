// Project stickers, like the ones slapped on the Humans of Penn notebook. Each is a small drawing with a white
// die-cut edge (.sticker). BADGES is the registry (project.badge holds the key): the front cover scatters them
// around the title (CoverStickers), member cards wear small ones (ProjectBadges), /admin picks from BADGE_OPTIONS.
// Every drawing takes its size from the caller's className (e.g. "w-28 md:w-36" on the cover, "h-10 w-auto" on a card).
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { StickerDesk } from "@/components/StickerDesk";
import { isExternal } from "@/lib/site";
import type { Project } from "@/lib/types";
import { cx } from "@/ui/primitives";
import { Label, tiltFor } from "@/ui/zine";

const INK = "var(--paper-ink)";
const PAPER = "var(--paper)";
const RED = "var(--cover)";
const GOLD = "var(--highlight)";
const NAVY = "var(--brand)";

/** The SVG shell every drawing shares: decorative (the link or caption names the project). */
function Art({ viewBox, className, children }: { viewBox: string; className: string; children: ReactNode }) {
  return (
    <svg viewBox={viewBox} aria-hidden className={cx("block", className)}>
      {children}
    </svg>
  );
}

function Camera({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 150 96" className={className}>
      <rect x="16" y="4" width="44" height="16" rx="3" fill={INK} />
      <rect x="4" y="14" width="142" height="78" rx="10" fill={GOLD} stroke={INK} strokeWidth="4" />
      <rect x="18" y="28" width="34" height="18" rx="2" fill={PAPER} stroke={INK} strokeWidth="3" />
      <circle cx="98" cy="53" r="27" fill={INK} />
      <circle cx="98" cy="53" r="15" fill={NAVY} />
      <circle cx="92" cy="47" r="4" fill={PAPER} />
      <text x="18" y="78" fontFamily="var(--font-type-family)" fontSize="15" fill={INK}>
        27 EXP
      </text>
    </Art>
  );
}

function Love({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 110 110" className={className}>
      <rect x="4" y="4" width="102" height="102" fill="var(--note-2)" />
      <g fontFamily="var(--font-type-family)" fontSize="44" fill={RED}>
        <text x="16" y="52">
          L
        </text>
        <text x="50" y="50" transform="rotate(-18 66 36)">
          O
        </text>
        <text x="16" y="96">
          V
        </text>
        <text x="56" y="96">
          E
        </text>
      </g>
    </Art>
  );
}

function Resume({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 104 128" className={className}>
      <rect x="4" y="4" width="96" height="120" fill={PAPER} stroke={INK} strokeWidth="3" />
      <rect x="16" y="16" width="44" height="8" fill={INK} />
      {[36, 48, 60, 72, 84, 96, 108].map((y) => (
        <rect key={y} x="16" y={y} width={y % 24 ? 72 : 56} height="4" fill="var(--paper-rule)" />
      ))}
      <g transform="rotate(-16 52 66)">
        <rect x="10" y="48" width="84" height="34" fill="none" stroke={RED} strokeWidth="4" />
        <text x="17" y="74" fontFamily="var(--font-type-family)" fontSize="22" fill={RED}>
          FAILED
        </text>
      </g>
    </Art>
  );
}

function Letter({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 130 92" className={className}>
      <rect x="4" y="4" width="122" height="84" fill={PAPER} stroke={INK} strokeWidth="3" />
      <path d="M4 4 L65 52 L126 4" fill="none" stroke={INK} strokeWidth="3" />
      <path d="M65 60c-8-10-22-4-17 6 3 6 17 15 17 15s14-9 17-15c5-10-9-16-17-6z" fill={RED} />
      <text x="12" y="82" fontFamily="var(--font-hand-family)" fontSize="9" fill={INK}>
        dear freshmen,
      </text>
    </Art>
  );
}

function Acorn({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 92 124" className={className}>
      <rect x="4" y="4" width="84" height="116" rx="8" fill={PAPER} stroke={INK} strokeWidth="3" />
      <text x="12" y="26" fontFamily="var(--font-type-family)" fontSize="20" fill={RED}>
        A
      </text>
      <ellipse cx="46" cy="74" rx="18" ry="22" fill="var(--kraft-dark)" />
      <path d="M24 62c0-14 44-14 44 0z" fill="var(--kraft-deep)" />
      <rect x="44" y="40" width="4" height="10" fill="var(--kraft-deep)" />
    </Art>
  );
}

function Bti({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 112 112" className={className}>
      <circle cx="56" cy="56" r="52" fill={NAVY} />
      <circle cx="56" cy="56" r="44" fill="none" stroke={PAPER} strokeWidth="2" strokeDasharray="4 5" />
      <text x="56" y="46" textAnchor="middle" fontFamily="var(--font-hand-family)" fontSize="12" fill={PAPER}>
        which Penn
      </text>
      <text x="56" y="78" textAnchor="middle" fontFamily="var(--font-type-family)" fontSize="28" fill={GOLD}>
        BTI?
      </text>
    </Art>
  );
}

function Hello({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 136 84" className={className}>
      <path d="M8 6h120a4 4 0 0 1 4 4v50a4 4 0 0 1-4 4H48l-22 16 4-16H8a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z" fill={PAPER} stroke={INK} strokeWidth="3" />
      <text x="68" y="42" textAnchor="middle" fontFamily="var(--font-hand-family)" fontSize="15" fill={INK}>
        hi, human :)
      </text>
    </Art>
  );
}

// ---- New project drawings ----

function Pepper({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 132 100" className={className}>
      <path d="M22 26c-2-10 4-18 14-18l2 8c-6 0-9 4-8 10z" fill="var(--kraft-deep)" />
      <path
        d="M18 30c10-8 26-8 38 0 20 12 30 26 50 26 10 0 18-6 20-14 4 14-4 34-28 38-28 4-52-10-70-26-10-9-14-18-10-24z"
        fill={RED}
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M30 34c10-2 20 2 28 8" fill="none" stroke={PAPER} strokeWidth="4" strokeLinecap="round" />
      <text x="40" y="96" textAnchor="middle" fontFamily="var(--font-type-family)" fontSize="13" fill={INK}>
        HOT ONES
      </text>
    </Art>
  );
}

function Pin({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 92 118" className={className}>
      <path d="M46 6C25 6 10 22 10 41c0 26 36 67 36 67s36-41 36-67C82 22 67 6 46 6z" fill={RED} stroke={INK} strokeWidth="3" />
      <circle cx="46" cy="40" r="15" fill={PAPER} stroke={INK} strokeWidth="3" />
      <text x="46" y="45" textAnchor="middle" fontFamily="var(--font-hand-family)" fontSize="10" fill={INK}>
        here
      </text>
    </Art>
  );
}

function Signpost({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 120 124" className={className}>
      <rect x="54" y="10" width="12" height="110" fill="var(--kraft-dark)" stroke={INK} strokeWidth="3" />
      <path d="M14 22h86l14 13-14 13H14z" fill={PAPER} stroke={INK} strokeWidth="3" />
      <path d="M106 58H22L8 71l14 13h84z" fill={GOLD} stroke={INK} strokeWidth="3" />
      <text x="56" y="40" textAnchor="middle" fontFamily="var(--font-hand-family)" fontSize="11" fill={INK}>
        this way
      </text>
      <text x="62" y="76" textAnchor="middle" fontFamily="var(--font-hand-family)" fontSize="11" fill={INK}>
        or that?
      </text>
    </Art>
  );
}

function Palette({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 124 100" className={className}>
      <path
        d="M62 6C30 6 6 26 6 52s22 42 46 42c10 0 12-8 8-14s-2-14 8-14h16c20 0 34-10 34-28C118 20 92 6 62 6z"
        fill="var(--kraft)"
        stroke={INK}
        strokeWidth="3"
      />
      <circle cx="34" cy="40" r="9" fill={RED} />
      <circle cx="58" cy="26" r="9" fill={GOLD} />
      <circle cx="86" cy="30" r="9" fill={NAVY} />
      <circle cx="30" cy="66" r="9" fill="var(--note-3)" />
      <ellipse cx="94" cy="56" rx="9" ry="7" fill={PAPER} stroke={INK} strokeWidth="2" />
    </Art>
  );
}

function Mirror({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 92 128" className={className}>
      <rect x="40" y="84" width="12" height="40" rx="4" fill={GOLD} stroke={INK} strokeWidth="3" />
      <ellipse cx="46" cy="48" rx="38" ry="42" fill={GOLD} stroke={INK} strokeWidth="3" />
      <ellipse cx="46" cy="48" rx="28" ry="32" fill="var(--note-4)" stroke={INK} strokeWidth="2" />
      <path d="M30 34l12-12M30 48l22-22" stroke={PAPER} strokeWidth="4" strokeLinecap="round" />
    </Art>
  );
}

function Fap({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 132 72" className={className}>
      <g transform="rotate(-6 24 36)">
        <rect x="6" y="10" width="38" height="52" fill="var(--note-1)" />
        <text x="25" y="52" textAnchor="middle" fontFamily="var(--font-type-family)" fontSize="40" fill={INK}>
          F
        </text>
      </g>
      <g transform="rotate(5 66 36)">
        <rect x="46" y="8" width="42" height="56" fill={INK} />
        <text x="67" y="50" textAnchor="middle" fontFamily="var(--font-type-family)" fontSize="38" fill={PAPER}>
          @
        </text>
      </g>
      <g transform="rotate(-3 108 36)">
        <rect x="90" y="12" width="36" height="50" fill="var(--note-4)" />
        <text x="108" y="52" textAnchor="middle" fontFamily="var(--font-type-family)" fontStyle="italic" fontWeight="900" fontSize="40" fill={RED}>
          P
        </text>
      </g>
    </Art>
  );
}

function Timeline({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 150 64" className={className}>
      <rect x="4" y="6" width="142" height="52" fill={PAPER} stroke={INK} strokeWidth="3" />
      <path d="M18 30h114" stroke={INK} strokeWidth="3" />
      {[24, 58, 92, 126].map((x, i) => (
        <circle key={x} cx={x} cy="30" r="6" fill={i === 3 ? RED : GOLD} stroke={INK} strokeWidth="2" />
      ))}
      <text x="24" y="52" textAnchor="middle" fontFamily="var(--font-type-family)" fontSize="11" fill={INK}>
        &apos;17
      </text>
      <text x="126" y="52" textAnchor="middle" fontFamily="var(--font-type-family)" fontSize="11" fill={INK}>
        now
      </text>
    </Art>
  );
}

function Thanks({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 124 88" className={className}>
      <rect x="4" y="4" width="116" height="80" fill="var(--note-2)" stroke={INK} strokeWidth="3" />
      <path d="M30 30c-6-8-18-3-14 5 2 5 14 12 14 12s12-7 14-12c4-8-8-13-14-5z" fill={RED} />
      <text x="54" y="40" fontFamily="var(--font-hand-family)" fontSize="14" fill={INK}>
        thank
      </text>
      <text x="40" y="68" fontFamily="var(--font-hand-family)" fontSize="15" fill={INK}>
        you! ♡
      </text>
    </Art>
  );
}

function Picnic({ className }: { className: string }) {
  const stripes = [14, 38, 62, 86];
  return (
    <Art viewBox="0 0 112 112" className={className}>
      <rect x="4" y="4" width="104" height="104" fill={PAPER} stroke={INK} strokeWidth="3" />
      {stripes.map((v) => (
        <rect key={`h${v}`} x="4" y={v} width="104" height="12" fill={RED} fillOpacity="0.5" />
      ))}
      {stripes.map((v) => (
        <rect key={`v${v}`} x={v} y="4" width="12" height="104" fill={RED} fillOpacity="0.5" />
      ))}
      <path d="M108 70L70 108h38z" fill="var(--kraft)" stroke={INK} strokeWidth="3" />
    </Art>
  );
}

function Circles({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 116 108" className={className}>
      <circle cx="40" cy="40" r="32" fill={NAVY} fillOpacity="0.85" stroke={INK} strokeWidth="3" />
      <circle cx="76" cy="40" r="32" fill={GOLD} fillOpacity="0.8" stroke={INK} strokeWidth="3" />
      <circle cx="58" cy="70" r="32" fill="var(--note-2)" fillOpacity="0.8" stroke={INK} strokeWidth="3" />
    </Art>
  );
}

function Bread({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 128 92" className={className}>
      <path d="M10 56C10 28 36 12 64 12s54 16 54 44c0 14-6 26-18 26H28C16 82 10 70 10 56z" fill="var(--kraft)" stroke={INK} strokeWidth="3" />
      {[34, 58, 82].map((x) => (
        <path key={x} d={`M${x} 30l12 22`} stroke="var(--kraft-deep)" strokeWidth="4" strokeLinecap="round" />
      ))}
      <text x="104" y="40" textAnchor="middle" fontFamily="var(--font-type-family)" fontSize="30" fill={RED}>
        ?
      </text>
    </Art>
  );
}

function House({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 104 112" className={className}>
      <rect x="16" y="46" width="72" height="56" fill={PAPER} stroke={INK} strokeWidth="3" />
      <path d="M6 50L52 8l46 42z" fill={RED} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <rect x="28" y="60" width="18" height="16" fill={GOLD} stroke={INK} strokeWidth="2" />
      <rect x="58" y="70" width="18" height="32" fill="var(--kraft-dark)" stroke={INK} strokeWidth="2" />
    </Art>
  );
}

// ---- Cover-only decorations ----

function Star({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 120 120" className={className}>
      <path d="M60 4l11 22 24-8-3 25 24 9-19 17 13 21-25 2-3 25-22-12-22 12-3-25-25-2 13-21L4 52l24-9-3-25 24 8z" fill={GOLD} stroke={INK} strokeWidth="3" />
      <text x="60" y="58" textAnchor="middle" fontFamily="var(--font-hand-family)" fontSize="12" fill={INK}>
        est.
      </text>
      <text x="60" y="80" textAnchor="middle" fontFamily="var(--font-type-family)" fontSize="22" fill={INK}>
        2017
      </text>
    </Art>
  );
}

/** Penn in Passing: a cassette tape (interviews caught in passing), the label handwritten. */
function Cassette({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 140 92" className={className}>
      <rect x="4" y="4" width="132" height="84" rx="8" fill="var(--kraft-dark)" stroke={INK} strokeWidth="3" />
      <rect x="16" y="14" width="108" height="40" rx="3" fill={PAPER} stroke={INK} strokeWidth="2.5" />
      <text x="70" y="31" textAnchor="middle" fontFamily="var(--font-hand-family)" fontSize="10" fill={INK}>
        penn in passing
      </text>
      <rect x="40" y="36" width="60" height="14" rx="7" fill={INK} />
      <circle cx="50" cy="43" r="5" fill={PAPER} />
      <circle cx="90" cy="43" r="5" fill={PAPER} />
      <path d="M34 88l8-20h56l8 20" fill={GOLD} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="56" cy="78" r="3" fill={INK} />
      <circle cx="84" cy="78" r="3" fill={INK} />
    </Art>
  );
}

/** Random People Dinners: a plate with a fork and knife, place-card style. */
function Dinner({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 132 104" className={className}>
      <path d="M14 14v30c0 6 4 9 8 9v42" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M8 14v22M20 14v22" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <circle cx="66" cy="50" r="40" fill={PAPER} stroke={INK} strokeWidth="3" />
      <circle cx="66" cy="50" r="28" fill="none" stroke={RED} strokeWidth="2.5" strokeDasharray="4 5" />
      <text x="66" y="56" textAnchor="middle" fontFamily="var(--font-hand-family)" fontSize="12" fill={INK}>
        hi, stranger
      </text>
      <path d="M118 12c-8 6-10 22-6 34h6v49" fill="var(--kraft-deep)" stroke={INK} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
    </Art>
  );
}

/** Philly Walking Project: a Philly street-sign blade on its post. */
function Walk({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 136 100" className={className}>
      <rect x="62" y="40" width="10" height="58" fill="var(--paper-muted)" stroke={INK} strokeWidth="2.5" />
      <rect x="4" y="8" width="128" height="34" rx="4" fill="var(--brand)" stroke={INK} strokeWidth="3" />
      <rect x="9" y="13" width="118" height="24" rx="2" fill="none" stroke={PAPER} strokeWidth="1.5" />
      <text x="68" y="31" textAnchor="middle" fontFamily="var(--font-type-family)" fontSize="15" fill={PAPER}>
        WALK PHILLY
      </text>
      <path d="M86 64l18-4 10 8-4 12-26 2z" fill={GOLD} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M90 76h22" stroke={INK} strokeWidth="2" />
    </Art>
  );
}

/** Signal Photobook: a little bound book with a photo on the cover. */
function Photobook({ className }: { className: string }) {
  return (
    <Art viewBox="0 0 112 116" className={className}>
      <rect x="10" y="4" width="98" height="108" rx="4" fill={RED} stroke={INK} strokeWidth="3" />
      <rect x="4" y="4" width="14" height="108" rx="3" fill="var(--cover-deep)" stroke={INK} strokeWidth="3" />
      <rect x="32" y="18" width="62" height="52" fill={PAPER} stroke={INK} strokeWidth="2.5" />
      <rect x="38" y="24" width="50" height="34" fill="var(--note-4)" />
      <circle cx="52" cy="36" r="6" fill={GOLD} />
      <path d="M38 58l16-14 10 8 10-10 14 16z" fill="var(--note-3)" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <text x="63" y="94" textAnchor="middle" fontFamily="var(--font-hand-family)" fontSize="12" fill={PAPER}>
        our penn
      </text>
    </Art>
  );
}

function Logo({ className }: { className: string }) {
  return <Image src="/brand/logo.png" alt="" width={96} height={96} className={cx("rounded-full", className)} />;
}

/** Every project sticker, by the key stored in project.badge. `art` draws it at the size its className gives. */
export const BADGES: Record<string, { label: string; art: (className: string) => ReactNode }> = {
  resume: { label: "Failed résumé (Anti-Resume)", art: (c) => <Resume className={c} /> },
  love: { label: "LOVE (Confessions)", art: (c) => <Love className={c} /> },
  letter: { label: "Envelope (Dear Penn Freshmen)", art: (c) => <Letter className={c} /> },
  camera: { label: "Disposable camera", art: (c) => <Camera className={c} /> },
  acorn: { label: "Acorn card (Squirrels)", art: (c) => <Acorn className={c} /> },
  bti: { label: "Which Penn BTI?", art: (c) => <Bti className={c} /> },
  hello: { label: "Speech bubble (Humans of Penn)", art: (c) => <Hello className={c} /> },
  pepper: { label: "Hot pepper", art: (c) => <Pepper className={c} /> },
  pin: { label: "Map pin", art: (c) => <Pin className={c} /> },
  signpost: { label: "Signpost", art: (c) => <Signpost className={c} /> },
  palette: { label: "Paint palette", art: (c) => <Palette className={c} /> },
  mirror: { label: "Hand mirror", art: (c) => <Mirror className={c} /> },
  fap: { label: "F@P cut letters", art: (c) => <Fap className={c} /> },
  timeline: { label: "Timeline", art: (c) => <Timeline className={c} /> },
  thanks: { label: "Thank-you note", art: (c) => <Thanks className={c} /> },
  picnic: { label: "Gingham picnic blanket", art: (c) => <Picnic className={c} /> },
  circles: { label: "Overlapping circles", art: (c) => <Circles className={c} /> },
  bread: { label: "Loaf of bread", art: (c) => <Bread className={c} /> },
  house: { label: "Little house", art: (c) => <House className={c} /> },
  cassette: { label: "Cassette tape (Penn in Passing)", art: (c) => <Cassette className={c} /> },
  dinner: { label: "Dinner plate", art: (c) => <Dinner className={c} /> },
  walk: { label: "Philly street sign", art: (c) => <Walk className={c} /> },
  photobook: { label: "Photobook", art: (c) => <Photobook className={c} /> },
};

/** For the /admin badge picker. */
export const BADGE_OPTIONS: { key: string; label: string }[] = Object.entries(BADGES).map(([key, b]) => ({ key, label: b.label }));

/**
 * A project's sticker drawing, or (no badge / unknown key) its title on a label-maker strip.
 * Decorative: whatever wraps it names the project.
 */
export function BadgeArt({ badge, title, className = "h-12 w-auto" }: { badge: string | null; title: string; className?: string }) {
  const b = badge ? BADGES[badge] : undefined;
  if (b) return b.art(className);
  return (
    <span aria-hidden className="inline-block">
      <Label seed={`badge:${title}`}>{title}</Label>
    </span>
  );
}

interface CoverSticker {
  key: string;
  /** The project it links to (by slug); none for decoration. */
  project?: string;
  /** A BADGES key, or a cover-only drawing. */
  art: (className: string) => ReactNode;
  size: string;
  /** Desktop position in the cover, as % of its box. */
  top: string;
  left: string;
}

const badge = (key: string) => BADGES[key]!.art;

const STICKERS: CoverSticker[] = [
  { key: "logo", art: (c) => <Logo className={c} />, size: "size-16 md:size-20", top: "8%", left: "5%" },
  { key: "camera", project: "penn-through-my-eyes", art: badge("camera"), size: "w-22 md:w-30", top: "6%", left: "72%" },
  { key: "love", project: "confessions-on-locust", art: badge("love"), size: "w-20 md:w-24", top: "62%", left: "86%" },
  { key: "resume", project: "anti-resume", art: badge("resume"), size: "w-16 md:w-20", top: "64%", left: "5%" },
  { key: "letter", project: "dear-penn-freshmen", art: badge("letter"), size: "w-21 md:w-26", top: "76%", left: "66%" },
  { key: "acorn", project: "squirrels-without-morality", art: badge("acorn"), size: "w-14 md:w-18", top: "6%", left: "22%" },
  { key: "bti", project: "pennbti", art: badge("bti"), size: "w-18 md:w-22", top: "74%", left: "21%" },
  { key: "star", art: (c) => <Star className={c} />, size: "w-18 md:w-22", top: "34%", left: "87%" },
  { key: "hello", project: "humans-of-penn", art: badge("hello"), size: "w-22 md:w-26", top: "38%", left: "1%" },
  { key: "pepper", project: "hot-ones", art: badge("pepper"), size: "w-18 md:w-22", top: "3%", left: "30%" },
  { key: "thanks", project: "signals-of-gratitude", art: badge("thanks"), size: "w-18 md:w-22", top: "5%", left: "87%" },
  { key: "pin", project: "where-we-stand", art: badge("pin"), size: "w-12 md:w-15", top: "80%", left: "31%" },
  { key: "cassette", project: "penn-in-passing", art: badge("cassette"), size: "w-20 md:w-24", top: "85%", left: "3%" },
];

export function CoverStickers({ projects }: { projects: Pick<Project, "slug" | "title" | "href">[] }) {
  const bySlug = new Map(projects.map((p) => [p.slug, p]));
  return (
    <StickerDesk>
      <ul aria-label="Project stickers" className="sticker-pile">
        {STICKERS.map((s, i) => {
          const p = s.project ? bySlug.get(s.project) : undefined;
          const ext = p ? isExternal(p.href) : false;
          const vars = { "--tilt": `${tiltFor(`sticker:${s.key}`, 14)}deg`, "--top": s.top, "--left": s.left, "--d": `${0.12 + i * 0.09}s` } as CSSProperties;
          return (
            <li key={s.key} data-sticker={s.key} style={vars} className="sticker-spot">
              {p && p.href ? (
                <Link
                  href={p.href}
                  {...(ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  aria-label={ext ? `${p.title} (opens in a new tab)` : p.title}
                  className="group relative flex min-h-tap items-center justify-center"
                >
                  <span className="sticker press block">{s.art(s.size)}</span>
                  <span aria-hidden className="sticker-caption">
                    {p.title}
                    {ext ? " ↗" : ""}
                  </span>
                </Link>
              ) : (
                <span aria-hidden className="sticker block">
                  {s.art(s.size)}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </StickerDesk>
  );
}
