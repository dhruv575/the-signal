// Browser-only: shrink a picked or pasted image before it is uploaded through a server action (Vercel caps
// request bodies at 4.5 MB; phone photos are often 5-12 MB). GIFs pass through untouched so they keep moving.

const MAX_UPLOAD = 4 * 1024 * 1024;

/** What file pickers accept: any image, plus HEIC/HEIF, which some systems don't label as images. */
export const IMAGE_ACCEPT = "image/*,.heic,.heif";

const HEIC = /\.(heic|heif)$/i;
const isHeicFile = (f: File) => /image\/hei[cf]/.test(f.type) || HEIC.test(f.name);

/** An image we can upload: any image/* type, or a HEIC/HEIF file (often typeless on Windows and Android). */
export function isImageFile(f: File): boolean {
  return f.type.startsWith("image/") || isHeicFile(f);
}

/** Decode to a bitmap. Safari reads HEIC itself; elsewhere a HEIC decoder (3 MB) loads only when one arrives. */
async function decode(file: File): Promise<ImageBitmap | null> {
  const native = await createImageBitmap(file).catch(() => null);
  if (native || !isHeicFile(file)) return native;
  const { heicTo } = await import("heic-to/next");
  return heicTo({ blob: file, type: "bitmap" }).catch(() => null);
}

/** Longest side `max` px, re-encoded as WebP (JPEG where WebP encoding is missing). */
export async function resizeImage(file: File, max = 2400): Promise<File> {
  if (file.type === "image/gif") {
    if (file.size > MAX_UPLOAD) throw new Error("GIFs can be up to 4 MB.");
    return file;
  }
  // Some iPhone photos arrive with no type at all; let the decoder decide.
  if (file.type && !isImageFile(file)) throw new Error("That file isn't an image.");
  const bitmap = await decode(file);
  if (!bitmap) throw new Error("That image couldn't be read. Try a JPEG or PNG.");
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < 1.5 * 1024 * 1024 && /image\/(jpeg|webp|png)/.test(file.type)) {
    bitmap.close();
    return file;
  }
  // Re-encode, stepping the size down until it fits. iPhone Safari can't encode WebP: asked for one, it quietly
  // returns a full-size PNG (often 10 MB+), so anything that doesn't come back as WebP is redone as JPEG.
  let longest = Math.round(Math.max(bitmap.width, bitmap.height) * scale);
  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      const blob = await encode(bitmap, longest);
      if (blob && blob.size <= MAX_UPLOAD) {
        const ext = blob.type === "image/webp" ? "webp" : "jpg";
        return new File([blob], file.name.replace(/\.\w+$/, "") + "." + ext, { type: blob.type });
      }
      longest = Math.round(longest * 0.75);
    }
  } finally {
    bitmap.close();
  }
  throw new Error("That image is too large even after resizing. Try a smaller one.");
}

async function encode(bitmap: ImageBitmap, longest: number): Promise<Blob | null> {
  const ratio = longest / Math.max(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const webp = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.86));
  if (webp?.type === "image/webp") return webp;
  return new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
}

/** FormData for uploadImage / uploadMemberPhoto. */
export async function imageForm(file: File, extra: Record<string, string> = {}): Promise<FormData> {
  const form = new FormData();
  form.set("file", await resizeImage(file));
  for (const [k, v] of Object.entries(extra)) form.set(k, v);
  return form;
}
