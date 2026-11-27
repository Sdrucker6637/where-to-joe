"use client";

/** Downscales an image client-side to a JPEG data URL small enough to store
 *  as its own Firestore document (well under the 1 MiB document cap). */
export async function compressImage(file: File, maxDim = 1100, quality = 0.78): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("That file isn't an image.");
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Couldn't read that image."));
      i.src = url;
    });
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Image processing isn't supported in this browser.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    let q = quality;
    let data = canvas.toDataURL("image/jpeg", q);
    while (data.length > 700_000 && q > 0.4) {
      q -= 0.1;
      data = canvas.toDataURL("image/jpeg", q);
    }
    if (data.length > 900_000) throw new Error("That photo is too large even after compression.");
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}
