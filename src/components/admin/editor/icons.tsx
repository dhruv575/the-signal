// Stroke icons for the editor's toolbars and block menu (24px grid, 1.8 stroke, currentColor).
import { cx } from "@/ui/primitives";

const PATHS = {
  plus: "M12 5v14M5 12h14",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9.5a1.5 1.5 0 100-.01",
  gallery: "M3 6h12v12H3zM18 8v12H6M21 10v12",
  embed: "M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12",
  heading: "M6 5v14M18 5v14M6 12h12",
  subheading: "M7 7v10M15 7v10M7 12h8M19 17h2",
  list: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  olist: "M10 6h10M10 12h10M10 18h10M4 5l1.5-1V9M4 14h2.5L4 18h2.5",
  quote: "M5 7h5v5c0 3-2 5-5 5M14 7h5v5c0 3-2 5-5 5",
  pullquote: "M4 5h16M4 19h16M8 9h3v3c0 2-1 3-3 3M14 9h3v3c0 2-1 3-3 3",
  divider: "M3 12h18M7 7h.01M12 7h.01M17 7h.01M7 17h.01M12 17h.01M17 17h.01",
  button: "M3 8h18v8H3zM8 12h8",
  footnote: "M5 17h9M5 12h9M17 4h3v5M17 9h4",
  link: "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1",
  unlink: "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1M4 4l16 16",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z",
  settings: "M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  left: "M15 6l-6 6 6 6",
  right: "M9 6l6 6-6 6",
  up: "M6 15l6-6 6 6",
  down: "M6 9l6 6 6-6",
  close: "M6 6l12 12M18 6L6 18",
  clear: "M6 18L18 6M8 5h10M12 5l-3 14",
  back: "M19 12H5m6-6l-6 6 6 6",
  grip: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01",
} as const;
export type EditorIconName = keyof typeof PATHS;

export function EditorIcon({ name, className }: { name: EditorIconName; className?: string }) {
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
