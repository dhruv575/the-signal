// The body of an article: an editor document (DocNode, written in /admin) rendered through a strict allowlist of
// nodes and marks, or the Markdown of an older post. Unknown nodes render their children (or nothing), links are
// limited to http(s), mailto and site paths, and embeds are rebuilt from their parsed id (lib/embeds.ts).
import Link from "next/link";
import type { ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";

import { embedSrc } from "@/lib/embeds";
import { IMG_ORIGIN } from "@/lib/image";
import type { DocNode } from "@/lib/types";
import { Img } from "@/ui/image";
import { buttonClass, cx } from "@/ui/primitives";

/** A link target that is safe to render, or null. */
export function safeHref(href: unknown): string | null {
  if (typeof href !== "string") return null;
  const h = href.trim();
  if (/^https?:\/\/[^\s]+$/i.test(h) || /^mailto:[^\s]+$/i.test(h)) return h;
  if (/^\/(?!\/)[^\s]*$/.test(h) || /^#[\w-]+$/.test(h)) return h;
  return null;
}
const isExternal = (h: string) => /^(https?:|mailto:)/i.test(h);

function SmartLink({ href, children, className }: { href: string; children?: ReactNode; className?: string }) {
  return isExternal(href) ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

function MarkdownLink({ href, children }: { href?: string; children?: ReactNode }) {
  const safe = safeHref(href);
  return safe ? <SmartLink href={safe}>{children}</SmartLink> : <>{children}</>;
}
/** Markdown images: `![caption](src "1600x640")`; the title, when it is WxH, reserves the image's box. */
function MarkdownImage({ src, alt, title }: { src?: string | Blob; alt?: string; title?: string }) {
  if (typeof src !== "string") return null;
  // next/image only loads our own image host; anything else stays a plain link.
  if (!src.startsWith(`${IMG_ORIGIN}/img/`)) {
    const href = safeHref(src);
    return href ? <SmartLink href={href}>{alt || "Image"}</SmartLink> : null;
  }
  const [, w, h] = /^(\d+)x(\d+)$/.exec(title ?? "") ?? [];
  return (
    <figure className="post-figure" data-width="normal">
      <Img
        src={src}
        alt={alt ?? ""}
        width={Number(w) || 1600}
        height={Number(h) || 1000}
        sizes={FIGURE_SIZES.normal}
        className="h-auto w-full object-contain"
      />
      {alt ? <figcaption>{alt}</figcaption> : null}
    </figure>
  );
}
/** A paragraph that is only an image becomes the figure itself (a <figure> can't sit inside a <p>). */
function MarkdownParagraph({ node, children }: { node?: { children?: { type: string; tagName?: string }[] }; children?: ReactNode }) {
  const kids = (node?.children ?? []).filter((c) => !(c.type === "text"));
  if (kids.length > 0 && kids.every((c) => c.tagName === "img")) return <>{children}</>;
  return <p>{children}</p>;
}
const MARKDOWN: Components = { a: MarkdownLink, img: MarkdownImage, p: MarkdownParagraph };

interface Ctx {
  /** Footnote texts in document order; a ref's number is its index + 1. */
  notes: string[];
}

const str = (v: unknown) => (typeof v === "string" ? v : "");

function renderText(node: DocNode, key: string): ReactNode {
  let out: ReactNode = node.text ?? "";
  for (const mark of node.marks ?? []) {
    switch (mark.type) {
      case "bold":
        out = <strong>{out}</strong>;
        break;
      case "italic":
        out = <em>{out}</em>;
        break;
      case "underline":
        out = <u>{out}</u>;
        break;
      case "strike":
        out = <s>{out}</s>;
        break;
      case "link": {
        const href = safeHref(mark.attrs?.href);
        if (href) out = <SmartLink href={href}>{out}</SmartLink>;
        break;
      }
      default:
        break;
    }
  }
  return <span key={key}>{out}</span>;
}

function children(nodes: DocNode[] | undefined, ctx: Ctx, prefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  let n = 0;
  for (const node of nodes ?? []) {
    const r = renderNode(node, ctx, `${prefix}.${n++}`);
    if (r !== null) out.push(r);
  }
  return out;
}

/** Image sizes: articles are at most the reading width (~680px); "wide" and "full" figures break out of it. */
const FIGURE_SIZES = {
  normal: "(min-width: 760px) 680px, 100vw",
  wide: "(min-width: 1000px) 920px, 100vw",
  full: "100vw",
} as const;

function renderNode(node: DocNode, ctx: Ctx, key: string): ReactNode {
  const a = node.attrs ?? {};
  switch (node.type) {
    case "text":
      return renderText(node, key);
    case "paragraph": {
      const kids = children(node.content, ctx, key);
      return kids.length > 0 ? <p key={key}>{kids}</p> : null;
    }
    case "heading": {
      const level = Math.min(4, Math.max(2, Number(a.level) || 2));
      const Tag = `h${level}` as "h2" | "h3" | "h4";
      return <Tag key={key}>{children(node.content, ctx, key)}</Tag>;
    }
    case "blockquote":
      return <blockquote key={key}>{children(node.content, ctx, key)}</blockquote>;
    case "bulletList":
      return <ul key={key}>{children(node.content, ctx, key)}</ul>;
    case "orderedList": {
      const start = Number(a.start) || 1;
      return (
        <ol key={key} start={start === 1 ? undefined : start}>
          {children(node.content, ctx, key)}
        </ol>
      );
    }
    case "listItem":
      return <li key={key}>{children(node.content, ctx, key)}</li>;
    case "horizontalRule":
      return <hr key={key} />;
    case "hardBreak":
      return <br key={key} />;
    case "pullQuote":
      return (
        <aside key={key} className="post-pullquote">
          <p>{children(node.content, ctx, key)}</p>
        </aside>
      );
    case "figure": {
      const src = str(a.src);
      if (!src) return null;
      const width = a.width === "wide" || a.width === "full" ? a.width : "normal";
      const w = Number(a.naturalWidth) || 0;
      const h = Number(a.naturalHeight) || 0;
      const caption = str(a.caption);
      return (
        <figure key={key} className="post-figure" data-width={width}>
          {w && h ? (
            <Img src={src} alt={str(a.alt)} width={w} height={h} sizes={FIGURE_SIZES[width]} className="h-auto w-full" />
          ) : (
            <span className="relative block aspect-3/2">
              <Img src={src} alt={str(a.alt)} fill sizes={FIGURE_SIZES[width]} className="object-contain" />
            </span>
          )}
          {caption ? <figcaption>{caption}</figcaption> : null}
        </figure>
      );
    }
    case "gallery": {
      const images = (Array.isArray(a.images) ? a.images : []).filter((i): i is { src: string; alt?: string } => typeof i?.src === "string" && !!i.src);
      if (images.length === 0) return null;
      const caption = str(a.caption);
      return (
        <figure key={key} className="post-gallery" data-count={Math.min(images.length, 4)}>
          <ul>
            {images.map((img) => (
              <li key={img.src} className="relative aspect-square">
                <Img src={img.src} alt={str(img.alt)} fill sizes="(min-width: 760px) 340px, 50vw" />
              </li>
            ))}
          </ul>
          {caption ? <figcaption>{caption}</figcaption> : null}
        </figure>
      );
    }
    case "embed": {
      const frame = embedSrc(str(a.provider), str(a.id), str(a.url));
      if (!frame) return null;
      return (
        <div key={key} className="post-embed" data-aspect={frame.aspect ?? "fixed"} data-provider={str(a.provider)}>
          <iframe
            src={frame.src}
            title={frame.title}
            loading="lazy"
            height={frame.height ?? undefined}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            // oxlint-disable-next-line react/iframe-missing-sandbox -- embedSrc only builds third-party player URLs, so same-origin can't reach this page
            sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
          />
        </div>
      );
    }
    case "button": {
      const href = safeHref(a.href);
      const label = str(a.label);
      if (!href || !label) return null;
      return (
        <p key={key} className="post-button">
          <SmartLink href={href} className={buttonClass("primary")}>
            {label}
          </SmartLink>
        </p>
      );
    }
    case "footnote": {
      const text = str(a.text).trim();
      if (!text) return null;
      ctx.notes.push(text);
      const n = ctx.notes.length;
      return (
        <sup key={key} id={`fnref-${n}`} className="post-fnref">
          <a href={`#fn-${n}`} aria-label={`Footnote ${n}`}>
            {n}
          </a>
        </sup>
      );
    }
    default:
      // Unknown nodes: keep their text, drop their markup.
      return node.content ? <span key={key}>{children(node.content, ctx, key)}</span> : null;
  }
}

function Footnotes({ notes }: { notes: string[] }) {
  if (notes.length === 0) return null;
  return (
    <section aria-label="Footnotes" className="post-footnotes">
      <ol>
        {notes.map((text, i) => (
          // oxlint-disable-next-line app/no-index-key -- footnotes are numbered by position; the list never reorders
          <li key={i} id={`fn-${i + 1}`}>
            {text}{" "}
            <a href={`#fnref-${i + 1}`} aria-label={`Back to footnote ${i + 1} in the text`}>
              ↩
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** An article body: the editor document if there is one, else the Markdown of an older post. */
export function PostBody({ doc, markdown, className }: { doc: DocNode | null; markdown?: string | null; className?: string }) {
  if (!doc) {
    return (
      <div className={cx("prose post-body", className)}>
        <ReactMarkdown components={MARKDOWN}>{markdown ?? ""}</ReactMarkdown>
      </div>
    );
  }
  const ctx: Ctx = { notes: [] };
  const body = children(doc.content, ctx, "b");
  return (
    <div className={cx("prose post-body", className)}>
      {body}
      <Footnotes notes={ctx.notes} />
    </div>
  );
}

export { docText, readingMinutes, wordCount } from "@/lib/doc-text";
