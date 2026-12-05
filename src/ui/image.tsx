// The one image component (web-responsiveness R11, ui U22): next/image over an ImageRef, a reserved box,
// and a generated fallback (initials on a quiet fill) when there is no picture or it fails to load.
import NextImage from "next/image";

import { imageUrl } from "@/lib/image";
import type { ImageRef } from "@/lib/types";

import { cx } from "./primitives";

type Box = { fill: true; sizes: string; width?: never; height?: never } | { fill?: false; width: number; height: number; sizes?: string };

type ImgProps = Box & {
  src: ImageRef | null | undefined;
  alt: string;
  /** Text for the generated fallback (a name gives initials). */
  fallback?: string;
  /** Only the LCP image: preloaded and eager (R11). */
  lcp?: boolean;
  /** A transparent person cutout: no fill behind it, contained and standing on the bottom edge. */
  cutout?: boolean;
  /** Layout, radius and object-fit only (ui U4). */
  className?: string;
};

export function initials(name: string): string {
  const parts = name
    .replace(/[^\p{L}\s-]/gu, "")
    .split(/[\s-]+/)
    .filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "")).toUpperCase() || "S";
}

export function Img({ src, alt, fallback, lcp, cutout, className, ...box }: ImgProps) {
  const url = imageUrl(src);
  const fit = className?.includes("object-") ? "" : "object-cover";
  if (!url) {
    return (
      <span
        // Decorative when alt is empty (the card's link already names the person).
        {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
        className={cx(
          "flex items-center justify-center bg-image-fallback text-muted-strong select-none",
          box.fill ? "absolute inset-0" : "inline-flex",
          className,
        )}
      >
        <span aria-hidden className="text-20 font-medium tracking-n020">
          {initials(fallback ?? alt)}
        </span>
      </span>
    );
  }
  return (
    <NextImage
      src={url}
      alt={alt}
      {...box}
      preload={lcp}
      loading={lcp ? "eager" : "lazy"}
      fetchPriority={lcp ? "high" : undefined}
      unoptimized={url.endsWith(".svg")}
      className={cx(cutout ? "object-contain object-bottom" : `bg-image-fallback ${fit}`, className)}
    />
  );
}
