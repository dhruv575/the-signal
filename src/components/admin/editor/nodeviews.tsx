"use client";
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";

import { EMBED_LABELS, embedSrc, parseEmbed, type EmbedProvider } from "@/lib/embeds";
// How the editor draws its custom blocks: the same look as the published article (styles/article.css), plus
// controls that appear when the block is selected or has focus (data-node-controls).
import { IMAGE_ACCEPT } from "@/lib/resize-image";
import { Img } from "@/ui/image";
import { buttonClass, cx } from "@/ui/primitives";
import { InlineInput, WritingArea } from "@/ui/writing";

import type { FigureAttrs, GalleryImage, ImageOptions } from "./extensions";
import { EditorIcon, type EditorIconName } from "./icons";

const WIDTHS: { value: FigureAttrs["width"]; label: string }[] = [
  { value: "normal", label: "Text width" },
  { value: "wide", label: "Wide" },
  { value: "full", label: "Full width" },
];

/** A small labelled icon button for block controls. */
function ControlButton({
  icon,
  label,
  onClick,
  pressed,
  disabled,
}: {
  icon: EditorIconName;
  label: string;
  onClick: () => void;
  pressed?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={buttonClass("ghost", "icon", "rounded-sm")}
    >
      <EditorIcon name={icon} className="size-4.5" />
    </button>
  );
}

function Uploading({ label }: { label: string }) {
  return (
    <span role="status" className="editor-uploading">
      {label}
    </span>
  );
}

/** A hidden file picker opened from a visible button, inside the tap (mobile-web M2). */
function useFilePicker(multiple: boolean, onFiles: (files: File[]) => void) {
  const ref = useRef<HTMLInputElement>(null);
  const input = (
    <input
      ref={ref}
      type="file"
      accept={IMAGE_ACCEPT}
      multiple={multiple}
      hidden
      onChange={(e: ChangeEvent<HTMLInputElement>) => {
        const files = [...(e.target.files ?? [])];
        e.target.value = "";
        if (files.length > 0) onFiles(files);
      }}
    />
  );
  return { input, open: () => ref.current?.click() };
}

export function FigureView({ node, updateAttributes, deleteNode, selected, extension }: NodeViewProps) {
  const a = node.attrs as FigureAttrs;
  const opts = extension.options as ImageOptions;
  const [busy, setBusy] = useState(false);
  const picker = useFilePicker(false, (files) => {
    const file = files[0];
    if (!file || !opts.upload) return;
    setBusy(true);
    opts.upload(file).then(
      (r) => {
        setBusy(false);
        updateAttributes({ src: r.key, naturalWidth: r.width || null, naturalHeight: r.height || null });
      },
      (err: unknown) => {
        setBusy(false);
        opts.notify(err instanceof Error ? err.message : "That image couldn't be uploaded.");
      },
    );
  });
  const sizes = a.width === "normal" ? "680px" : "100vw";
  return (
    <NodeViewWrapper as="figure" className="post-figure editor-block" data-width={a.width} data-selected={selected || undefined} data-drag-handle>
      {!a.src || busy ? (
        <Uploading label="Uploading image…" />
      ) : a.naturalWidth && a.naturalHeight ? (
        <Img src={a.src} alt={a.alt} width={a.naturalWidth} height={a.naturalHeight} sizes={sizes} className="h-auto w-full" />
      ) : (
        <span className="relative block aspect-3/2">
          <Img src={a.src} alt={a.alt} fill sizes={sizes} className="object-contain" />
        </span>
      )}
      <div contentEditable={false} data-node-controls className="editor-controls">
        <div role="group" aria-label="Image width" className="flex">
          {WIDTHS.map((w) => (
            <button
              key={w.value}
              type="button"
              aria-pressed={a.width === w.value}
              onClick={() => updateAttributes({ width: w.value })}
              className={buttonClass(a.width === w.value ? "secondary" : "ghost", "sm", "rounded-sm")}
            >
              {w.label}
            </button>
          ))}
        </div>
        <InlineInput
          aria-label="Alt text: describe the image for screen readers"
          placeholder="Alt text (describe the image)"
          value={a.alt}
          onChange={(e) => updateAttributes({ alt: e.target.value })}
          className="flex-1 basis-48"
        />
        <div className="flex">
          <ControlButton icon="image" label="Replace image" onClick={picker.open} />
          <ControlButton icon="trash" label="Remove image" onClick={deleteNode} />
        </div>
        {picker.input}
      </div>
      <figcaption contentEditable={false} data-node-controls>
        <WritingArea
          variant="caption"
          aria-label="Caption"
          placeholder="Add a caption (optional)"
          value={a.caption}
          onValue={(v) => updateAttributes({ caption: v })}
        />
      </figcaption>
    </NodeViewWrapper>
  );
}

export function GalleryView({ node, editor, getPos, updateAttributes, deleteNode, selected, extension }: NodeViewProps) {
  const images = (node.attrs.images ?? []) as GalleryImage[];
  const caption = String(node.attrs.caption ?? "");
  const opts = extension.options as ImageOptions;
  const [pending, setPending] = useState(0);
  // Uploads finish after other edits: read the gallery's images as they are then, not as they were.
  const currentImages = () => {
    const at = getPos();
    const n = typeof at === "number" ? editor.state.doc.nodeAt(at) : null;
    return (n?.attrs.images ?? []) as GalleryImage[];
  };
  const picker = useFilePicker(true, (files) => {
    if (!opts.upload) return;
    setPending((n) => n + files.length);
    for (const file of files) {
      opts.upload(file).then(
        (r) => {
          setPending((n) => n - 1);
          updateAttributes({ images: [...currentImages(), { src: r.key, alt: "" }] });
        },
        (err: unknown) => {
          setPending((n) => n - 1);
          opts.notify(err instanceof Error ? err.message : "That image couldn't be uploaded.");
        },
      );
    }
  });
  const move = (i: number, by: number) => {
    const next = [...images];
    const [item] = next.splice(i, 1);
    if (!item) return;
    next.splice(i + by, 0, item);
    updateAttributes({ images: next });
  };
  const remove = (i: number) => {
    const next = images.filter((_, j) => j !== i);
    if (next.length === 0) deleteNode();
    else updateAttributes({ images: next });
  };
  const shown = images.length + pending;
  return (
    <NodeViewWrapper
      as="figure"
      className="post-gallery editor-block"
      data-count={Math.min(Math.max(shown, 2), 4)}
      data-selected={selected || undefined}
      data-drag-handle
    >
      <ul>
        {images.map((img, i) => (
          <li key={img.src ?? img.uploadId ?? `slot-${String(i)}`} className="relative aspect-square">
            {img.src ? <Img src={img.src} alt={img.alt} fill sizes="340px" /> : <Uploading label="Uploading…" />}
            <div contentEditable={false} data-node-controls className="editor-gallery-controls">
              <ControlButton icon="left" label={`Move image ${i + 1} earlier`} disabled={i === 0} onClick={() => move(i, -1)} />
              <ControlButton icon="right" label={`Move image ${i + 1} later`} disabled={i === images.length - 1} onClick={() => move(i, 1)} />
              <ControlButton icon="trash" label={`Remove image ${i + 1}`} onClick={() => remove(i)} />
            </div>
          </li>
        ))}
        {Array.from({ length: pending }, (_, i) => (
          // oxlint-disable-next-line app/no-index-key -- placeholders for uploads in flight, identical and unordered
          <li key={`pending-${i}`} className="relative aspect-square">
            <Uploading label="Uploading…" />
          </li>
        ))}
      </ul>
      <div contentEditable={false} data-node-controls className="editor-controls">
        <button type="button" onClick={picker.open} className={buttonClass("secondary", "sm")}>
          <EditorIcon name="plus" className="size-4" />
          Add images
        </button>
        <ControlButton icon="trash" label="Remove gallery" onClick={deleteNode} />
        {picker.input}
      </div>
      <figcaption contentEditable={false} data-node-controls>
        <WritingArea
          variant="caption"
          aria-label="Gallery caption"
          placeholder="Add a caption (optional)"
          value={caption}
          onValue={(v) => updateAttributes({ caption: v })}
        />
      </figcaption>
    </NodeViewWrapper>
  );
}

export function EmbedView({ node, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const provider = node.attrs.provider as string | null;
  const id = node.attrs.id as string | null;
  const [link, setLink] = useState(String(node.attrs.url ?? ""));
  const [error, setError] = useState<string | null>(null);
  const frame = provider && id ? embedSrc(provider, id) : null;
  const submit = () => {
    const e = parseEmbed(link);
    if (!e) {
      setError("Paste a link from YouTube, Vimeo, Spotify, SoundCloud, Apple Music, X, Instagram or TikTok.");
      return;
    }
    setError(null);
    updateAttributes({ provider: e.provider, id: e.id, url: e.url });
  };
  if (!frame) {
    return (
      <NodeViewWrapper className="editor-block editor-embed-form" data-selected={selected || undefined}>
        <div contentEditable={false} data-node-controls className="flex flex-col gap-2">
          <p className="font-sans text-15 font-medium">Embed a video, song or post</p>
          <div className="flex gap-2">
            <InlineInput
              aria-label="Link to embed"
              type="url"
              inputMode="url"
              enterKeyHint="done"
              autoFocus
              placeholder="https://www.youtube.com/watch?v=…"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  submit();
                }
              }}
            />
            <button type="button" onClick={submit} className={buttonClass("primary", "sm")}>
              Embed
            </button>
            <ControlButton icon="trash" label="Remove embed" onClick={deleteNode} />
          </div>
          {error ? (
            <p role="alert" className="font-sans text-13 text-danger">
              {error}
            </p>
          ) : null}
        </div>
      </NodeViewWrapper>
    );
  }
  return (
    <NodeViewWrapper
      className="post-embed editor-block"
      data-aspect={frame.aspect ?? "fixed"}
      data-provider={provider}
      data-selected={selected || undefined}
      data-drag-handle
    >
      <div className="relative">
        <iframe
          src={frame.src}
          title={frame.title}
          height={frame.height ?? undefined}
          loading="lazy"
          // oxlint-disable-next-line react/iframe-missing-sandbox -- the src is always a third-party player origin, never ours, so same-origin can't reach this page
          sandbox="allow-scripts allow-same-origin allow-presentation"
          tabIndex={-1}
        />
        {/* Clicks select the block instead of playing it, so it can be moved or removed. */}
        <span aria-hidden className="editor-embed-shield" />
      </div>
      <div contentEditable={false} data-node-controls className="editor-controls">
        <span className="font-sans text-14 text-muted">{EMBED_LABELS[provider as EmbedProvider]}</span>
        <button type="button" onClick={() => updateAttributes({ provider: null, id: null })} className={buttonClass("ghost", "sm")}>
          Change link
        </button>
        <ControlButton icon="trash" label="Remove embed" onClick={deleteNode} />
      </div>
    </NodeViewWrapper>
  );
}

export function ButtonView({ node, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const label = String(node.attrs.label ?? "");
  const href = String(node.attrs.href ?? "");
  const empty = !label || !href;
  return (
    <NodeViewWrapper className="post-button editor-block" data-selected={selected || empty || undefined} data-drag-handle>
      <span className={cx(buttonClass("primary"), "pointer-events-none")}>{label || "Button label"}</span>
      <div contentEditable={false} data-node-controls className="editor-controls">
        <InlineInput
          aria-label="Button label"
          placeholder="Label, e.g. Read the zine"
          value={label}
          autoFocus={!label}
          onChange={(e) => updateAttributes({ label: e.target.value })}
          className="flex-1 basis-40"
        />
        <InlineInput
          aria-label="Button link"
          type="url"
          inputMode="url"
          placeholder="https://… or /page"
          value={href}
          onChange={(e) => updateAttributes({ href: e.target.value.trim() })}
          className="flex-1 basis-40"
        />
        <ControlButton icon="trash" label="Remove button" onClick={deleteNode} />
      </div>
    </NodeViewWrapper>
  );
}

export function FootnoteView({ node, updateAttributes, deleteNode }: NodeViewProps) {
  const text = String(node.attrs.text ?? "");
  // A new footnote opens ready to type.
  const [open, setOpen] = useState(!text);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const anchor = useRef<HTMLButtonElement>(null);
  const place = () => {
    const r = anchor.current?.getBoundingClientRect();
    if (!r) return;
    const width = Math.min(320, window.innerWidth - 16);
    setPos({ top: r.bottom + 8, left: Math.max(8, Math.min(r.left - width / 2, window.innerWidth - width - 8)) });
  };
  return (
    <NodeViewWrapper as="span" className="editor-fn">
      {/* oxlint-disable-next-line app/no-raw-controls -- the footnote's superscript number in the text, styled as a marker */}
      <button
        ref={anchor}
        type="button"
        contentEditable={false}
        aria-label={text ? `Footnote: ${text}` : "Empty footnote"}
        aria-expanded={open}
        onClick={() => {
          place();
          setOpen((o) => !o);
        }}
        className="editor-fn-ref"
      />
      {open ? (
        <span
          contentEditable={false}
          data-node-controls
          role="dialog"
          aria-label="Footnote"
          className="editor-popover"
          // Placed under its number by CSS; after a click, fixed to the viewport (editor.css).
          data-placed={pos ? "" : undefined}
          style={pos ? ({ "--pop-top": `${pos.top}px`, "--pop-left": `${pos.left}px` } as React.CSSProperties) : undefined}
        >
          <WritingArea
            aria-label="Footnote text"
            placeholder="The footnote"
            autoFocus
            value={text}
            onValue={(v) => updateAttributes({ text: v })}
            rows={3}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpen(false);
            }}
          />
          <span className="flex justify-between gap-2">
            <button type="button" onClick={deleteNode} className={buttonClass("ghost", "sm")}>
              Remove
            </button>
            <button type="button" onClick={() => setOpen(false)} className={buttonClass("primary", "sm")}>
              Done
            </button>
          </span>
        </span>
      ) : null}
    </NodeViewWrapper>
  );
}
