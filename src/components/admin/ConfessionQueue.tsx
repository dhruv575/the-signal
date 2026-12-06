"use client";
// The moderation queue: each confession with its flags and the one or two actions that make sense for its tab.
// A decision moves it out of the list straight away (and back, with the error, if the save fails).
import { useState, useTransition } from "react";

import { reviewConfession } from "@/app/admin/actions";
import type { Submission, SubmissionStatus } from "@/lib/types";
import { EmptyAction } from "@/ui/feedback";
import { FormMessage } from "@/ui/form";
import { Button, Sep } from "@/ui/primitives";

import { ADMIN_LIST } from "./AdminShell";

const ACTIONS: Record<SubmissionStatus, { to: SubmissionStatus; label: string; primary?: boolean }[]> = {
  pending: [
    { to: "approved", label: "Approve", primary: true },
    { to: "rejected", label: "Reject" },
  ],
  approved: [{ to: "rejected", label: "Take it down" }],
  rejected: [
    { to: "approved", label: "Approve after all" },
    { to: "pending", label: "Back to waiting" },
  ],
};

const EMPTY: Record<SubmissionStatus, { title: string; body: string }> = {
  pending: { title: "Nothing waiting", body: "New confessions from the site show up here." },
  approved: { title: "None approved yet", body: "Approved confessions join the wall on the Confessions page." },
  rejected: { title: "Nothing rejected", body: "Rejected confessions stay here in case you change your mind." },
};

/** SQLite's "YYYY-MM-DD HH:MM:SS" (UTC), as a short Eastern time. */
const when = (s: string) =>
  new Date(`${s.replace(" ", "T")}Z`).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });

export function ConfessionQueue({ status, items: initial }: { status: SubmissionStatus; items: Submission[] }) {
  const [items, setItems] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  const decide = (s: Submission, to: SubmissionStatus) => {
    setError(null);
    setItems((list) => list.filter((x) => x.id !== s.id));
    start(async () => {
      const r = await reviewConfession(s.id, to);
      if (!r.ok) {
        setError(r.message);
        setItems((list) => [s, ...list]);
      }
    });
  };

  if (items.length === 0) return <EmptyAction title={EMPTY[status].title} body={EMPTY[status].body} />;
  return (
    <div className="flex flex-col gap-4">
      {error ? <FormMessage>{error}</FormMessage> : null}
      <ul className={ADMIN_LIST}>
        {items.map((s) => (
          <li key={s.id} className="flex flex-col gap-3 p-4 md:p-5">
            <p className="text-16 leading-150 break-words">{s.body}</p>
            <div className="flex flex-wrap items-center gap-2 text-13 text-muted">
              <span>{when(s.createdAt)}</span>
              {s.reviewer && s.reviewedAt ? (
                <span>
                  <Sep />
                  {status === "approved" ? "approved" : "reviewed"} by {s.reviewer}
                </span>
              ) : null}
              {s.flags.map((f) => (
                <span key={f} className="rounded-full bg-surface px-2 py-0.5 font-medium text-fg">
                  {f}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {ACTIONS[status].map((a) => (
                <Button key={a.to} size="sm" variant={a.primary ? "primary" : "secondary"} onClick={() => decide(s, a.to)}>
                  {a.label}
                </Button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
