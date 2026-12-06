// The editor's schema. It must match what components/PostBody.tsx renders: StarterKit's text blocks and marks
// (without code), plus figure, gallery, embed, pullQuote, button and footnote. Node views live in nodeviews.tsx.
import { mergeAttributes, Node, type Extensions } from "@tiptap/core";
import { Placeholder } from "@tiptap/extensions";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";

import { ButtonView, EmbedView, FigureView, FootnoteView, GalleryView } from "./nodeviews";

/** Uploads an image file and returns its R2 key with its pixel size. */
export type Uploader = (file: File) => Promise<{ key: string; width: number; height: number }>;

/** What image blocks need from the editor: the uploader and somewhere to report a failed upload. */
export interface ImageOptions {
  upload: Uploader | null;
  notify: (message: string) => void;
}
const imageOptions = (): ImageOptions => ({ upload: null, notify: () => {} });

/** Let inputs inside node views receive their own keys and clicks. */
const stopForFields = ({ event }: { event: Event }) => {
  const t = event.target as HTMLElement | null;
  return !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "BUTTON" || !!t.closest("[data-node-controls]"));
};

export interface FigureAttrs {
  src: string | null;
  alt: string;
  caption: string;
  width: "normal" | "wide" | "full";
  naturalWidth: number | null;
  naturalHeight: number | null;
  /** Set while the image is uploading (never published: PostBody skips figures without src). */
  uploadId: string | null;
}

export const Figure = Node.create<ImageOptions>({
  name: "figure",
  group: "block",
  atom: true,
  draggable: true,
  addOptions: imageOptions,
  addAttributes: () => ({
    src: { default: null },
    alt: { default: "" },
    caption: { default: "" },
    width: { default: "normal" },
    naturalWidth: { default: null },
    naturalHeight: { default: null },
    uploadId: { default: null, rendered: false },
  }),
  parseHTML: () => [{ tag: "figure.post-figure" }, { tag: "img[src]", getAttrs: (el) => ({ src: el.getAttribute("src"), alt: el.getAttribute("alt") ?? "" }) }],
  renderHTML: ({ HTMLAttributes }) => ["figure", mergeAttributes(HTMLAttributes, { class: "post-figure" })],
  addNodeView() {
    return ReactNodeViewRenderer(FigureView, { stopEvent: stopForFields });
  },
});

export interface GalleryImage {
  src: string | null;
  alt: string;
  uploadId?: string | null;
}

export const Gallery = Node.create<ImageOptions>({
  name: "gallery",
  group: "block",
  atom: true,
  draggable: true,
  addOptions: imageOptions,
  addAttributes: () => ({ images: { default: [] }, caption: { default: "" } }),
  parseHTML: () => [{ tag: "figure.post-gallery" }],
  renderHTML: ({ HTMLAttributes }) => ["figure", mergeAttributes(HTMLAttributes, { class: "post-gallery" })],
  addNodeView() {
    return ReactNodeViewRenderer(GalleryView, { stopEvent: stopForFields });
  },
});

export const Embed = Node.create({
  name: "embed",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes: () => ({ provider: { default: null }, id: { default: null }, url: { default: "" } }),
  parseHTML: () => [{ tag: "div.post-embed" }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes, { class: "post-embed" })],
  addNodeView() {
    return ReactNodeViewRenderer(EmbedView, { stopEvent: stopForFields });
  },
});

export const PullQuote = Node.create({
  name: "pullQuote",
  group: "block",
  content: "inline*",
  defining: true,
  parseHTML: () => [{ tag: "aside.post-pullquote" }],
  renderHTML: ({ HTMLAttributes }) => ["aside", mergeAttributes(HTMLAttributes, { class: "post-pullquote" }), ["p", 0]],
});

export const ButtonBlock = Node.create({
  name: "button",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes: () => ({ label: { default: "" }, href: { default: "" } }),
  parseHTML: () => [{ tag: "p.post-button" }],
  renderHTML: ({ HTMLAttributes }) => ["p", mergeAttributes(HTMLAttributes, { class: "post-button" })],
  addNodeView() {
    return ReactNodeViewRenderer(ButtonView, { stopEvent: stopForFields });
  },
});

export const Footnote = Node.create({
  name: "footnote",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  addAttributes: () => ({ text: { default: "" } }),
  parseHTML: () => [{ tag: "sup.post-fnref" }],
  renderHTML: ({ HTMLAttributes }) => ["sup", mergeAttributes(HTMLAttributes, { class: "post-fnref" })],
  addNodeView() {
    return ReactNodeViewRenderer(FootnoteView, { stopEvent: stopForFields, as: "span" });
  },
});

/** "---" on its own line already makes a divider (StarterKit); "/" opens the block menu (menus.tsx). */
export function buildExtensions(upload: Uploader, notify: (message: string) => void): Extensions {
  return [
    StarterKit.configure({
      heading: { levels: [2, 3, 4] },
      code: false,
      codeBlock: false,
      link: {
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        defaultProtocol: "https",
        protocols: ["http", "https", "mailto"],
        isAllowedUri: (url, ctx) => /^(https?:|mailto:|\/(?!\/)|#)/i.test(url) && ctx.defaultValidate(url),
      },
    }),
    Placeholder.configure({
      includeChildren: false,
      placeholder: ({ node, editor }) => {
        if (node.type.name === "heading") return "Heading";
        if (node.type.name === "pullQuote") return "A line worth pulling out";
        return editor.isEmpty ? "Tell the story. Press / for images, embeds and more." : "Press / for blocks";
      },
    }),
    Figure.configure({ upload, notify }),
    Gallery.configure({ upload, notify }),
    Embed,
    PullQuote,
    ButtonBlock,
    Footnote,
  ];
}
