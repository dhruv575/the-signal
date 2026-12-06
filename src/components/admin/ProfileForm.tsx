"use client";
// One profile editor for three jobs: a member editing themselves, a director editing anyone (plus position,
// status, login email and role), and a director adding someone new. Saves through the server actions.
import { useRouter } from "next/navigation";
import { useActionState, useId, useRef, useState, useTransition, type FormEvent, type KeyboardEvent, type ReactNode } from "react";

import { addMember, changePassword, resetMemberPassword, saveProfile, uploadMemberPhoto, type FormState } from "@/app/admin/actions";
import { SITE_IMAGES } from "@/lib/image";
import { IMAGE_ACCEPT, imageForm } from "@/lib/resize-image";
import { SCHOOLS, type AdminMember, type AdminProject, type DirectorMemberInput, type ProfileInput, type School } from "@/lib/types";
import { ChipGroup, Field, FormMessage, HiddenFileInput, RemovableTag, Select, TextInput, ToggleChip, UsernameHint } from "@/ui/form";
import { Img } from "@/ui/image";
import { Button } from "@/ui/primitives";

const POSITIONS = ["Member", "Co-director", "Alumni"];

type Mode = "self" | "director" | "new";

interface Draft extends DirectorMemberInput {
  gradYearText: string;
}

function initial(m: AdminMember | null): Draft {
  return {
    name: m?.name ?? "",
    gradYear: m?.gradYear ?? null,
    gradYearText: m?.gradYear ? String(m.gradYear) : "",
    pennSchools: (m?.pennSchools ?? []).filter((s): s is School => (SCHOOLS as readonly string[]).includes(s)),
    interests: m?.interests ?? [],
    projects: m?.projects.map((p) => p.slug) ?? [],
    linkedin: m?.linkedin ?? "",
    website: m?.website ?? "",
    instagram: m?.instagram ?? "",
    github: m?.github ?? "",
    personalEmail: m?.personalEmail ?? "",
    position: m?.position ?? "Member",
    active: m?.active ?? true,
    pennEmail: m?.pennEmail ?? "",
    role: m?.role ?? "member",
  };
}

export function ProfileForm({ mode, member, projects }: { mode: Mode; member: AdminMember | null; projects: AdminProject[] }) {
  const router = useRouter();
  const [d, setD] = useState<Draft>(() => initial(member));
  const [saving, startSave] = useTransition();
  const [status, setStatus] = useState<{ tone: "error" | "done"; text: string; field?: string } | null>(null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((x) => ({ ...x, [k]: v }));
    setStatus(null);
  };
  const director = mode !== "self";
  const err = (f: string) => (status?.tone === "error" && status.field === f ? status.text : null);

  function submit(e: FormEvent) {
    e.preventDefault();
    const year = d.gradYearText.trim();
    if (year && !/^\d{4}$/.test(year)) {
      setStatus({ tone: "error", text: "Use a year like 2027.", field: "gradYear" });
      return;
    }
    const profile: ProfileInput = {
      name: d.name,
      gradYear: year ? Number(year) : null,
      pennSchools: d.pennSchools,
      interests: d.interests,
      projects: d.projects,
      linkedin: d.linkedin || null,
      website: d.website || null,
      instagram: d.instagram || null,
      github: d.github || null,
      personalEmail: d.personalEmail || null,
    };
    const input: ProfileInput | DirectorMemberInput = director
      ? { ...profile, position: d.position, active: d.active, pennEmail: d.pennEmail || null, role: d.role }
      : profile;
    startSave(async () => {
      if (mode === "new") {
        const r = await addMember(input as DirectorMemberInput);
        if (r.ok) router.push(`/admin/people/${r.data.slug}?added=1`);
        else setStatus({ tone: "error", text: r.message, field: r.field });
        return;
      }
      const r = await saveProfile(member!.slug, input);
      setStatus(r.ok ? { tone: "done", text: "Saved. The team page shows it now." } : { tone: "error", text: r.message, field: r.field });
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      {member ? <PhotoPicker member={member} /> : null}

      <Section title="About you" mode={mode}>
        <Field id="name" label="Name" error={err("name")}>
          {(p) => <TextInput {...p} value={d.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" required />}
        </Field>
        <Field id="gradYear" label="Class of" hint="The year you graduate (or did)." error={err("gradYear")}>
          {(p) => (
            <TextInput
              {...p}
              value={d.gradYearText}
              onChange={(e) => set("gradYearText", e.target.value.replace(/\D/g, "").slice(0, 4))}
              inputMode="numeric"
              autoComplete="off"
              placeholder="2027"
              className="max-w-32"
            />
          )}
        </Field>
        <ChipGroup legend="Schools" hint="Pick every school you're in.">
          {SCHOOLS.map((s) => (
            <ToggleChip
              key={s}
              checked={d.pennSchools.includes(s)}
              onChange={(on) =>
                set(
                  "pennSchools",
                  SCHOOLS.filter((x) => (x === s ? on : d.pennSchools.includes(x))),
                )
              }
            >
              {s === "College" ? "College (CAS)" : s}
            </ToggleChip>
          ))}
        </ChipGroup>
        <TagInput
          label="Into"
          hint="Press Enter or type a comma after each one. These show on your card."
          values={d.interests}
          onChange={(v) => set("interests", v)}
        />
      </Section>

      <Section title="Projects" mode={mode}>
        <ChipGroup legend="What you've worked on" hint="Each one shows as a sticker on the card, linking to the project.">
          {projects.map((p) => (
            <ToggleChip
              key={p.slug}
              checked={d.projects.includes(p.slug)}
              onChange={(on) => set("projects", on ? [...d.projects, p.slug] : d.projects.filter((x) => x !== p.slug))}
            >
              {p.title}
            </ToggleChip>
          ))}
        </ChipGroup>
      </Section>

      <Section title="Links" mode={mode}>
        <Field id="linkedin" label="LinkedIn" error={err("linkedin")}>
          {(p) => (
            <TextInput
              {...p}
              value={d.linkedin ?? ""}
              onChange={(e) => set("linkedin", e.target.value)}
              type="url"
              inputMode="url"
              placeholder="linkedin.com/in/…"
            />
          )}
        </Field>
        <Field id="instagram" label="Instagram username" error={err("instagram")}>
          {(p) => (
            <TextInput
              {...p}
              value={d.instagram ?? ""}
              onChange={(e) => set("instagram", e.target.value)}
              autoCapitalize="none"
              spellCheck={false}
              placeholder="@"
            />
          )}
        </Field>
        <Field id="website" label="Website" error={err("website")}>
          {(p) => <TextInput {...p} value={d.website ?? ""} onChange={(e) => set("website", e.target.value)} type="url" inputMode="url" />}
        </Field>
        <Field id="github" label="GitHub" error={err("github")}>
          {(p) => (
            <TextInput {...p} value={d.github ?? ""} onChange={(e) => set("github", e.target.value)} type="url" inputMode="url" placeholder="github.com/…" />
          )}
        </Field>
      </Section>

      <Section title={director ? "Login and role" : "Email"} mode={mode}>
        {director ? (
          <>
            <Field
              id="pennEmail"
              label="Penn email (signs in with this)"
              hint={member && !member.pennEmail ? "Adding one creates their login with the shared default password." : undefined}
              error={err("pennEmail")}
            >
              {(p) => (
                <TextInput
                  {...p}
                  value={d.pennEmail ?? ""}
                  onChange={(e) => set("pennEmail", e.target.value)}
                  type="email"
                  inputMode="email"
                  spellCheck={false}
                />
              )}
            </Field>
            <Field id="position" label="Position" hint="Co-directors and other titles show above Members on the team page.">
              {(p) => <TextInput {...p} value={d.position} onChange={(e) => set("position", e.target.value)} list="positions" className="max-w-64" />}
            </Field>
            <datalist id="positions">
              {POSITIONS.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </datalist>
            <Field id="role" label="Admin access" hint="Directors can edit anyone, add people, manage projects and publish articles.">
              {(p) => (
                <Select {...p} value={d.role} onChange={(e) => set("role", e.target.value === "director" ? "director" : "member")} className="max-w-64">
                  <option value="member">Member</option>
                  <option value="director">Director</option>
                </Select>
              )}
            </Field>
            <ChipGroup legend="Status">
              <ToggleChip checked={d.active} onChange={(on) => set("active", on)}>
                Current member
              </ToggleChip>
            </ChipGroup>
          </>
        ) : null}
        <Field id="personalEmail" label="Personal email" hint="Only the co-directors see it. Use one you'll keep after Penn." error={err("personalEmail")}>
          {(p) => (
            <TextInput
              {...p}
              value={d.personalEmail ?? ""}
              onChange={(e) => set("personalEmail", e.target.value)}
              type="email"
              inputMode="email"
              autoComplete="email"
              spellCheck={false}
            />
          )}
        </Field>
      </Section>

      <div className="sticky bottom-0 z-10 -mx-gutter flex flex-wrap items-center gap-4 border-t border-line bg-bg px-gutter py-3 pb-safe-3 md:static md:mx-0 md:border-0 md:bg-transparent md:px-0">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : mode === "new" ? "Add person" : "Save changes"}
        </Button>
        {status && !status.field ? <FormMessage tone={status.tone}>{status.text}</FormMessage> : null}
        {status?.field ? <FormMessage>Check the highlighted field above.</FormMessage> : null}
      </div>
    </form>
  );
}

function Section({ title, mode, children }: { title: string; mode: Mode; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-mode={mode} className="rounded-lg border border-line p-5 md:p-6">
      <h2 id={id} className="mb-5 text-16 font-semibold">
        {title}
      </h2>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}

/** Free-text tags: Enter or comma adds one, each removable. */
function TagInput({ label, hint, values, onChange }: { label: string; hint: string; values: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState("");
  const add = (raw: string) => {
    const parts = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length) onChange([...new Set([...values, ...parts])].slice(0, 20));
    setText("");
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add(text);
    } else if (e.key === "Backspace" && !text && values.length) onChange(values.slice(0, -1));
  };
  return (
    <div className="flex flex-col gap-2">
      <Field id="interests" label={label} hint={hint}>
        {(p) => (
          <TextInput
            {...p}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKey}
            onBlur={() => add(text)}
            enterKeyHint="done"
            placeholder="film photography, beli"
          />
        )}
      </Field>
      {values.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label={`${label}: ${values.length}`}>
          {values.map((v) => (
            <li key={v}>
              <RemovableTag onRemove={() => onChange(values.filter((x) => x !== v))} label={`Remove ${v}`}>
                {v}
              </RemovableTag>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function PhotoPicker({ member }: { member: AdminMember }) {
  const input = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState(member.photo);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, startUpload] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function pick(file: File | undefined) {
    if (!file) return;
    setError(null);
    // Chrome can't show HEIC directly; those upload without the instant preview.
    if (!/\.(heic|heif)$/i.test(file.name) && !/hei[cf]/.test(file.type)) setPreview(URL.createObjectURL(file));
    startUpload(async () => {
      try {
        const r = await uploadMemberPhoto(member.slug, await imageForm(file));
        if (r.ok) setPhoto(r.data.photo);
        else setError(r.message);
      } catch (e) {
        setError(e instanceof Error ? e.message : "That image couldn't be uploaded.");
      } finally {
        setPreview(null);
      }
    });
  }

  return (
    <div className="flex items-center gap-5">
      <span className="relative block size-20 shrink-0 overflow-hidden rounded-full border border-line md:size-24">
        {preview ? (
          // oxlint-disable-next-line app/img-reserve-size -- a local blob: preview inside a sized box while uploading; next/image can't load blob: URLs
          <img src={preview} alt="" className="absolute inset-0 size-full object-cover opacity-60" />
        ) : (
          <Img src={photo ?? SITE_IMAGES.memberDefault} alt={photo ? member.name : ""} fill sizes="96px" />
        )}
      </span>
      <div className="flex flex-col items-start gap-2">
        <HiddenFileInput ref={input} accept={IMAGE_ACCEPT} onFile={pick} />
        <Button variant="secondary" size="sm" onClick={() => input.current?.click()} disabled={busy}>
          {busy ? "Uploading…" : photo ? "Change photo" : "Add a photo"}
        </Button>
        <p className="text-13 text-muted">A clear, square-ish photo of your face works best.</p>
        {error ? <FormMessage>{error}</FormMessage> : null}
      </div>
    </div>
  );
}

/** Change your own password (current + new twice). */
export function PasswordForm({ pennEmail }: { pennEmail: string }) {
  const [state, action, pending] = useActionState<FormState & { done?: boolean }, FormData>(changePassword, {});
  const err = (f: string) => (state.field === f ? state.message : null);
  return (
    <form action={action} className="flex flex-col gap-5">
      <UsernameHint value={pennEmail} />
      <Field id="current" label="Current password" error={err("current")}>
        {(p) => <TextInput {...p} name="current" type="password" autoComplete="current-password" required />}
      </Field>
      <Field id="new-password" label="New password" hint="At least 7 characters." error={err("password")}>
        {(p) => <TextInput {...p} name="password" type="password" autoComplete="new-password" minLength={7} required />}
      </Field>
      <Field id="confirm" label="Type it again" error={err("confirm")}>
        {(p) => <TextInput {...p} name="confirm" type="password" autoComplete="new-password" minLength={7} required />}
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Changing…" : "Change password"}
        </Button>
        {state.done ? <FormMessage tone="done">Password changed. Other devices are signed out.</FormMessage> : null}
        {state.message && !state.field ? <FormMessage>{state.message}</FormMessage> : null}
      </div>
    </form>
  );
}

/** Director: send someone back to the shared default password. Two taps, no browser dialog. */
export function ResetPasswordButton({ slug, name }: { slug: string; name: string }) {
  const [armed, setArmed] = useState(false);
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: "error" | "done"; text: string } | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        variant="secondary"
        disabled={busy}
        onClick={() => {
          if (!armed) {
            setArmed(true);
            return;
          }
          start(async () => {
            const r = await resetMemberPassword(slug);
            setArmed(false);
            setMsg(
              r.ok
                ? { tone: "done", text: `${name} can sign in with the shared password again and will choose a new one.` }
                : { tone: "error", text: r.message },
            );
          });
        }}
      >
        {armed ? `Yes, reset ${name.split(" ")[0]}'s password` : "Reset password"}
      </Button>
      {armed ? (
        <Button variant="ghost" onClick={() => setArmed(false)}>
          Cancel
        </Button>
      ) : null}
      {msg ? <FormMessage tone={msg.tone}>{msg.text}</FormMessage> : null}
    </div>
  );
}
