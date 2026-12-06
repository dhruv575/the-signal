// Browser-only: shrink a picked or pasted image before it is uploaded through a server action (Vercel caps
// request bodies at 4.5 MB; phone photos are often 5-12 MB). GIFs pass through untouched so they keep moving.

const MAX_UPLOAD = 4 * 1024 * 1024;

/** Longest side `max` px, re-encoded as WebP (JPEG where WebP encoding is missing). */
export async function resizeImage(file: File, max = 2400): Promise<File> {
  if (file.type === "image/gif") {
    if (file.size > MAX_UPLOAD) throw new Error("GIFs can be up to 4 MB.");
    return file;
  }
  if (!file.type.startsWith("image/")) throw new Error("That file isn't an image.");
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error("That image couldn't be read. Try a JPEG or PNG.");
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < 1.5 * 1024 * 1024 && /image\/(jpeg|webp|png)/.test(file.type)) {
    bitmap.close();
    return file;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob =
    (await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.86))) ??
    (await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.86)));
  if (!blob) throw new Error("That image couldn't be prepared for upload.");
  if (blob.size > MAX_UPLOAD) throw new Error("That image is too large even after resizing.");
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  return new File([blob], file.name.replace(/\.\w+$/, "") + "." + ext, { type: blob.type });
}

/** FormData for uploadImage / uploadMemberPhoto. */
export async function imageForm(file: File, extra: Record<string, string> = {}): Promise<FormData> {
  const form = new FormData();
  form.set("file", await resizeImage(file));
  for (const [k, v] of Object.entries(extra)) form.set(k, v);
  return form;
}
