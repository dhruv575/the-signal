"use client";
// Directors edit a project: its name, link (on or off the site), sticker badge, cover, order, and whether it is
// listed on /projects. Unlisted projects can still be tagged on member cards.
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";

import { saveProject, uploadImage } from "@/app/admin/actions";
import { BADGE_OPTIONS, BadgeArt } from "@/components/Stickers";
import { IMAGE_ACCEPT, imageForm } from "@/lib/resize-image";
import type { AdminProject, ProjectInput } from "@/lib/types";
import { ChipGroup, Field, FormMessage, HiddenFileInput, TextArea, TextInput, ToggleChip } from "@/ui/form";
import { Img } from "@/ui/image";
import { Button, cx } from "@/ui/primitives";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export function ProjectForm({ project, nextSort }: { project: AdminProject | null; nextSort: number }) {
  const router = useRouter();
  const [p, setP] = useState<ProjectInput>(
    () => project ?? { slug: "", title: "", subtitle: "", description: "", href: "", cover: null, badge: null, period: "", sort: nextSort, published: false },
  );
  const [slugEdited, setSlugEdited] = useState(Boolean(project));
  const [saving, startSave] = useTransition();
  const [status, setStatus] = useState<{ tone: "error" | "done"; text: string; field?: string } | null>(null);
  const set = <K extends keyof ProjectInput>(k: K, v: ProjectInput[K]) => {
    setP((x) => ({ ...x, [k]: v, ...(k === "title" && !slugEdited ? { slug: slugify(String(v)) } : {}) }));
    setStatus(null);
  };
  const err = (f: string) => (status?.tone === "error" && status.field === f ? status.text : null);

  function submit(e: FormEvent) {
    e.preventDefault();
    startSave(async () => {
      const r = await saveProject(p);
      if (!r.ok) setStatus({ tone: "error", text: r.message, field: r.field });
      else if (!project) router.push(`/admin/projects/${p.slug}?added=1`);
      else setStatus({ tone: "done", text: "Saved." });
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      <section aria-label="Project" className="rounded-lg border border-line p-5 md:p-6">
        <div className="flex flex-col gap-5">
          <Field id="title" label="Name" error={err("title")}>
            {(a) => <TextInput {...a} value={p.title} onChange={(e) => set("title", e.target.value)} required />}
          </Field>
          {project ? null : (
            <Field id="slug" label="Short name" hint="Used to tag people. Lowercase letters, numbers and dashes; can't change later." error={err("slug")}>
              {(a) => (
                <TextInput
                  {...a}
                  value={p.slug}
                  onChange={(e) => {
                    setSlugEdited(true);
                    set("slug", slugify(e.target.value));
                  }}
                  autoCapitalize="none"
                  spellCheck={false}
                />
              )}
            </Field>
          )}
          <Field id="subtitle" label="One line" hint="Shown under the name on its card.">
            {(a) => <TextInput {...a} value={p.subtitle} onChange={(e) => set("subtitle", e.target.value)} />}
          </Field>
          <Field id="period" label="When" hint='When it ran, like "Fall 2026" or "2018 to 2020".'>
            {(a) => <TextInput {...a} value={p.period} onChange={(e) => set("period", e.target.value)} />}
          </Field>
          <Field id="description" label="About it">
            {(a) => <TextArea {...a} value={p.description} onChange={(e) => set("description", e.target.value)} rows={4} />}
          </Field>
          <Field
            id="href"
            label="Link"
            hint="A page on this site (/confessions, or /projects/its-short-name for a project page with its videos and photos) or anywhere else (https://…). Leave empty if it has none yet."
            error={err("href")}
          >
            {(a) => (
              <TextInput {...a} value={p.href} onChange={(e) => set("href", e.target.value.trim())} inputMode="url" spellCheck={false} placeholder="https://" />
            )}
          </Field>
          <ChipGroup legend="Visibility">
            <ToggleChip checked={p.published} onChange={(on) => set("published", on)}>
              Listed on the Projects page
            </ToggleChip>
          </ChipGroup>
          <Field id="sort" label="Order" hint="Lower numbers come first.">
            {(a) => (
              <TextInput
                {...a}
                value={String(p.sort)}
                onChange={(e) => set("sort", Number(e.target.value.replace(/\D/g, "")) || 0)}
                inputMode="numeric"
                className="max-w-24"
              />
            )}
          </Field>
        </div>
      </section>

      <section aria-labelledby="badge-legend" className="rounded-lg border border-line p-5 md:p-6">
        <fieldset>
          <legend id="badge-legend" className="mb-1 text-16 font-semibold">
            Sticker
          </legend>
          <p className="mb-5 text-14 text-muted">Shows on the cards of everyone tagged with this project.</p>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
            {[{ key: "", label: "Name on a label" }, ...BADGE_OPTIONS].map((o) => {
              const on = (p.badge ?? "") === o.key;
              return (
                <label
                  key={o.key || "label"}
                  className={cx(
                    "press flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border p-2 text-center text-12 transition-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
                    on ? "border-fg bg-surface font-medium" : "border-transparent text-muted hover:bg-surface-subtle",
                  )}
                >
                  {/* oxlint-disable-next-line app/no-raw-controls -- a radio drawn as a sticker card (the label is the control); visually hidden, focus shown on the card */}
                  <input type="radio" name="badge" value={o.key} checked={on} onChange={() => set("badge", o.key || null)} className="sr-only" />
                  <BadgeArt badge={o.key || null} title={p.title || "Project"} className="h-12 w-auto max-w-full" />
                  <span>
                    {on ? "✓ " : ""}
                    {o.label}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </section>

      <section aria-labelledby="cover-title" className="rounded-lg border border-line p-5 md:p-6">
        <h2 id="cover-title" className="mb-1 text-16 font-semibold">
          Cover photo
        </h2>
        <p className="mb-5 text-14 text-muted">The picture on its card on the Projects page.</p>
        <CoverPicker cover={p.cover} title={p.title} onChange={(c) => set("cover", c)} />
      </section>

      <div className="sticky bottom-0 z-10 -mx-gutter flex flex-wrap items-center gap-4 border-t border-line bg-bg px-gutter py-3 pb-safe-3 md:static md:mx-0 md:border-0 md:bg-transparent md:px-0">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : project ? "Save project" : "Add project"}
        </Button>
        {status && !status.field ? <FormMessage tone={status.tone}>{status.text}</FormMessage> : null}
        {status?.field ? <FormMessage>Check the highlighted field above.</FormMessage> : null}
      </div>
    </form>
  );
}

function CoverPicker({ cover, title, onChange }: { cover: string | null; title: string; onChange: (key: string | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  function pick(file: File | undefined) {
    if (!file) return;
    setError(null);
    start(async () => {
      try {
        const r = await uploadImage(await imageForm(file, { kind: "project" }));
        if (r.ok) onChange(r.data.key);
        else setError(r.message);
      } catch (e) {
        setError(e instanceof Error ? e.message : "That image couldn't be uploaded.");
      }
    });
  }
  return (
    <div className="flex flex-col items-start gap-4">
      {cover ? (
        <span className="relative block aspect-4/3 w-full max-w-sm overflow-hidden rounded-md border border-line">
          <Img src={cover} alt={title} fill sizes="384px" />
        </span>
      ) : null}
      <HiddenFileInput ref={input} accept={IMAGE_ACCEPT} onFile={pick} />
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => input.current?.click()} disabled={busy}>
          {busy ? "Uploading…" : cover ? "Change photo" : "Add a photo"}
        </Button>
        {cover ? (
          <Button variant="ghost" onClick={() => onChange(null)}>
            Remove
          </Button>
        ) : null}
      </div>
      {error ? <FormMessage>{error}</FormMessage> : null}
    </div>
  );
}
