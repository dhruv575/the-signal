// Domain-free building blocks: class merging, buttons, the metadata separator and icons.
import type { ButtonHTMLAttributes, ReactNode } from "react";

/** Join class names, skipping falsy values. */
export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

/** Label-maker strips used for section tabs, filters, and links back to a listing. */
export function paperTabClass(selected = false, extra?: string): string {
  return cx(
    "press type inline-flex min-h-tap items-center gap-1.5 px-3 text-14 shadow-paper transition-transform active:shadow-none",
    selected ? "bg-highlight font-bold text-brand" : "bg-brand text-brand-fg hover:bg-band-deep active:bg-pen",
    extra,
  );
}

const VARIANTS = {
  primary: "bg-accent text-accent-fg hover:opacity-90",
  secondary: "border border-line-strong bg-bg text-fg hover:bg-surface",
  ghost: "text-fg hover:bg-surface",
  inherit: "text-current hover:opacity-70", // on custom surfaces (a sticky note) that set their own ink
  scrawl: "hand-bold rounded-sm text-current underline decoration-2 underline-offset-4 hover:opacity-70", // a handwritten action on paper or the cover
} as const;
const SIZES = {
  md: "min-h-tap px-4 text-15", // default: 44px touch target
  sm: "min-h-tap px-3 text-14 md:min-h-9", // compact on desktop only
  icon: "size-tap justify-center", // icon-only, square 44px
  hand: "min-h-tap px-2 text-18", // handwriting reads small: bigger type, tight sides
} as const;
export type ButtonVariant = keyof typeof VARIANTS;
export type ButtonSize = keyof typeof SIZES;

/** Button look for <button>, <Link> or <a> (ui U5): one source for size, focus, press and ink. */
export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra?: string): string {
  return cx(
    "press inline-flex items-center gap-2 rounded-full font-medium whitespace-nowrap transition-ink disabled:cursor-not-allowed disabled:opacity-50",
    VARIANTS[variant],
    SIZES[size],
    extra,
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}
export function Button({ variant, size, className, type = "button", ...rest }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, size, className)} {...rest} />;
}

/** Inline metadata separator (ui U19): a thin vertical bar, hidden from screen readers. */
export function Sep() {
  return (
    <span aria-hidden className="mx-2 text-line-strong">
      |
    </span>
  );
}

const PATHS = {
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6L6 18",
  "arrow-left": "M19 12H5m6-6l-6 6 6 6",
  "arrow-right": "M5 12h14m-6-6l6 6-6 6",
  "arrow-up-right": "M7 17L17 7M8 7h9v9",
  chevron: "M9 6l6 6-6 6",
  download: "M12 4v11m-5-5l5 5 5-5M5 20h14",
  shuffle: "M16 4h4v4M4 20L20 4M20 16v4h-4M15 15l5 5M4 4l5 5",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  globe: "M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z",
  linkedin: "M5 9v10M5 5v.01M9 19v-6a3 3 0 016 0v6M9 9v10M15 13v6M19 19v-6a4 4 0 00-4-4",
  instagram: "M7 3h10a4 4 0 014 4v10a4 4 0 01-4 4H7a4 4 0 01-4-4V7a4 4 0 014-4zm5 5a4 4 0 100 8 4 4 0 000-8zm5.5-1.5v.01",
  github:
    "M9 19c-4 1.5-4-2-6-2.5m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 00-1.3-3.2 4.2 4.2 0 00-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 00-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 00-.1 3.2A4.6 4.6 0 004 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21",
  play: "M8 5.5v13l10.5-6.5z",
  youtube: "M3 8.5C3 6.5 4.5 5 6.5 5h11C19.5 5 21 6.5 21 8.5v7c0 2-1.5 3.5-3.5 3.5h-11C4.5 19 3 17.5 3 15.5zM10 9.5v5l4.5-2.5z",
} as const;
export type IconName = keyof typeof PATHS;

/** Stroke icon, 1em by default; size and ink come from the caller (text-*, size-*). */
export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cx("size-5 shrink-0", className)}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Visually hidden text for screen readers. */
export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className="sr-only">{children}</span>;
}
