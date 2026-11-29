/**
 * Compresses an image to WebP format (with JPEG fallback) before upload.
 * Generates a full-size version (max 1600px) suitable for detail pages.
 * @param {File} file - The original image file
 * @param {number} maxWidth - Max width in pixels (default 1600)
 * @param {number} quality - Quality 0-1 (default 0.78)
 * @returns {Promise<File>} - Compressed WebP file
 */
export async function compressImage(file, maxWidth = 1600, quality = 0.78) {
  const supportsWebP = await checkWebPSupport();
  const outputType = supportsWebP ? 'image/webp' : 'image/jpeg';
  const outputExt = supportsWebP ? '.webp' : '.jpg';

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);

      let { width, height } = img;
      if (width > maxWidth || height > maxWidth) {
        const scale = Math.min(maxWidth / width, maxWidth / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) { resolve(file); return; }
          const compressed = new File(
            [blob],
            file.name.replace(/\.[^.]+$/, outputExt),
            { type: outputType, lastModified: Date.now() }
          );
          resolve(compressed);
        },
        outputType,
        quality
      );
    };

    img.onerror = () => resolve(file);
    img.src = url;
  });
}

/**
 * Generates a small thumbnail version (400px wide) for card/grid usage.
 * @param {File} file - Original image file
 * @returns {Promise<File>} - Thumbnail WebP file
 */
export async function compressThumbnail(file) {
  return compressImage(file, 400, 0.75);
}

/** Detect WebP encoding support in the current browser */
function checkWebPSupport() {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    canvas.toBlob(
      (blob) => resolve(blob !== null && blob.size > 0),
      'image/webp',
      0.5
    );
  });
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
