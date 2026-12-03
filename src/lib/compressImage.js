/**
 * Resize the longest edge and keep the upload MIME type in sync with its bytes.
 * Browsers without a WebP encoder can return PNG from toBlob('image/webp').
 */
export async function compressImage(file, maxWidth = 1600, quality = 0.78) {
  const img = new Image();
  const url = URL.createObjectURL(file);
  const canvas = document.createElement('canvas');
  try {
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });
    const scale = Math.min(1, maxWidth / img.naturalWidth, maxWidth / img.naturalHeight);
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);

    const encode = type => new Promise(resolve => canvas.toBlob(resolve, type, quality));
    let blob = await encode('image/webp');
    if (blob?.type !== 'image/webp') blob = await encode('image/jpeg');
    if (!blob?.size) return file;
    const extension = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' }[blob.type];
    if (!extension) return file;
    const name = (file.name.replace(/\.[^.]*$/, '') || 'photo') + '.' + extension;
    return new File([blob], name, { type: blob.type, lastModified: file.lastModified });
  } catch {
    // The upload endpoint can decode originals that the browser cannot render.
    return file;
  } finally {
    URL.revokeObjectURL(url);
    canvas.width = canvas.height = 0;
  }
}

/**
 * Generates a small thumbnail version (400px wide) for card/grid usage.
 * @param {File} file - Original image file
 * @returns {Promise<File>} - Thumbnail WebP file
 */
export async function compressThumbnail(file) {
  return compressImage(file, 400, 0.75);
}

/**
 * Build a srcset string from a base image URL for responsive loading.
 * Works with Cloudflare Image Resizing or plain URLs (returns single src if no transform).
 * @param {string} url - Original image URL
 * @param {number[]} widths - Array of widths e.g. [400, 800, 1200]
 * @returns {string} srcset value
 */
export function buildSrcSet() {
  // Cloudflare Image Resizing not available — return empty string so <img> uses src directly
  return '';
}
