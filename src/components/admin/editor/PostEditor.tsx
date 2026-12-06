"use client";
import type { Editor } from "@tiptap/core";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";

import { deletePost, discardDraft, publishPost, saveDraft, unpublishPost } from "@/app/admin/actions";
import { docText, readingMinutes, wordCount } from "@/lib/doc-text";
import { parseEmbed } from "@/lib/embeds";
// The article editor: a clean page (like Substack's) with the title, subtitle, bylines and cover above a rich text body.
// Every change autosaves to the post's draft (never the live article); co-directors publish from the top bar.
import { IMAGE_ACCEPT, isImageFile } from "@/lib/resize-image";
import type { AdminPost, DocNode, PostDraft, PostStatus } from "@/lib/types";
import { Img } from "@/ui/image";
import { buttonClass, cx, Sep } from "@/ui/primitives";
import { WritingArea } from "@/ui/writing";

import { Autosave, type SaveState } from "./autosave";
import { buildExtensions } from "./extensions";
import { EditorIcon } from "./icons";
import { BlockInserter, filterBlocks, FormatToolbar, runBlock, SlashMenu, useSlash, type BlockCommand } from "./menus";
import { formatWhen, PublishDialog, SettingsSheet, slugify, type Meta } from "./panels";
import { insertImages, uploadPostImage } from "./uploads";

interface Props {
  post: AdminPost;
  members: { slug: string; name: string }[];
  canPublish: boolean;
}

const DEBOUNCE = 1000;

function metaFrom(post: AdminPost): Meta {
  const d = post.draft;
  return {
    title: d.title,
    subtitle: d.subtitle,
    slug: d.slug,
    slugEdited: !!d.slug,
    summary: d.summary,
    cover: d.cover,
    seoTitle: d.seoTitle,
    seoDescription: d.seoDescription,
    authors: d.authors,
  };
}

/** The slug to save: typed by hand, or following the title. */
const slugOf = (m: Meta) => (m.slugEdited ? m.slug : slugify(m.title));

function draftOf(meta: Meta, editor: Editor | null, fallback: DocNode): PostDraft {
  const { slugEdited: _slugEdited, ...rest } = meta;
  return { ...rest, slug: slugOf(meta), doc: plainDoc(editor) ?? fallback };
}

/** ProseMirror builds node and mark attrs with Object.create(null), and server actions silently drop objects
 *  without a plain prototype: every heading level, image, link and footnote vanished on save. A JSON round
 *  trip gives plain objects. */
function plainDoc(editor: Editor | null): DocNode | undefined {
  return editor ? (JSON.parse(JSON.stringify(editor.getJSON())) as DocNode) : undefined;
}

/** Markdown of an older post as HTML the editor can read (react-markdown on the client, loaded only when needed). */
async function markdownToHtml(md: string): Promise<string> {
  const [{ renderToStaticMarkup }, { default: ReactMarkdown }] = await Promise.all([import("react-dom/server"), import("react-markdown")]);
  return renderToStaticMarkup(<ReactMarkdown>{md}</ReactMarkdown>);
}

function statusText(status: PostStatus, publishedAt: string | null): string {
  if (status === "scheduled" && publishedAt) return `Scheduled for ${formatWhen(publishedAt)}`;
  return status === "published" ? "Published" : "Draft";
}

function saveText(s: SaveState): string {
  switch (s.kind) {
    case "saving":
      return "Saving…";
    case "dirty":
      return "Unsaved";
    case "error":
      return "Couldn't save. Retrying…";
    case "saved":
      return s.at ? `Saved ${s.at.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : "Saved";
  }
}

export function PostEditor({ post, members, canPublish }: Props) {
  const [meta, setMeta] = useState<Meta>(() => metaFrom(post));
  const [status, setStatus] = useState<PostStatus>(post.status);
  const [publishedAt, setPublishedAt] = useState(post.publishedAt);
  const [changed, setChanged] = useState(post.changed);
  const [liveSlug, setLiveSlug] = useState(post.status === "draft" ? null : post.slug);
  const [save, setSave] = useState<SaveState>({ kind: "saved", at: null });
  const [notice, setNotice] = useState<string | null>(null);
  const [panel, setPanel] = useState<"settings" | "publish" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [published, setPublished] = useState<{ slug: string; publishedAt: string; future: boolean } | null>(null);
  const [linkRequest, setLinkRequest] = useState(0);
  const [slashActive, setSlashActive] = useState(0);

  // Latest values for callbacks that run outside render (saves, editor key handlers); synced in effects.
  const metaRef = useRef(meta);
  const statusRef = useRef(status);
  const editorRef = useRef<Editor | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const pickMultiple = useRef(false);
  const slashRef = useRef<{ onKey: (e: KeyboardEvent) => boolean }>({ onKey: () => false });
  useEffect(() => {
    metaRef.current = meta;
    statusRef.current = status;
  });

  // The saver reads the refs only when a save runs (after a timer or an event), never during render.
  /* oxlint-disable react/refs -- refs are read inside the deferred save callback, not in render */
  const [autosave] = useState(
    () =>
      new Autosave(
        async () => {
          const r = await saveDraft(post.id, draftOf(metaRef.current, editorRef.current, post.draft.doc));
          if (r.ok && statusRef.current !== "draft") setChanged(true);
          return r;
        },
        (s) => setSave((prev) => (s.kind === "dirty" && prev.kind === "saving" ? prev : s)),
        DEBOUNCE,
      ),
  );
  /* oxlint-enable react/refs */
  const touch = useCallback(() => autosave.touch(), [autosave]);

  const updateMeta = (patch: Partial<Meta>) => {
    setMeta((m) => ({ ...m, ...patch }));
    setError(null);
    touch();
  };

  const notify = useCallback((message: string) => setNotice(message), []);
  const [extensions] = useState(() => buildExtensions(uploadPostImage, notify));

  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: post.draft.doc,
    editorProps: {
      attributes: { class: "prose post-body editor-body", "aria-label": "Article body", "aria-multiline": "true", role: "textbox", spellcheck: "true" },
      handleKeyDown: (_view, event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
          event.preventDefault();
          setLinkRequest((n) => n + 1);
          return true;
        }
        return slashRef.current.onKey(event);
      },
      handlePaste: (view, event) => {
        const files = [...(event.clipboardData?.files ?? [])].filter(isImageFile);
        if (files.length > 0 && editorRef.current) {
          insertImages(editorRef.current, files, uploadPostImage, notify);
          return true;
        }
        // A bare link to a video, song or post on an empty line becomes an embed.
        const text = event.clipboardData?.getData("text/plain")?.trim() ?? "";
        const { $from, empty } = view.state.selection;
        if (empty && $from.parent.type.name === "paragraph" && $from.parent.content.size === 0 && !/\s/.test(text)) {
          const e = parseEmbed(text);
          if (e && editorRef.current) {
            editorRef.current.chain().focus().insertContent({ type: "embed", attrs: e }).run();
            return true;
          }
        }
        return false;
      },
      handleDrop: (view, event, _slice, moved) => {
        if (moved) return false;
        const files = [...(event.dataTransfer?.files ?? [])].filter(isImageFile);
        if (files.length === 0 || !editorRef.current) return false;
        event.preventDefault();
        const at = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
        insertImages(editorRef.current, files, uploadPostImage, notify, at);
        return true;
      },
    },
    onUpdate: () => touch(),
  });
  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  // An older Markdown post: convert it into the editor once.
  const converted = useRef(false);
  useEffect(() => {
    if (!editor || !post.legacyMd || converted.current) return;
    converted.current = true;
    void markdownToHtml(post.legacyMd).then((html) => editor.commands.setContent(html, { emitUpdate: false }));
  }, [editor, post.legacyMd]);

  // Save when the tab is hidden; warn before leaving with unsaved work; stop the timer on unmount.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void autosave.flush();
    };
    const onLeave = (e: BeforeUnloadEvent) => {
      if (autosave.dirty) e.preventDefault();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onLeave);
      autosave.stop();
    };
  }, [autosave]);

  // "/" menu: its keys go to the menu while it is open.
  const { slash, dismiss } = useSlash(editor);
  const items = slash ? filterBlocks(slash) : [];
  const active = Math.min(slashActive, Math.max(0, items.length - 1));
  const pick = (b: BlockCommand) => {
    if (!editor || !slash) return;
    runBlock(editor, b.id, { from: slash.from, to: slash.to }, (multiple) => {
      pickMultiple.current = multiple;
      picker.current?.click();
    });
    setSlashActive(0);
  };
  useEffect(() => {
    slashRef.current.onKey = (e) => {
      if (!slash || items.length === 0) return false;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setSlashActive((active + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length);
        return true;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        const b = items[active];
        if (b) pick(b);
        return true;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        dismiss();
        return true;
      }
      return false;
    };
  });

  const counts = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const doc = e?.getJSON() as DocNode | undefined;
      return { words: wordCount(doc), minutes: readingMinutes(doc), excerpt: docText(doc).slice(0, 200) };
    },
  }) ?? { words: 0, minutes: 1, excerpt: "" };

  // ---- Cover ----
  const coverPicker = useRef<HTMLInputElement>(null);
  const [coverBusy, setCoverBusy] = useState(false);
  const setCoverFile = (file: File | undefined) => {
    if (!file || !isImageFile(file)) return;
    setCoverBusy(true);
    uploadPostImage(file).then(
      (r) => {
        setCoverBusy(false);
        updateMeta({ cover: r.key });
      },
      (e: unknown) => {
        setCoverBusy(false);
        setNotice(e instanceof Error ? e.message : "The cover couldn't be uploaded.");
      },
    );
  };

  // ---- Actions ----
  const previousSlug = liveSlug ?? undefined;
  const preview = async () => {
    // Open the tab inside the click so it isn't blocked, then point it at the preview once saved.
    const tab = window.open("", "_blank");
    await autosave.flush();
    if (tab) tab.location.href = `/admin/posts/${post.id}/preview`;
  };
  const publish = async (at: string | null) => {
    setBusy(true);
    setError(null);
    await autosave.flush();
    const r = await publishPost(post.id, draftOf(metaRef.current, editorRef.current, post.draft.doc), at, previousSlug);
    setBusy(false);
    if (!r.ok) {
      setError({ field: r.field, message: r.message });
      if (r.field && r.field !== "at") setPanel("settings");
      return;
    }
    const future = new Date(r.data.publishedAt).getTime() > Date.now();
    setStatus(future ? "scheduled" : "published");
    setPublishedAt(r.data.publishedAt);
    setChanged(false);
    setLiveSlug(r.data.slug);
    setPublished({ ...r.data, future });
  };
  const unpublish = async () => {
    setBusy(true);
    const r = await unpublishPost(post.id, liveSlug ?? post.slug);
    setBusy(false);
    if (!r.ok) return setError({ message: r.message });
    setStatus("draft");
    setPublishedAt(null);
    setChanged(false);
    setPanel(null);
  };
  const discard = async () => {
    setBusy(true);
    const r = await discardDraft(post.id);
    setBusy(false);
    if (!r.ok) return setError({ message: r.message });
    // The live version becomes the working copy: load it fresh.
    autosave.forget();
    window.location.reload();
  };
  const remove = async () => {
    setBusy(true);
    autosave.forget();
    const r = await deletePost(post.id, liveSlug ?? post.slug);
    setBusy(false);
    if (r && !r.ok) setError({ message: r.message });
  };

  const slug = slugOf(meta);
  const memberNames = new Map(members.map((m) => [m.slug, m.name]));

  const onPickImages = (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    if (editor && files.length > 0) insertImages(editor, pickMultiple.current ? files : files.slice(0, 1), uploadPostImage, notify);
  };

  return (
    <div>
      <div className="editor-bar">
        <div className="shell flex min-h-tap items-center gap-1 py-1.5 sm:gap-2">
          <Link href="/admin/posts" aria-label="All articles" className={buttonClass("ghost", "icon")}>
            <EditorIcon name="back" />
          </Link>
          <p className="flex min-w-0 flex-1 flex-col text-13 leading-130 sm:flex-row sm:items-center sm:text-14" aria-live="polite">
            <span className="truncate font-medium">
              {statusText(status, publishedAt)}
              {status !== "draft" && changed ? <span className="font-normal text-muted"> with unpublished changes</span> : null}
            </span>
            <span className="hidden sm:inline">
              <Sep />
            </span>
            <span className={cx("truncate", save.kind === "error" ? "text-danger" : "text-muted")} title={save.kind === "error" ? save.message : undefined}>
              {saveText(save)}
            </span>
          </p>
          <button type="button" onClick={() => void preview()} aria-label="Preview" className={buttonClass("ghost", "icon", "sm:w-auto sm:px-3")}>
            <EditorIcon name="eye" />
            <span className="hidden sm:inline">Preview</span>
          </button>
          <button type="button" onClick={() => setPanel("settings")} aria-label="Settings" className={buttonClass("ghost", "icon", "sm:w-auto sm:px-3")}>
            <EditorIcon name="settings" />
            <span className="hidden sm:inline">Settings</span>
          </button>
          {canPublish ? (
            <button
              type="button"
              onClick={() => {
                setPublished(null);
                setError(null);
                setPanel("publish");
              }}
              className={buttonClass("primary", "sm")}
            >
              {status === "draft" ? "Publish" : changed ? "Update" : "Publish"}
            </button>
          ) : null}
        </div>
      </div>

      <div className="shell-reading pt-6 pb-24 md:pt-10">
        {!canPublish ? <p className="mb-4 text-14 text-muted">When it's ready, tell a co-director: they publish it.</p> : null}
        {notice ? (
          <p role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-sm bg-surface px-4 py-2 text-14">
            {notice}
            <button type="button" aria-label="Dismiss" onClick={() => setNotice(null)} className={buttonClass("ghost", "icon")}>
              <EditorIcon name="close" className="size-4" />
            </button>
          </p>
        ) : null}
        <div>
          <header className="mb-8 flex flex-col gap-3">
            <div
              onDragOver={(e: DragEvent) => e.preventDefault()}
              onDrop={(e: DragEvent) => {
                e.preventDefault();
                setCoverFile(e.dataTransfer.files[0]);
              }}
            >
              {meta.cover && !coverBusy ? (
                <div className="relative aspect-16/9 overflow-hidden rounded-sm">
                  <Img src={meta.cover} alt="" fill sizes="(min-width: 760px) 680px, 100vw" />
                  <div className="editor-cover-controls">
                    <button type="button" onClick={() => coverPicker.current?.click()} className={buttonClass("secondary", "sm")}>
                      Replace cover
                    </button>
                    <button type="button" onClick={() => updateMeta({ cover: null })} className={buttonClass("secondary", "sm")}>
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={coverBusy}
                  onClick={() => coverPicker.current?.click()}
                  onPaste={(e) => setCoverFile(e.clipboardData.files[0])}
                  className={buttonClass("ghost", "sm", "text-muted")}
                >
                  <EditorIcon name="image" className="size-4" />
                  {coverBusy ? "Uploading cover…" : "Add a cover image"}
                </button>
              )}
              <input ref={coverPicker} type="file" accept={IMAGE_ACCEPT} hidden onChange={(e) => setCoverFile(e.target.files?.[0])} />
            </div>
            <WritingArea
              variant="title"
              aria-label="Title"
              placeholder="Title"
              maxLength={160}
              value={meta.title}
              onValue={(title) => updateMeta({ title })}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  editor?.commands.focus("start");
                }
              }}
            />
            <WritingArea
              variant="subtitle"
              aria-label="Subtitle"
              placeholder="Add a subtitle"
              maxLength={240}
              value={meta.subtitle}
              onValue={(subtitle) => updateMeta({ subtitle })}
            />
            <p className="flex flex-wrap items-center gap-1.5 text-14 text-muted">
              <span>By</span>
              {meta.authors.map((a, i) => (
                <span key={a}>
                  {memberNames.get(a) ?? a}
                  {i < meta.authors.length - 1 ? "," : ""}
                </span>
              ))}
              <button type="button" onClick={() => setPanel("settings")} className={buttonClass("ghost", "sm", "text-accent")}>
                Edit bylines
              </button>
            </p>
          </header>
          {editor ? (
            <>
              <FormatToolbar editor={editor} linkRequest={linkRequest} />
              <BlockInserter editor={editor} />
            </>
          ) : null}
          <EditorContent editor={editor} />
          <input ref={picker} type="file" accept={IMAGE_ACCEPT} multiple hidden onChange={onPickImages} />
        </div>
        <p className="num mt-10 border-t border-line pt-4 text-13 text-muted">
          {counts.words} {counts.words === 1 ? "word" : "words"}
          <Sep />
          {counts.minutes} min read
        </p>
      </div>

      {slash && items.length > 0 ? <SlashMenu slash={slash} active={active} onPick={pick} onHover={setSlashActive} /> : null}

      <SettingsSheet
        open={panel === "settings"}
        onClose={() => setPanel(null)}
        meta={meta}
        slug={slug}
        onMeta={updateMeta}
        members={members}
        excerpt={counts.excerpt}
        status={status}
        changed={changed}
        canPublish={canPublish}
        error={error}
        busy={busy}
        onDiscard={() => void discard()}
        onUnpublish={() => void unpublish()}
        onDelete={() => void remove()}
      />
      {canPublish ? (
        <PublishDialog
          open={panel === "publish"}
          onClose={() => setPanel(null)}
          slug={slug}
          status={status}
          changed={changed}
          busy={busy}
          error={error?.message ?? null}
          done={published}
          onPublish={(at) => void publish(at)}
        />
      ) : null}
    </div>
  );
}
