"use client";
// The editor's panels: article settings (link, summary, bylines, search and share previews, removal) and the
// publish dialog. Both are native <dialog>s: Escape closes, focus is trapped, the scrim closes (mobile-web M9).
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { imageUrl } from "@/lib/image";
import { POST_LIMITS, type PostStatus } from "@/lib/types";
import { Img } from "@/ui/image";
import { Button, buttonClass, cx } from "@/ui/primitives";
import { Field, FieldInput, FieldTextArea } from "@/ui/writing";

import { EditorIcon } from "./icons";

export const SITE_ORIGIN = "https://www.thesign.al";

/** Settings the editor keeps beside the document. */
export interface Meta {
  title: string;
  subtitle: string;
  slug: string;
  /** The slug was typed by hand; until then it follows the title. */
  slugEdited: boolean;
  summary: string;
  cover: string | null;
  seoTitle: string;
  seoDescription: string;
  authors: string[];
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ'’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, POST_LIMITS.slug)
    .replace(/-$/, "");
}

function Sheet({
  open,
  onClose,
  label,
  kind,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  kind: "side" | "center";
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // The dialog element is the external system: open and close it to match `open`.
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    // Clicks on the backdrop land on the dialog itself and close it; Escape is the dialog's own keyboard close.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- backdrop click; Escape closes natively
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={cx("editor-dialog", kind === "side" ? "editor-dialog-side" : "editor-dialog-center")}
    >
      <div className="flex max-h-full flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-2">
          <h2 className="text-17 font-semibold tracking-n010">{label}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className={buttonClass("ghost", "icon")}>
            <EditorIcon name="close" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>
        {footer ? <footer className="border-t border-line px-5 py-3 pb-safe-12">{footer}</footer> : null}
      </div>
    </dialog>
  );
}

// ---------- Bylines ----------

function BylinePicker({ members, value, onChange }: { members: { slug: string; name: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  const [q, setQ] = useState("");
  const names = new Map(members.map((m) => [m.slug, m.name]));
  const query = q.trim().toLowerCase();
  const matches = query ? members.filter((m) => !value.includes(m.slug) && m.name.toLowerCase().includes(query)).slice(0, 6) : [];
  const move = (i: number, by: number) => {
    const next = [...value];
    const [s] = next.splice(i, 1);
    if (s === undefined) return;
    next.splice(i + by, 0, s);
    onChange(next);
  };
  return (
    <div className="flex flex-col gap-2">
      <ol className="flex flex-col gap-1" aria-label="Bylines, in order">
        {value.map((slug, i) => (
          <li key={slug} className="flex items-center gap-1 rounded-sm bg-surface pl-3">
            <span className="flex-1 text-15">{names.get(slug) ?? slug}</span>
            <button
              type="button"
              aria-label={`Move ${names.get(slug) ?? slug} earlier`}
              disabled={i === 0}
              onClick={() => move(i, -1)}
              className={buttonClass("ghost", "icon")}
            >
              <EditorIcon name="up" className="size-4" />
            </button>
            <button
              type="button"
              aria-label={`Move ${names.get(slug) ?? slug} later`}
              disabled={i === value.length - 1}
              onClick={() => move(i, 1)}
              className={buttonClass("ghost", "icon")}
            >
              <EditorIcon name="down" className="size-4" />
            </button>
            <button
              type="button"
              aria-label={`Remove ${names.get(slug) ?? slug}`}
              disabled={value.length === 1}
              onClick={() => onChange(value.filter((s) => s !== slug))}
              className={buttonClass("ghost", "icon")}
            >
              <EditorIcon name="close" className="size-4" />
            </button>
          </li>
        ))}
      </ol>
      <FieldInput
        id="byline-search"
        type="search"
        placeholder="Add someone: type a name"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Add a byline"
        autoComplete="off"
      />
      {matches.length > 0 ? (
        <ul className="flex flex-col" aria-label="Matching members">
          {matches.map((m) => (
            <li key={m.slug}>
              <button
                type="button"
                onClick={() => {
                  onChange([...value, m.slug]);
                  setQ("");
                }}
                className={buttonClass("ghost", "md", "w-full rounded-sm")}
              >
                <EditorIcon name="plus" className="size-4" />
                {m.name}
              </button>
            </li>
          ))}
        </ul>
      ) : query ? (
        <p className="text-13 text-muted">No member named "{q}".</p>
      ) : null}
    </div>
  );
}

// ---------- Settings ----------

interface SettingsProps {
  open: boolean;
  onClose: () => void;
  meta: Meta;
  slug: string;
  onMeta: (patch: Partial<Meta>) => void;
  members: { slug: string; name: string }[];
  /** First words of the body, used where the summary is empty. */
  excerpt: string;
  status: PostStatus;
  changed: boolean;
  canPublish: boolean;
  error: { field?: string; message: string } | null;
  busy: boolean;
  onDiscard: () => void;
  onUnpublish: () => void;
  onDelete: () => void;
}

export function SettingsSheet(p: SettingsProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const m = p.meta;
  const description = m.seoDescription || m.summary || p.excerpt;
  const seoTitle = m.seoTitle || m.title || "Untitled";
  const err = (f: string) => (p.error?.field === f ? p.error.message : undefined);
  const cover = imageUrl(m.cover);
  return (
    <Sheet open={p.open} onClose={p.onClose} label="Article settings" kind="side">
      <div className="flex flex-col gap-7">
        <Field label="Link" htmlFor="post-slug" error={err("slug")} hint={<span className="break-all">{`thesign.al/articles/${p.slug || "…"}`}</span>}>
          <FieldInput
            id="post-slug"
            value={p.slug}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            invalid={!!err("slug")}
            onChange={(e) => p.onMeta({ slug: slugify(e.target.value.replace(/\s/g, "-")) || "", slugEdited: e.target.value.length > 0 })}
          />
        </Field>
        <Field
          label="Summary"
          htmlFor="post-summary"
          count={{ n: m.summary.length, max: POST_LIMITS.summary }}
          hint="One or two sentences for the articles list."
        >
          <FieldTextArea id="post-summary" rows={3} maxLength={POST_LIMITS.summary} value={m.summary} onChange={(e) => p.onMeta({ summary: e.target.value })} />
        </Field>
        <div className="flex flex-col gap-1.5">
          <h3 className="text-14 font-medium">Bylines</h3>
          {err("authors") ? <p className="text-13 text-danger">{err("authors")}</p> : null}
          <BylinePicker members={p.members} value={m.authors} onChange={(authors) => p.onMeta({ authors })} />
        </div>

        <section aria-labelledby="seo-heading" className="flex flex-col gap-4">
          <h3 id="seo-heading" className="text-16 font-semibold">
            Search and sharing
          </h3>
          <Field
            label="Search title"
            htmlFor="post-seo-title"
            count={{ n: m.seoTitle.length, max: POST_LIMITS.seoTitle }}
            hint="Leave empty to use the article title."
          >
            <FieldInput
              id="post-seo-title"
              maxLength={POST_LIMITS.seoTitle}
              placeholder={m.title}
              value={m.seoTitle}
              onChange={(e) => p.onMeta({ seoTitle: e.target.value })}
            />
          </Field>
          <Field
            label="Search description"
            htmlFor="post-seo-desc"
            count={{ n: m.seoDescription.length, max: POST_LIMITS.seoDescription }}
            hint="Leave empty to use the summary."
          >
            <FieldTextArea
              id="post-seo-desc"
              rows={3}
              maxLength={POST_LIMITS.seoDescription}
              placeholder={m.summary || p.excerpt}
              value={m.seoDescription}
              onChange={(e) => p.onMeta({ seoDescription: e.target.value })}
            />
          </Field>
          <figure aria-label="Search result preview" className="rounded-sm border border-line p-4">
            <p className="text-13 text-muted">thesign.al › articles › {p.slug || "…"}</p>
            <p className="mt-1 text-18 leading-130 text-accent clamp-2">{seoTitle} | The Signal</p>
            <p className="mt-1 text-14 leading-140 text-muted-strong clamp-2">{description || "Add a summary so search results say what this is about."}</p>
          </figure>
          <figure aria-label="Share card preview" className="overflow-hidden rounded-sm border border-line">
            <span className="relative block aspect-1200/630 bg-surface">
              {cover ? (
                <Img src={m.cover} alt="" fill sizes="400px" />
              ) : (
                <span className="flex h-full items-center justify-center px-6 text-center text-14 text-muted">
                  No cover yet: the site's red cover card is used.
                </span>
              )}
            </span>
            <span className="block p-3">
              <span className="block text-13 text-muted">thesign.al</span>
              <span className="block text-15 font-semibold clamp-2">{seoTitle}</span>
              <span className="block text-13 text-muted-strong clamp-2">{description}</span>
            </span>
          </figure>
        </section>

        <section aria-labelledby="remove-heading" className="flex flex-col gap-3">
          <h3 id="remove-heading" className="text-16 font-semibold">
            Remove or undo
          </h3>
          {p.status !== "draft" && p.changed ? (
            <div className="flex flex-col items-start gap-1">
              <Button variant="secondary" disabled={p.busy} onClick={p.onDiscard}>
                Discard unpublished changes
              </Button>
              <p className="text-13 text-muted">Goes back to the version that is live now.</p>
            </div>
          ) : null}
          {p.status !== "draft" && p.canPublish ? (
            <div className="flex flex-col items-start gap-1">
              <Button variant="secondary" disabled={p.busy} onClick={p.onUnpublish}>
                {p.status === "scheduled" ? "Cancel schedule" : "Unpublish"}
              </Button>
              <p className="text-13 text-muted">Takes it off the site and keeps it here as a draft.</p>
            </div>
          ) : null}
          {p.status === "draft" || p.canPublish ? (
            confirmDelete ? (
              <div role="alert" className="flex flex-col gap-2 rounded-sm bg-surface p-3">
                <p className="text-15">Delete this {p.status === "draft" ? "draft" : "article"} for good? This can't be undone.</p>
                <div className="flex gap-2">
                  <Button variant="primary" disabled={p.busy} onClick={p.onDelete}>
                    Delete it
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                    Keep it
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="ghost" onClick={() => setConfirmDelete(true)} className="self-start">
                <EditorIcon name="trash" className="size-4" />
                Delete {p.status === "draft" ? "draft" : "article"}
              </Button>
            )
          ) : null}
        </section>
      </div>
    </Sheet>
  );
}

// ---------- Publish ----------

interface PublishProps {
  open: boolean;
  onClose: () => void;
  slug: string;
  status: PostStatus;
  changed: boolean;
  busy: boolean;
  error: string | null;
  done: { slug: string; publishedAt: string; future: boolean } | null;
  onPublish: (at: string | null) => void;
}

/** "2026-12-06T09:30" for a datetime-local input, in the browser's time zone. */
function localInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function PublishDialog(p: PublishProps) {
  const [mode, setMode] = useState<"now" | "later">("now");
  const [when, setWhen] = useState("");
  const [min, setMin] = useState("");
  const live = p.status !== "draft";
  const url = `${SITE_ORIGIN}/articles/${p.slug || "…"}`;
  // Both are "YYYY-MM-DDTHH:MM" local times, so they compare as strings.
  const scheduledOk = !!when && when > min;
  if (p.done) {
    const future = p.done.future;
    return (
      <Sheet open={p.open} onClose={p.onClose} label={future ? "Scheduled" : "Published"} kind="center">
        <div className="flex flex-col items-start gap-4">
          <p className="text-17 leading-150">{future ? `It goes live ${formatWhen(p.done.publishedAt)}.` : "It's live on the site."}</p>
          <p className="text-14 break-all text-muted">{`${SITE_ORIGIN}/articles/${p.done.slug}`}</p>
          <div className="flex flex-wrap gap-2">
            {future ? null : (
              <Link href={`/articles/${p.done.slug}`} target="_blank" rel="noopener noreferrer" className={buttonClass("primary")}>
                View the article
              </Link>
            )}
            <Button variant="secondary" onClick={p.onClose}>
              Keep editing
            </Button>
          </div>
        </div>
      </Sheet>
    );
  }
  return (
    <Sheet
      open={p.open}
      onClose={p.onClose}
      label={live ? "Update the article" : "Publish"}
      kind="center"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={p.onClose}>
            Not yet
          </Button>
          <Button
            variant="primary"
            disabled={p.busy || (mode === "later" && !scheduledOk)}
            onClick={() => p.onPublish(mode === "later" ? new Date(when).toISOString() : null)}
          >
            {p.busy ? "Publishing…" : mode === "later" ? "Schedule" : live ? "Publish changes" : "Publish now"}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <div>
          <p className="text-14 text-muted">It will be at</p>
          <p className="text-15 font-medium break-all">{url}</p>
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-14 font-medium">When</legend>
          <label className="flex min-h-tap items-center gap-3 text-15">
            {/* oxlint-disable-next-line app/no-raw-controls -- a native radio, styled by the browser */}
            <input type="radio" name="when" checked={mode === "now"} onChange={() => setMode("now")} className="size-4 accent-accent" />
            Now
          </label>
          <label className="flex min-h-tap items-center gap-3 text-15">
            {/* oxlint-disable-next-line app/no-raw-controls -- a native radio, styled by the browser */}
            <input
              type="radio"
              name="when"
              checked={mode === "later"}
              onChange={() => {
                setMode("later");
                setMin(localInput(new Date()));
              }}
              className="size-4 accent-accent"
            />
            At a time I pick
          </label>
          {mode === "later" ? (
            <FieldInput type="datetime-local" aria-label="Publish at" min={min} value={when} onChange={(e) => setWhen(e.target.value)} className="mt-1" />
          ) : null}
          {mode === "later" && when && !scheduledOk ? <p className="text-13 text-danger">Pick a time in the future.</p> : null}
          {mode === "later" ? <p className="text-13 text-muted">Scheduled articles appear on the site within the hour after that time.</p> : null}
        </fieldset>
        {live && p.changed ? <p className="text-14 text-muted-strong">Your unpublished changes replace what is live now.</p> : null}
        {p.error ? (
          <p role="alert" className="text-14 text-danger">
            {p.error}
          </p>
        ) : null}
      </div>
    </Sheet>
  );
}
