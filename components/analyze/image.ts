// Haut.AI rejects small faces as low resolution: a 1300 px wide selfie fails, 2000 px passes.
const MAX_SIDE = 2560;
// Vercel caps request bodies at 4.5 MB, and this string is the body.
const MAX_CHARS = 4_000_000;
const MIN_SIDE = 256;

/** Downscale to a JPEG data URL that stays under the request cap. */
export function toJpegDataUrl(source: CanvasImageSource, width: number, height: number): string {
  if (Math.min(width, height) < MIN_SIDE) throw new Error("That photo is too small. Try a clearer one.");

  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);

  for (const quality of [0.9, 0.8, 0.65]) {
    const url = canvas.toDataURL("image/jpeg", quality);
    if (url.length <= MAX_CHARS) return url;
  }
  return canvas.toDataURL("image/jpeg", 0.5);
}

export async function fileToJpegDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    return toJpegDataUrl(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}
