function normalizeApiBaseUrl(raw) {
  const cleaned = (raw?.trim() || '/api/v1').replace(/\/+$/, '');
  if (!cleaned) return '/api/v1';
  // If a deployed origin was provided without /api/v1 (e.g. https://api.onrender.com), append it
  if (/^https?:\/\/[^/]+$/i.test(cleaned)) {
    return `${cleaned}/api/v1`;
  }
  return cleaned;
}

export const APP_CONFIG = Object.freeze({
  apiBaseUrl: normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL),
  maxImageSizeMb: Number(import.meta.env.VITE_MAX_IMAGE_SIZE_MB) || 5,
  maxImageSizeBytes: (Number(import.meta.env.VITE_MAX_IMAGE_SIZE_MB) || 5) * 1024 * 1024,
  maxImagesPerPost: Number(import.meta.env.VITE_MAX_IMAGES_PER_POST) || 4,
  maxPostTextLength: 2000,
  maxCommentLength: 1000,
  maxBioLength: 280,
  maxDisplayNameLength: 60,
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
});

