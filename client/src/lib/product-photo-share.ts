"use client";

/**
 * Fetches an image cleanly with CORS and converts it to a PNG Blob via offscreen canvas
 * so ClipboardItem supports direct image pasting (`Cmd+V` / `Ctrl+V`) inside WhatsApp.
 */
async function convertUrlToPngBlob(imageUrl: string): Promise<Blob> {
  const res = await fetch(imageUrl, { mode: "cors" });
  if (!res.ok) {
    throw new Error(`Failed to fetch photo (${res.status})`);
  }
  const srcBlob = await res.blob();

  if (srcBlob.type === "image/png") {
    return srcBlob;
  }

  const bitmapUrl = URL.createObjectURL(srcBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode product photo"));
      el.src = bitmapUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || 800;
    canvas.height = img.naturalHeight || 1000;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas context unavailable");
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("PNG encoding failed"))),
        "image/png"
      );
    });
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export async function copyProductPhotoToClipboard(imageUrl: string): Promise<boolean> {
  if (
    typeof navigator === "undefined" ||
    !navigator.clipboard?.write ||
    typeof ClipboardItem === "undefined"
  ) {
    return false;
  }
  try {
    const pngPromise = convertUrlToPngBlob(imageUrl);
    await navigator.clipboard.write([
      new ClipboardItem({
        "image/png": pngPromise,
      }),
    ]);
    return true;
  } catch {
    return false;
  }
}

export async function downloadProductPhotoFile(
  imageUrl: string,
  filename: string
): Promise<boolean> {
  try {
    const res = await fetch(imageUrl, { mode: "cors" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(objUrl), 2500);
    return true;
  } catch {
    return false;
  }
}

export async function shareProductPhotoAndMessage(params: {
  imageUrl: string;
  filename: string;
  title: string;
  text: string;
}): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.share) {
    return false;
  }
  try {
    const res = await fetch(params.imageUrl, { mode: "cors" });
    if (!res.ok) return false;
    const blob = await res.blob();
    const file = new File([blob], params.filename, {
      type: blob.type || "image/jpeg",
    });

    if (navigator.canShare && !navigator.canShare({ files: [file] })) {
      return false;
    }

    await navigator.share({
      title: params.title,
      text: params.text,
      files: [file],
    });
    return true;
  } catch {
    return false;
  }
}
