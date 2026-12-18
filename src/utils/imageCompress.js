/**
 * Compress an image File in the browser before uploading.
 * Resizes to maxDimension (default 1600px) and encodes as WebP (or JPEG fallback).
 */
export async function compressImageFile(file, { maxDimension = 1600, quality = 0.78 } = {}) {
  if (!file || !file.type.startsWith('image/')) {
    return file;
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const tryType = (mime) =>
    new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), mime, quality));

  let blob = await tryType('image/webp');
  let ext = '.webp';
  if (!blob || blob.type !== 'image/webp') {
    blob = await tryType('image/jpeg');
    ext = '.jpg';
  }

  if (!blob || blob.size >= file.size) {
    return file;
  }

  const baseName = file.name.replace(/\.[^.]+$/, '');
  return new File([blob], `${baseName}${ext}`, { type: blob.type });
}

export function formatBytes(bytes) {
  const num = Number(bytes) || 0;
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}
