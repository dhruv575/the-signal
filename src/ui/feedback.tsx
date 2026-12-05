// Empty states and static skeleton blocks (ui U21, web-responsiveness R1-R3).
import type { ReactNode } from "react";

import { cx } from "./primitives";

/** An empty state that gives a next step, never a dashed box. */
export function EmptyAction({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-lg bg-surface-subtle px-5 py-6">
      <p className="text-16 font-medium">{title}</p>
      {body ? <p className="max-w-reading text-15 leading-150 text-muted">{body}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

/** A static placeholder lane with the loaded element's geometry (no shimmer, R2). */
export function SkeletonBlock({ className }: { className?: string }) {
  return <span aria-hidden className={cx("block rounded-sm bg-surface", className)} />;
}

/** Wraps a loading region: one status announcement, inert content (R4). */
export function LoadingRegion({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="status" aria-busy="true" aria-label={label}>
      <div inert>{children}</div>
    </div>
  );
}
