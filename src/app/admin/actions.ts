"use server";
import { updateTag } from "next/cache";
// Every change made in /admin goes through these actions: they forward to the Worker as the signed-in user, then
// refresh the cached pages that show the change (updateTag: the next visit waits for fresh data).
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { adminApi, result, SESSION_COOKIE } from "@/lib/admin";
import type { ActionResult, DirectorMemberInput, PostDraft, ProfileInput, ProjectInput, SubmissionStatus } from "@/lib/types";

/** Form state for useActionState forms. */
export interface FormState {
  message?: string;
  field?: string;
  /** What was typed (never passwords), so the form can refill after React resets it. */
  values?: Record<string, string>;
}

const str = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" ? v : "";
};

// ---- Signing in ----

export async function signIn(_prev: FormState, form: FormData): Promise<FormState> {
  const r = await adminApi<{ token: string; expiresAt: string; mustReset: boolean }>("/login", {
    json: { email: str(form, "email"), password: str(form, "password") },
  });
  if (!r.ok) return { message: r.message, values: { email: str(form, "email") } };
  (await cookies()).set(SESSION_COOKIE, r.data.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    expires: new Date(r.data.expiresAt),
  });
  redirect(r.data.mustReset ? "/admin/setup" : safeNext(str(form, "next")));
}

/** Only return to a path inside /admin after signing in. */
function safeNext(next: string): string {
  return /^\/admin(\/[\w\-/]*)?$/.test(next) && !next.startsWith("/admin/login") ? next : "/admin";
}

export async function signOut(): Promise<void> {
  await adminApi("/logout", { method: "POST" });
  (await cookies()).delete({ name: SESSION_COOKIE, path: "/admin" });
  redirect("/admin/login");
}

/** First sign-in: a new password and a personal email. */
export async function finishSetup(_prev: FormState, form: FormData): Promise<FormState> {
  const password = str(form, "password");
  const values = { personalEmail: str(form, "personalEmail") };
  if (password !== str(form, "confirm")) return { message: "The two passwords don't match.", field: "confirm", values };
  const r = await adminApi("/setup", { json: { password, personalEmail: values.personalEmail } });
  if (r.status === 401) redirect("/admin/login");
  if (!r.ok) return { message: r.message, field: r.field, values };
  redirect("/admin?welcome=1");
}

export async function changePassword(_prev: FormState, form: FormData): Promise<FormState & { done?: boolean }> {
  const password = str(form, "password");
  if (password !== str(form, "confirm")) return { message: "The two new passwords don't match.", field: "confirm" };
  const r = result(await adminApi("/password", { json: { current: str(form, "current"), password } }));
  return r.ok ? { done: true } : { message: r.message, field: r.field };
}

// ---- Profiles ----

function refreshMembers() {
  updateTag("members");
}

export async function saveProfile(slug: string, input: ProfileInput | DirectorMemberInput): Promise<ActionResult> {
  const r = result(await adminApi(`/members/${encodeURIComponent(slug)}`, { method: "PUT", json: input }));
  if (r.ok) refreshMembers();
  return r.ok ? { ok: true, data: {} } : r;
}

export async function addMember(input: DirectorMemberInput): Promise<ActionResult<{ slug: string }>> {
  const r = result(await adminApi<{ slug: string }>("/members", { json: input }));
  if (r.ok) refreshMembers();
  return r;
}

export async function resetMemberPassword(slug: string): Promise<ActionResult> {
  const r = result(await adminApi(`/members/${encodeURIComponent(slug)}/reset-password`, { method: "POST" }));
  return r.ok ? { ok: true, data: {} } : r;
}

/** Image uploads arrive as FormData ("file"); the browser has already resized them (lib/resize-image.ts). */
function fileOf(form: FormData): File | null {
  const f = form.get("file");
  return f instanceof File && f.size > 0 ? f : null;
}

export async function uploadMemberPhoto(slug: string, form: FormData): Promise<ActionResult<{ photo: string }>> {
  const file = fileOf(form);
  if (!file) return { ok: false, message: "Choose an image first." };
  const r = result(await adminApi<{ photo: string }>(`/members/${encodeURIComponent(slug)}/photo`, { body: await file.arrayBuffer(), contentType: file.type }));
  if (r.ok) refreshMembers();
  return r;
}

// ---- Projects ----

export async function saveProject(input: ProjectInput): Promise<ActionResult> {
  const r = result(await adminApi(`/projects/${encodeURIComponent(input.slug)}`, { method: "PUT", json: input }));
  if (r.ok) {
    updateTag("projects");
    refreshMembers();
  }
  return r.ok ? { ok: true, data: {} } : r;
}

/** Article and project images: returns the R2 key to store in the document. */
export async function uploadImage(form: FormData): Promise<ActionResult<{ key: string }>> {
  const file = fileOf(form);
  if (!file) return { ok: false, message: "Choose an image first." };
  const kind = str(form, "kind") === "project" ? "project" : "post";
  return result(await adminApi<{ key: string }>(`/uploads?kind=${kind}`, { body: await file.arrayBuffer(), contentType: file.type }));
}

// ---- Articles ----

export async function newPost(): Promise<void> {
  const r = result(await adminApi<{ id: number }>("/posts", { method: "POST" }));
  if (!r.ok) throw new Error(r.message);
  redirect(`/admin/posts/${r.data.id}`);
}

/** Autosave. The live article is untouched, so nothing public is refreshed. */
export async function saveDraft(id: number, draft: PostDraft): Promise<ActionResult<{ updatedAt: string }>> {
  return result(await adminApi<{ updatedAt: string }>(`/posts/${id}`, { method: "PUT", json: draft }));
}

function refreshPosts(slug?: string) {
  updateTag("posts");
  if (slug) updateTag(`post:${slug}`);
}

/** Publish now (at = null) or schedule for a time (ISO). Directors only; the Worker checks. */
export async function publishPost(
  id: number,
  draft: PostDraft,
  at: string | null,
  previousSlug?: string,
): Promise<ActionResult<{ slug: string; publishedAt: string }>> {
  const r = result(await adminApi<{ slug: string; publishedAt: string }>(`/posts/${id}/publish`, { json: { draft, at } }));
  if (r.ok) {
    refreshPosts(r.data.slug);
    if (previousSlug && previousSlug !== r.data.slug) updateTag(`post:${previousSlug}`);
  }
  return r;
}

export async function unpublishPost(id: number, slug: string): Promise<ActionResult> {
  const r = result(await adminApi(`/posts/${id}/unpublish`, { method: "POST" }));
  if (r.ok) refreshPosts(slug);
  return r.ok ? { ok: true, data: {} } : r;
}

/** Drop unpublished edits on a live article and go back to what is published. */
export async function discardDraft(id: number): Promise<ActionResult> {
  const r = result(await adminApi(`/posts/${id}/discard`, { method: "POST" }));
  return r.ok ? { ok: true, data: {} } : r;
}

export async function deletePost(id: number, slug: string): Promise<ActionResult> {
  const r = result(await adminApi(`/posts/${id}`, { method: "DELETE" }));
  if (!r.ok) return r;
  refreshPosts(slug);
  redirect("/admin/posts");
}

// ---- Confessions ----

/** Approve (onto the wall), reject, or send back to the queue. Directors only; the Worker checks. */
export async function reviewConfession(id: number, status: SubmissionStatus): Promise<ActionResult> {
  const r = result(await adminApi(`/confessions/${id}`, { json: { status } }));
  if (r.ok) updateTag("confessions");
  return r.ok ? { ok: true, data: {} } : r;
}
