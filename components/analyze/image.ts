const MAX_SIDE = 1280;
const MIN_SIDE = 256;

/** Downscale to a JPEG data URL (keeps the upload small and well under the 4.5 MB request cap). */
export function toJpegDataUrl(source: CanvasImageSource, width: number, height: number): string {
  if (Math.min(width, height) < MIN_SIDE) throw new Error("That photo is too small. Try a clearer one.");

  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.88);
}

export async function fileToJpegDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    return toJpegDataUrl(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}
