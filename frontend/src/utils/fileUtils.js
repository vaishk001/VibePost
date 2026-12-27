import { APP_CONFIG } from '../config/env';

export function validateImageFiles(fileList, existingCount = 0, maxCount = APP_CONFIG.maxImagesPerPost) {
  const files = Array.from(fileList || []);
  const accepted = [];
  const errors = [];

  for (const file of files) {
    if (!APP_CONFIG.allowedImageTypes.includes(file.type)) {
      errors.push(`"${file.name}" isn't supported. Use JPEG, PNG, WebP, or GIF.`);
      continue;
    }
    if (file.size > APP_CONFIG.maxImageSizeBytes) {
      errors.push(`"${file.name}" exceeds the ${APP_CONFIG.maxImageSizeMb} MB limit.`);
      continue;
    }
    if (existingCount + accepted.length >= maxCount) {
      errors.push(`You can attach up to ${maxCount} images per post.`);
      break;
    }
    accepted.push(file);
  }

  return { accepted, errors };
}

export function createImagePreviews(files) {
  return files.map((file) => ({
    id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`,
    file,
    previewUrl: URL.createObjectURL(file),
  }));
}

export function revokeImagePreviews(items) {
  for (const item of items || []) {
    if (item?.previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(item.previewUrl);
    }
  }
}

