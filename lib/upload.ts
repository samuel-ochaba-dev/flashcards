// Browser-side helpers: shrink photos before sending (less data for the student, fewer tokens for the AI).

export type UploadImage = { data: string; type: "image/jpeg" };

export async function photoToBase64(file: File, maxSide = 1600, quality = 0.8): Promise<UploadImage> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const url = canvas.toDataURL("image/jpeg", quality);
  return { data: url.slice(url.indexOf(",") + 1), type: "image/jpeg" };
}

export const MAX_PDF_BYTES = 3 * 1024 * 1024; // the server accepts ~4 MB per request

export async function fileToBase64(file: File): Promise<string> {
  const buf = new Uint8Array(await file.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin);
}

// Everything the student picked, ready for a server action.
export async function buildUpload(p: { photos?: File[]; pdf?: File | null; text?: string }) {
  const images = await Promise.all((p.photos ?? []).map((f) => photoToBase64(f)));
  return {
    images: images.length ? images : undefined,
    pdf: p.pdf ? await fileToBase64(p.pdf) : undefined,
    text: p.text?.trim() || undefined,
  };
}
