"use client";
// Filter chips: a single-choice row of label-maker strips (like the footer links) that scrolls sideways on phones
// (mobile-web M16/M17) and never wraps. The chosen one is highlighted and underlined, with aria-pressed, so state
// is never color alone (react-design D16).
import type { CSSProperties } from "react";

import { cx } from "./primitives";
import { tiltFor } from "./zine";

export interface Chip<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export function FilterChips<T extends string>({
  label,
  chips,
  value,
  onChange,
  look = "zine",
}: {
  label: string;
  chips: Chip<T>[];
  value: T;
  onChange: (v: T) => void;
  /** "plain": rounded pills for /admin, the current one filled with ink. */
  look?: "zine" | "plain";
}) {
  const plain = look === "plain";
  return (
    <div
      role="toolbar"
      aria-label={label}
      data-scroll-lock
      className={cx("no-scrollbar -mx-gutter flex snap-x overflow-x-auto px-gutter py-2", plain ? "gap-2" : "gap-2.5")}
    >
      {chips.map((c) => {
        const on = c.value === value;
        return (
          <button
            key={c.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(c.value)}
            style={plain ? undefined : ({ "--tilt": `${tiltFor(`chip:${c.value}`, 1.8)}deg` } as CSSProperties)}
            className={
              plain
                ? cx(
                    "press inline-flex min-h-tap shrink-0 snap-start items-center gap-1.5 rounded-full border px-3.5 text-14 font-medium whitespace-nowrap transition-ink md:min-h-9",
                    on ? "border-fg bg-fg text-bg" : "border-line-strong text-fg hover:bg-surface",
                  )
                : cx(
                    "press type tilt inline-flex min-h-tap shrink-0 snap-start items-center gap-1.5 px-3 text-14 whitespace-nowrap shadow-paper transition-ink md:min-h-9",
                    on ? "bg-highlight text-paper-ink underline decoration-2 underline-offset-4" : "bg-paper-ink text-paper hover:bg-cover-deep",
                  )
            }
          >
            {c.label}
            {c.count !== undefined ? <span className="num text-12 opacity-75">{c.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
