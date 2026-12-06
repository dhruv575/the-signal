"use client";
// The editor's menus: a formatting toolbar over selected text, a "+" beside empty lines, and the "/" block menu.
import type { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { useEditorState } from "@tiptap/react";
import { BubbleMenu, FloatingMenu } from "@tiptap/react/menus";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";

import { buttonClass, cx } from "@/ui/primitives";
import { InlineInput } from "@/ui/writing";

import { EditorIcon, type EditorIconName } from "./icons";

// ---------- Formatting toolbar ----------

function Tool({
  label,
  shortcut,
  active,
  onClick,
  children,
}: {
  label: string;
  shortcut?: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={shortcut ? `${label} (${shortcut})` : label}
      aria-pressed={active}
      // Keep the text selection while clicking.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={buttonClass(active ? "secondary" : "ghost", "icon", "rounded-sm font-sans text-15")}
    >
      {children}
    </button>
  );
}

/** A link a person typed: add https:// to bare domains; null when it can't be a link. */
export function normalizeLink(input: string): string | null {
  const s = input.trim();
  if (!s) return null;
  if (/^(https?:|mailto:)/i.test(s) || /^\/(?!\/)/.test(s) || s.startsWith("#")) return s;
  if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(s)) return `mailto:${s}`;
  if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(s)) return `https://${s}`;
  return null;
}

export function FormatToolbar({ editor, linkRequest }: { editor: Editor; linkRequest: number }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      link: e.isActive("link"),
      href: String(e.getAttributes("link").href ?? ""),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      quote: e.isActive("blockquote"),
    }),
  });
  const [linking, setLinking] = useState(false);
  const [href, setHref] = useState("");
  const [bad, setBad] = useState(false);
  // Cmd/Ctrl+K from the editor opens the link field (a request counter, so each press counts).
  const [seenRequest, setSeenRequest] = useState(linkRequest);
  if (linkRequest !== seenRequest) {
    setSeenRequest(linkRequest);
    setLinking(true);
    setHref(state.href);
    setBad(false);
  }
  const applyLink = () => {
    if (!href.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      setLinking(false);
      return;
    }
    const url = normalizeLink(href);
    if (!url) {
      setBad(true);
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    setLinking(false);
  };
  return (
    <BubbleMenu
      editor={editor}
      options={{ placement: "top", offset: 8, flip: true, shift: { padding: 8 } }}
      shouldShow={({ editor: e, state: s, from, to }) => {
        if (!e.isEditable || from === to) return false;
        // Text selections only: blocks like images have their own controls.
        return s.selection instanceof TextSelection && !e.isActive("figure") && !e.isActive("gallery");
      }}
      className="editor-toolbar"
    >
      {linking ? (
        <div className="flex items-center gap-1 p-1">
          <InlineInput
            aria-label="Link address"
            aria-invalid={bad || undefined}
            type="url"
            inputMode="url"
            enterKeyHint="done"
            autoFocus
            placeholder="Paste or type a link"
            value={href}
            onChange={(e) => {
              setHref(e.target.value);
              setBad(false);
            }}
            onKeyDown={(e: ReactKeyboardEvent<HTMLInputElement>) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink();
              }
              if (e.key === "Escape") {
                e.preventDefault();
                setLinking(false);
                editor.commands.focus();
              }
            }}
            className="w-56 sm:w-72"
          />
          <button type="button" onClick={applyLink} className={buttonClass("primary", "sm")}>
            {href.trim() ? "Apply" : "Remove"}
          </button>
        </div>
      ) : (
        <div role="toolbar" aria-label="Format text" className="flex flex-wrap items-center p-1">
          <Tool label="Bold" shortcut="Ctrl+B" active={state.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
            <b>B</b>
          </Tool>
          <Tool label="Italic" shortcut="Ctrl+I" active={state.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
            <i className="font-serif">I</i>
          </Tool>
          <Tool label="Underline" shortcut="Ctrl+U" active={state.underline} onClick={() => editor.chain().focus().toggleUnderline().run()}>
            <u>U</u>
          </Tool>
          <Tool label="Strikethrough" active={state.strike} onClick={() => editor.chain().focus().toggleStrike().run()}>
            <s>S</s>
          </Tool>
          <Tool
            label={state.link ? "Edit link" : "Link"}
            shortcut="Ctrl+K"
            active={state.link}
            onClick={() => {
              setHref(state.href);
              setBad(false);
              setLinking(true);
            }}
          >
            <EditorIcon name="link" className="size-4.5" />
          </Tool>
          <span aria-hidden className="mx-1 h-6 w-px bg-line" />
          <Tool label="Heading" active={state.h2} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
            H2
          </Tool>
          <Tool label="Subheading" active={state.h3} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
            H3
          </Tool>
          <Tool label="Quote" active={state.quote} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
            <EditorIcon name="quote" className="size-4.5" />
          </Tool>
          <Tool
            label="Footnote here"
            onClick={() => editor.chain().focus().setTextSelection(editor.state.selection.to).insertContent({ type: "footnote" }).run()}
          >
            <EditorIcon name="footnote" className="size-4.5" />
          </Tool>
          <Tool label="Clear formatting" onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}>
            <EditorIcon name="clear" className="size-4.5" />
          </Tool>
        </div>
      )}
    </BubbleMenu>
  );
}

// ---------- Blocks ----------

export interface BlockCommand {
  id: string;
  label: string;
  hint: string;
  icon: EditorIconName;
  keywords: string;
  /** Usable mid-sentence (after a space), not only on an empty line. */
  inline?: boolean;
}

export const BLOCKS: BlockCommand[] = [
  { id: "heading", label: "Heading", hint: "A section title", icon: "heading", keywords: "h2 title section" },
  { id: "subheading", label: "Subheading", hint: "A smaller title", icon: "subheading", keywords: "h3 h4 small" },
  { id: "bullets", label: "Bulleted list", hint: "Points in any order", icon: "list", keywords: "ul unordered bullet" },
  { id: "numbers", label: "Numbered list", hint: "Steps in order", icon: "olist", keywords: "ol ordered number steps" },
  { id: "quote", label: "Quote", hint: "Someone else's words", icon: "quote", keywords: "blockquote cite" },
  { id: "pullquote", label: "Pull quote", hint: "A line to make big", icon: "pullquote", keywords: "highlight callout" },
  { id: "divider", label: "Divider", hint: "A break between parts", icon: "divider", keywords: "hr rule line separator" },
  { id: "image", label: "Image", hint: "Upload a photo", icon: "image", keywords: "photo picture upload" },
  { id: "gallery", label: "Gallery", hint: "Several photos in a grid", icon: "gallery", keywords: "photos images grid" },
  {
    id: "embed",
    label: "Embed",
    hint: "YouTube, Spotify, X, Instagram…",
    icon: "embed",
    keywords: "video music youtube spotify tweet instagram tiktok vimeo soundcloud",
  },
  { id: "button", label: "Button", hint: "A link people can't miss", icon: "button", keywords: "link cta call" },
  { id: "footnote", label: "Footnote", hint: "A note at the end", icon: "footnote", keywords: "note reference citation", inline: true },
];

/** Run a block command over the "/query" range (removed first). Image and gallery ask the page for files. */
export function runBlock(editor: Editor, id: string, range: { from: number; to: number }, pickImages: (multiple: boolean) => void) {
  const chain = editor.chain().focus().deleteRange(range);
  switch (id) {
    case "heading":
      chain.setNode("heading", { level: 2 }).run();
      break;
    case "subheading":
      chain.setNode("heading", { level: 3 }).run();
      break;
    case "bullets":
      chain.toggleBulletList().run();
      break;
    case "numbers":
      chain.toggleOrderedList().run();
      break;
    case "quote":
      chain.toggleBlockquote().run();
      break;
    case "pullquote":
      chain.setNode("pullQuote").run();
      break;
    case "divider":
      chain.setHorizontalRule().run();
      break;
    case "embed":
      chain.insertContent({ type: "embed" }).run();
      break;
    case "button":
      chain.insertContent({ type: "button" }).run();
      break;
    case "footnote":
      chain.insertContent({ type: "footnote" }).run();
      break;
    case "image":
    case "gallery":
      chain.run();
      pickImages(id === "gallery");
      break;
    default:
      chain.run();
  }
}

export interface SlashState {
  query: string;
  from: number;
  to: number;
  atStart: boolean;
  top: number;
  left: number;
  above: boolean;
}

/** Where a "/" command is being typed, if anywhere: at the start of a line, or after a space for inline commands. */
function readSlash(editor: Editor): Omit<SlashState, "top" | "left" | "above"> | null {
  const { selection } = editor.state;
  if (!selection.empty || !editor.isEditable) return null;
  const $from = selection.$from;
  if ($from.parent.type.name !== "paragraph") return null;
  const before = $from.parent.textBetween(0, $from.parentOffset, undefined, "￼");
  const m = /(^|\s)\/([\w ]{0,24})$/.exec(before);
  if (!m || m[2]!.endsWith("  ")) return null;
  const query = m[2]!;
  return { query, from: selection.from - query.length - 1, to: selection.from, atStart: m.index === 0 && m[1] === "" };
}

export function filterBlocks(s: Pick<SlashState, "query" | "atStart">): BlockCommand[] {
  const q = s.query.trim().toLowerCase();
  return BLOCKS.filter((b) => (s.atStart || b.inline) && (!q || b.label.toLowerCase().includes(q) || b.keywords.includes(q)));
}

/** Tracks the "/" menu from editor transactions (an external system), with Escape to dismiss one. */
export function useSlash(editor: Editor | null) {
  const [slash, setSlash] = useState<SlashState | null>(null);
  const dismissed = useRef<number | null>(null);
  useEffect(() => {
    if (!editor) return;
    const update = () => {
      const s = readSlash(editor);
      if (!s || s.from === dismissed.current) {
        if (!s) dismissed.current = null;
        setSlash(null);
        return;
      }
      if (filterBlocks(s).length === 0 && s.query.length > 2) {
        setSlash(null);
        return;
      }
      const c = editor.view.coordsAtPos(s.from);
      const menuH = 320;
      const above = c.bottom + menuH > window.innerHeight && c.top > menuH;
      const width = Math.min(300, window.innerWidth - 16);
      setSlash({ ...s, top: above ? c.top - 6 : c.bottom + 6, left: Math.max(8, Math.min(c.left, window.innerWidth - width - 8)), above });
    };
    const close = () => setSlash(null);
    editor.on("transaction", update);
    editor.on("blur", close);
    return () => {
      editor.off("transaction", update);
      editor.off("blur", close);
    };
  }, [editor]);
  const dismiss = () => {
    if (slash) dismissed.current = slash.from;
    setSlash(null);
  };
  return { slash, dismiss };
}

export function SlashMenu({
  slash,
  active,
  onPick,
  onHover,
}: {
  slash: SlashState;
  active: number;
  onPick: (b: BlockCommand) => void;
  onHover: (i: number) => void;
}) {
  const items = filterBlocks(slash);
  return (
    <div
      className={cx("editor-menu", slash.above && "editor-menu-above")}
      style={{ "--menu-top": `${slash.top}px`, "--menu-left": `${slash.left}px` } as React.CSSProperties}
    >
      {items.length === 0 ? (
        <p className="px-3 py-2.5 font-sans text-14 text-muted">No blocks match "{slash.query}"</p>
      ) : (
        <div role="listbox" aria-label="Insert a block" id="editor-block-menu">
          {items.map((b, i) => (
            <button
              key={b.id}
              type="button"
              role="option"
              aria-selected={i === active}
              id={`block-${b.id}`}
              tabIndex={-1}
              // Clicks must not move the cursor out of the "/query".
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onPick(b)}
              onMouseEnter={() => onHover(i)}
              className={buttonClass(i === active ? "secondary" : "ghost", "md", "editor-menu-item")}
            >
              <EditorIcon name={b.icon} className="size-5 text-muted-strong" />
              <span className="flex flex-col items-start leading-130">
                <span className="text-15">{b.label}</span>
                <span className="text-13 font-normal text-muted">{b.hint}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** The "+" beside an empty line: types "/" to open the block menu there. */
export function BlockInserter({ editor }: { editor: Editor }) {
  return (
    <FloatingMenu editor={editor} options={{ placement: "left", offset: 6, flip: true }} className="editor-inserter">
      <button
        type="button"
        aria-label="Insert a block"
        title="Insert a block (or type /)"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => editor.chain().focus().insertContent("/").run()}
        className={buttonClass("ghost", "icon", "text-muted")}
      >
        <EditorIcon name="plus" />
      </button>
    </FloatingMenu>
  );
}
