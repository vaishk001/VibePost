const rawBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() || '/api/v1';

export const APP_CONFIG = Object.freeze({
  apiBaseUrl: rawBaseUrl.replace(/\/+$/, ''),
  maxImageSizeMb: Number(import.meta.env.VITE_MAX_IMAGE_SIZE_MB) || 5,
  maxImageSizeBytes: (Number(import.meta.env.VITE_MAX_IMAGE_SIZE_MB) || 5) * 1024 * 1024,
  maxImagesPerPost: Number(import.meta.env.VITE_MAX_IMAGES_PER_POST) || 4,
  maxPostTextLength: 2000,
  maxCommentLength: 1000,
  maxBioLength: 280,
  maxDisplayNameLength: 60,
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
});

