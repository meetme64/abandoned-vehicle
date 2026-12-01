/**
 * Photo uploads are stored as data URLs inside the same browser-local
 * record (see storage.ts) — there is no server to upload to. A size cap
 * keeps a handful of photos from blowing past localStorage's quota
 * (typically ~5-10MB per origin).
 */
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024; // 4 MB

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}
