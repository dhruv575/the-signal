// Stickers on the front cover, one per project, like the ones slapped on the Humans of Penn notebook. Each is a
// small drawing with a white die-cut edge (.sticker) that links to its project. Desktop scatters them around
// the title (--top/--left); phones stack them in a loose pile under it. They slap on one by one at load.
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { isExternal } from "@/lib/site";
import type { Project } from "@/lib/types";
import { cx } from "@/ui/primitives";
import { tiltFor } from "@/ui/zine";

const INK = "var(--paper-ink)";
const PAPER = "var(--paper)";
const RED = "var(--cover)";

function Camera() {
  return (
    <svg viewBox="0 0 150 96" className="w-28 md:w-36">
      <rect x="16" y="4" width="44" height="16" rx="3" fill={INK} />
      <rect x="4" y="14" width="142" height="78" rx="10" fill="var(--highlight)" stroke={INK} strokeWidth="4" />
      <rect x="18" y="28" width="34" height="18" rx="2" fill={PAPER} stroke={INK} strokeWidth="3" />
      <circle cx="98" cy="53" r="27" fill={INK} />
      <circle cx="98" cy="53" r="15" fill="var(--brand)" />
      <circle cx="92" cy="47" r="4" fill={PAPER} />
      <text x="18" y="78" fontFamily="var(--font-cut-heavy-family)" fontSize="15" fill={INK}>
        27 EXP
      </text>
    </svg>
  );
}

function Love() {
  return (
    <svg viewBox="0 0 110 110" className="w-24 md:w-28">
      <rect x="4" y="4" width="102" height="102" fill="var(--note-2)" />
      <g fontFamily="var(--font-cut-serif-family)" fontSize="44" fill={RED}>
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
    </svg>
  );
}

function Resume() {
  return (
    <svg viewBox="0 0 104 128" className="w-20 md:w-24">
      <rect x="4" y="4" width="96" height="120" fill={PAPER} stroke={INK} strokeWidth="3" />
      <rect x="16" y="16" width="44" height="8" fill={INK} />
      {[36, 48, 60, 72, 84, 96, 108].map((y) => (
        <rect key={y} x="16" y={y} width={y % 24 ? 72 : 56} height="4" fill="var(--paper-rule)" />
      ))}
      <g transform="rotate(-16 52 66)">
        <rect x="10" y="48" width="84" height="34" fill="none" stroke={RED} strokeWidth="4" />
        <text x="17" y="74" fontFamily="var(--font-cut-heavy-family)" fontSize="22" fill={RED}>
          FAILED
        </text>
      </g>
    </svg>
  );
}

function Letter() {
  return (
    <svg viewBox="0 0 130 92" className="w-26 md:w-32">
      <rect x="4" y="4" width="122" height="84" fill={PAPER} stroke={INK} strokeWidth="3" />
      <path d="M4 4 L65 52 L126 4" fill="none" stroke={INK} strokeWidth="3" />
      <path d="M65 60c-8-10-22-4-17 6 3 6 17 15 17 15s14-9 17-15c5-10-9-16-17-6z" fill={RED} />
      <text x="12" y="82" fontFamily="var(--font-hand-family)" fontSize="13" fill={INK}>
        dear freshmen,
      </text>
    </svg>
  );
}

function Acorn() {
  return (
    <svg viewBox="0 0 92 124" className="w-18 md:w-22">
      <rect x="4" y="4" width="84" height="116" rx="8" fill={PAPER} stroke={INK} strokeWidth="3" />
      <text x="12" y="26" fontFamily="var(--font-cut-serif-family)" fontSize="20" fill={RED}>
        A
      </text>
      <ellipse cx="46" cy="74" rx="18" ry="22" fill="var(--kraft-dark)" />
      <path d="M24 62c0-14 44-14 44 0z" fill="var(--kraft-deep)" />
      <rect x="44" y="40" width="4" height="10" fill="var(--kraft-deep)" />
    </svg>
  );
}

function Bti() {
  return (
    <svg viewBox="0 0 112 112" className="w-22 md:w-26">
      <circle cx="56" cy="56" r="52" fill="var(--brand)" />
      <circle cx="56" cy="56" r="44" fill="none" stroke={PAPER} strokeWidth="2" strokeDasharray="4 5" />
      <text x="56" y="46" textAnchor="middle" fontFamily="var(--font-hand-family)" fontSize="18" fill={PAPER}>
        which Penn
      </text>
      <text x="56" y="78" textAnchor="middle" fontFamily="var(--font-cut-heavy-family)" fontSize="28" fill="var(--highlight)">
        BTI?
      </text>
    </svg>
  );
}

function Star() {
  return (
    <svg viewBox="0 0 120 120" className="w-22 md:w-26">
      <path
        d="M60 4l11 22 24-8-3 25 24 9-19 17 13 21-25 2-3 25-22-12-22 12-3-25-25-2 13-21L4 52l24-9-3-25 24 8z"
        fill="var(--highlight)"
        stroke={INK}
        strokeWidth="3"
      />
      <text x="60" y="58" textAnchor="middle" fontFamily="var(--font-hand-family)" fontSize="18" fill={INK}>
        est.
      </text>
      <text x="60" y="80" textAnchor="middle" fontFamily="var(--font-cut-heavy-family)" fontSize="22" fill={INK}>
        2017
      </text>
    </svg>
  );
}

function Hello() {
  return (
    <svg viewBox="0 0 136 84" className="w-28 md:w-32">
      <path d="M8 6h120a4 4 0 0 1 4 4v50a4 4 0 0 1-4 4H48l-22 16 4-16H8a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z" fill={PAPER} stroke={INK} strokeWidth="3" />
      <text x="68" y="42" textAnchor="middle" fontFamily="var(--font-hand-family)" fontSize="22" fill={INK}>
        hi, human :)
      </text>
    </svg>
  );
}

function Logo() {
  return <Image src="/brand/logo.png" alt="" width={96} height={96} className="size-20 rounded-full md:size-24" />;
}

interface Sticker {
  key: string;
  /** The project it links to (by slug); none for decoration. */
  project?: string;
  art: ReactNode;
  /** Desktop position in the cover, as % of its box. */
  top: string;
  left: string;
}

const STICKERS: Sticker[] = [
  { key: "logo", art: <Logo />, top: "8%", left: "5%" },
  { key: "camera", project: "penn-through-my-eyes", art: <Camera />, top: "6%", left: "72%" },
  { key: "love", project: "confessions-on-locust", art: <Love />, top: "62%", left: "86%" },
  { key: "resume", project: "anti-resume", art: <Resume />, top: "64%", left: "5%" },
  { key: "letter", project: "dear-penn-freshmen", art: <Letter />, top: "76%", left: "66%" },
  { key: "acorn", project: "squirrels-without-morality", art: <Acorn />, top: "6%", left: "22%" },
  { key: "bti", project: "pennbti", art: <Bti />, top: "74%", left: "21%" },
  { key: "star", art: <Star />, top: "34%", left: "87%" },
  { key: "hello", project: "humans-of-penn", art: <Hello />, top: "38%", left: "1%" },
];

export function CoverStickers({ projects }: { projects: Pick<Project, "slug" | "title" | "href">[] }) {
  const bySlug = new Map(projects.map((p) => [p.slug, p]));
  return (
    <ul className="sticker-pile">
      {STICKERS.map((s, i) => {
        const p = s.project ? bySlug.get(s.project) : undefined;
        const ext = p ? isExternal(p.href) : false;
        const vars = { "--tilt": `${tiltFor(`sticker:${s.key}`, 14)}deg`, "--top": s.top, "--left": s.left, "--d": `${0.12 + i * 0.09}s` } as CSSProperties;
        return (
          <li key={s.key} style={vars} className={cx("sticker-spot", !p && "pointer-events-none")}>
            {p ? (
              <Link
                href={p.href}
                {...(ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                aria-label={ext ? `${p.title} (opens in a new tab)` : p.title}
                className="sticker press block"
              >
                {s.art}
              </Link>
            ) : (
              <span aria-hidden className="sticker block">
                {s.art}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
