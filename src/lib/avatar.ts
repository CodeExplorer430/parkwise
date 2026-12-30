/**
 * Client-side profile avatar validation, center square-crop math, and Canvas compression.
 * Produces compact 256x256 WebP/JPEG Data URIs persisted in users.avatar_url so avatars survive
 * Render Free Tier container restarts and work identically on TiDB Cloud, Docker, and XAMPP.
 */

export const MAX_RAW_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB input cap
export const MAX_COMPRESSED_DATA_URI_CHARS = 180_000; // <= ~135 KB binary (under 150 KB PHP ceiling)
export const ALLOWED_AVATAR_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export interface SquareCropRect {
  sx: number;
  sy: number;
  size: number;
}

export function computeSquareCenterCrop(width: number, height: number): SquareCropRect {
  const safeW = Math.max(1, Math.floor(width));
  const safeH = Math.max(1, Math.floor(height));
  const size = Math.min(safeW, safeH);
  return {
    sx: Math.floor((safeW - size) / 2),
    sy: Math.floor((safeH - size) / 2),
    size,
  };
}

export function validateAvatarFileMeta(mimeType: string, byteSize: number): string | null {
  if (!ALLOWED_AVATAR_MIME_TYPES.includes(mimeType as (typeof ALLOWED_AVATAR_MIME_TYPES)[number])) {
    return "Please choose a JPEG, PNG, WebP, or GIF image.";
  }
  if (byteSize <= 0 || byteSize > MAX_RAW_AVATAR_BYTES) {
    return "Image must be smaller than 5 MB before resizing.";
  }
  return null;
}

export function getUserInitials(fullName?: string | null): string {
  const cleaned = (fullName ?? "").trim();
  if (!cleaned) return "PW";
  return cleaned
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export async function processAvatarFile(file: File, targetSize = 256): Promise<string> {
  const metaErr = validateAvatarFileMeta(file.type, file.size);
  if (metaErr) {
    throw new Error(metaErr);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode the selected image file."));
      el.src = objectUrl;
    });

    const crop = computeSquareCenterCrop(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas image processing is not supported in this browser.");
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetSize, targetSize);
    ctx.drawImage(img, crop.sx, crop.sy, crop.size, crop.size, 0, 0, targetSize, targetSize);

    // Prefer WebP for smaller size, fall back cleanly to JPEG
    let dataUrl = canvas.toDataURL("image/webp", 0.82);
    if (!dataUrl.startsWith("data:image/webp;base64,")) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.84);
    }
    if (dataUrl.length > MAX_COMPRESSED_DATA_URI_CHARS) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.7);
    }
    if (dataUrl.length > MAX_COMPRESSED_DATA_URI_CHARS) {
      throw new Error("Compressed photo is still too large. Try a simpler image.");
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
