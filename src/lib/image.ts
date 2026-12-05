import type { ImageRef } from "./types";

/** Origin that serves R2 objects at /img/<key> (the signal-api Worker). Public: used by client components too. */
export const IMG_ORIGIN = process.env.NEXT_PUBLIC_SIGNAL_IMG_URL ?? "https://signal-api.dhruv575.workers.dev";

/** Resolve an ImageRef (R2 key or absolute legacy URL) to a URL next/image can load. */
export function imageUrl(ref: ImageRef | null | undefined): string | null {
  if (!ref) return null;
  if (/^https?:\/\//.test(ref)) return ref;
  return `${IMG_ORIGIN}/img/${ref.split("/").map(encodeURIComponent).join("/")}`;
}

/** Site illustrations and photos that used to live in the repo, now in R2 under site/. */
export const SITE_IMAGES = {
  logo: "site/logo512.png",
  /** Filler portrait for members without a photo (scripts/make-member-default.ts). */
  memberDefault: "members/default.jpg",
  loveStatue: "site/love2.svg",
  confessions1: "site/conf1.jpg",
  confessions2: "site/conf2.jpg",
  stickyNotes: "site/stickynote.svg",
  squirrelsCards: "site/squirrelscards.svg",
} as const;
