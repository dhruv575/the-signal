// Server-side reads from the signal-api Worker (D1). Every getter is cached with 'use cache' and tagged,
// so pages prerender as static HTML and refresh hourly (or on revalidateTag). Never call from client code.
import { cacheLife, cacheTag } from "next/cache";

import {
  type ApiList,
  type Confession,
  type Person,
  type PersonCard,
  type Photo,
  type Post,
  type PostCard,
  type Project,
  type Member,
  projectPath,
} from "./types";

const API = (process.env.SIGNAL_API_URL ?? "https://signal-api.dhruv575.workers.dev").replace(/\/$/, "");

/** GET a JSON path; 404 -> null. Other failures throw so a bad response is never cached. */
async function get<T>(path: string): Promise<T | null> {
  const res = await fetch(`${API}${path}`, { headers: { accept: "application/json" } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`signal-api ${path}: HTTP ${res.status}`);
  return (await res.json()) as T;
}
async function list<T>(path: string): Promise<T[]> {
  return (await get<ApiList<T>>(path))?.items ?? [];
}

export async function getPeople(): Promise<PersonCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("people");
  return list<PersonCard>("/api/people");
}

export async function getPerson(slug: string): Promise<Person | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("people", `person:${slug}`);
  return get<Person>(`/api/people/${encodeURIComponent(slug)}`);
}

export async function getMembers(): Promise<Member[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("members");
  return list<Member>("/api/members");
}

export async function getProjects(): Promise<Project[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("projects");
  return list<Project>("/api/projects");
}

/** A project with a page on this site (href /projects/<slug>), or null. */
export async function getProjectPage(slug: string): Promise<Project | null> {
  return (await getProjects()).find((p) => p.slug === slug && p.href === projectPath(p.slug)) ?? null;
}

export async function getConfessions(): Promise<Confession[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("confessions");
  return list<Confession>("/api/confessions");
}

export async function getPosts(): Promise<PostCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("posts");
  return list<PostCard>("/api/posts");
}

export async function getPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("posts", `post:${slug}`);
  return get<Post>(`/api/posts/${encodeURIComponent(slug)}`);
}

export async function getPhotos(): Promise<Photo[]> {
  "use cache";
  cacheLife("days");
  cacheTag("photos");
  return list<Photo>("/api/photos");
}
