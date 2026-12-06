// Images dropped, pasted or picked into the editor: a placeholder block appears at once, the file uploads
// (resized in the browser first), then the placeholder becomes the image. One file is a figure; several, a gallery.
import type { Editor } from "@tiptap/core";

import { uploadImage } from "@/app/admin/actions";
import { imageForm } from "@/lib/resize-image";

import type { GalleryImage, Uploader } from "./extensions";

/** Upload one image for an article; resolves to its R2 key and pixel size. */
export const uploadPostImage: Uploader = async (file) => {
  const form = await imageForm(file, { kind: "post" });
  const sized = form.get("file") as File;
  const bitmap = await createImageBitmap(sized).catch(() => null);
  const size = bitmap ? { width: bitmap.width, height: bitmap.height } : { width: 0, height: 0 };
  bitmap?.close();
  const r = await uploadImage(form);
  if (!r.ok) throw new Error(r.message);
  return { key: r.data.key, ...size };
};

const newId = () => Math.random().toString(36).slice(2, 10);

/** Change the attrs of the block holding this upload, wherever it has moved to. */
function patchUpload(editor: Editor, uploadId: string, patch: (attrs: Record<string, unknown>) => Record<string, unknown> | null) {
  const { state } = editor;
  let done = false;
  state.doc.descendants((node, pos) => {
    if (done) return false;
    const a = node.attrs as Record<string, unknown>;
    const holds = a.uploadId === uploadId || (Array.isArray(a.images) && (a.images as GalleryImage[]).some((i) => i.uploadId === uploadId));
    if (!holds) return true;
    done = true;
    const next = patch(a);
    const tr = state.tr;
    if (next === null) tr.delete(pos, pos + node.nodeSize);
    else tr.setNodeMarkup(pos, undefined, next);
    tr.setMeta("addToHistory", false);
    editor.view.dispatch(tr);
    return false;
  });
}

/** Insert images at the selection (or `pos`) and upload them; failures remove their placeholder and are reported. */
export function insertImages(editor: Editor, files: File[], upload: Uploader, onError: (message: string) => void, pos?: number) {
  const images = files.filter((f) => f.type.startsWith("image/"));
  if (images.length === 0) return;
  const ids = images.map(newId);
  const node =
    images.length === 1
      ? { type: "figure", attrs: { uploadId: ids[0] } }
      : { type: "gallery", attrs: { images: ids.map((uploadId) => ({ src: null, alt: "", uploadId })) } };
  const chain = editor.chain().focus();
  (pos === undefined ? chain : chain.setTextSelection(pos)).insertContent(node).run();
  images.forEach((file, i) => {
    const id = ids[i]!;
    upload(file).then(
      ({ key, width, height }) =>
        patchUpload(editor, id, (a) =>
          Array.isArray(a.images)
            ? { ...a, images: (a.images as GalleryImage[]).map((img) => (img.uploadId === id ? { src: key, alt: img.alt, uploadId: null } : img)) }
            : { ...a, src: key, naturalWidth: width || null, naturalHeight: height || null, uploadId: null },
        ),
      (err: unknown) => {
        onError(err instanceof Error ? err.message : "That image couldn't be uploaded.");
        patchUpload(editor, id, (a) => {
          if (!Array.isArray(a.images)) return null;
          const rest = (a.images as GalleryImage[]).filter((img) => img.uploadId !== id);
          return rest.length > 0 ? { ...a, images: rest } : null;
        });
      },
    );
  });
}
