"use client";
// Filter chips: a single-choice row that scrolls sideways on phones (mobile-web M16/M17) and never wraps.
// State is shown with aria-pressed and fill, not color alone (react-design D16).
import { cx } from "./primitives";

export interface Chip<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export function FilterChips<T extends string>({ label, chips, value, onChange }: { label: string; chips: Chip<T>[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="toolbar" aria-label={label} data-scroll-lock className="no-scrollbar -mx-gutter flex snap-x gap-2 overflow-x-auto px-gutter py-1">
      {chips.map((c) => {
        const on = c.value === value;
        return (
          <button
            key={c.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(c.value)}
            className={cx(
              "press inline-flex min-h-tap shrink-0 snap-start items-center gap-1.5 rounded-full border px-4 text-14 font-medium whitespace-nowrap transition-ink md:min-h-9",
              on ? "border-fg bg-fg text-bg" : "border-line-strong text-fg hover:bg-surface",
            )}
          >
            {c.label}
            {c.count !== undefined ? <span className={cx("num text-13", on ? "opacity-70" : "text-muted")}>{c.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
