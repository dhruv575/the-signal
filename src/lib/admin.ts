// Server-only access to the Worker's signed-in API (worker/src/admin.ts). The session token lives in an
// httpOnly cookie scoped to /admin; it is sent to the Worker as a bearer token and never reaches client code.
import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import type { ActionResult, Viewer } from "./types";

const API = (process.env.SIGNAL_API_URL ?? "https://signal-api.dhruv575.workers.dev").replace(/\/$/, "");
export const SESSION_COOKIE = "signal_session";

export interface ApiReply<T> {
  ok: boolean;
  status: number;
  data: T;
  message: string;
  field?: string;
}

/** Call /admin<path> on the Worker as the signed-in user. Never cached. */
export async function adminApi<T>(path: string, init: { method?: string; json?: unknown; body?: BodyInit; contentType?: string } = {}): Promise<ApiReply<T>> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const headers: Record<string, string> = { accept: "application/json" };
  if (token) headers.authorization = `Bearer ${token}`;
  if (init.json !== undefined) headers["content-type"] = "application/json";
  else if (init.contentType) headers["content-type"] = init.contentType;
  const res = await fetch(`${API}/admin${path}`, {
    method: init.method ?? (init.json !== undefined || init.body ? "POST" : "GET"),
    headers,
    body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as T & { message?: string; field?: string };
  return { ok: res.ok, status: res.status, data, message: data.message ?? `Something went wrong (HTTP ${res.status}).`, field: data.field };
}

/** Turn a Worker reply into an action result; a lost session sends the person to sign in. */
export function result<T>(r: ApiReply<T>): ActionResult<T> {
  if (r.status === 401) redirect("/admin/login");
  if (r.status === 403 && (r.data as { error?: string }).error === "setup_required") redirect("/admin/setup");
  return r.ok ? { ok: true, data: r.data } : { ok: false, message: r.message, ...(r.field ? { field: r.field } : {}) };
}

/** The signed-in user, or null. */
export async function getViewer(): Promise<Viewer | null> {
  if (!(await cookies()).get(SESSION_COOKIE)) return null;
  const r = await adminApi<Viewer>("/me");
  return r.ok ? r.data : null;
}

/** The signed-in user who has finished setup; otherwise to sign-in or setup. */
export async function requireViewer(): Promise<Viewer> {
  const v = await getViewer();
  if (!v) redirect("/admin/login");
  if (v.mustReset) redirect("/admin/setup");
  return v;
}

export async function requireDirector(): Promise<Viewer> {
  const v = await requireViewer();
  if (v.role !== "director") redirect("/admin");
  return v;
}

/** A read for an admin page: the data, or null when it doesn't exist; a lost session goes to sign-in. */
export async function adminRead<T>(path: string): Promise<T | null> {
  const r = await adminApi<T>(path);
  if (r.status === 401) redirect("/admin/login");
  if (r.status === 403) redirect("/admin");
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`admin ${path}: ${r.message}`);
  return r.data;
}
