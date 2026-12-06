// Plain text of an article document, for descriptions, word counts and reading time. Pure: client and server.
import type { DocNode } from "./types";

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** Plain text of a document (headings, paragraphs and captions joined by blank lines). */
export function docText(doc: DocNode | null | undefined): string {
  if (!doc) return "";
  const blocks: string[] = [];
  const inline = (n: DocNode): string => (n.type === "text" ? (n.text ?? "") : n.type === "hardBreak" ? " " : (n.content ?? []).map(inline).join(""));
  const walk = (n: DocNode) => {
    if (n.type === "paragraph" || n.type === "heading" || n.type === "pullQuote") {
      const t = inline(n).trim();
      if (t) blocks.push(t);
    } else if (n.type === "figure" || n.type === "gallery") {
      const c = str(n.attrs?.caption).trim();
      if (c) blocks.push(c);
    } else (n.content ?? []).forEach(walk);
  };
  walk(doc);
  return blocks.join("\n\n");
}

/** Words in a document or a Markdown string. */
export function wordCount(source: DocNode | string | null | undefined): number {
  const text = typeof source === "string" ? source.replace(/[#>*_`[\]()!-]/g, " ") : docText(source);
  return text.split(/\s+/).filter(Boolean).length;
}

/** Minutes to read at 230 words a minute (at least 1). */
export function readingMinutes(source: DocNode | string | null | undefined): number {
  return Math.max(1, Math.round(wordCount(source) / 230));
}
