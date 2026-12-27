import { v2 as cloudinary } from 'cloudinary';
import { AppError } from '../utils/AppError.js';

let isConfigured = false;

export function configureCloudinary(env) {
  if (!env.cloudinary.configured) {
    isConfigured = false;
    return false;
  }

  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });

  isConfigured = true;
  return true;
}

export function assertCloudinaryConfigured(env) {
  if (!isConfigured || !env.cloudinary.configured) {
    throw new AppError(
      503,
      'Image upload service is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.',
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }
}

export { cloudinary };

