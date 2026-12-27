import { cloudinary, assertCloudinaryConfigured } from '../config/cloudinary.js';
import { AppError } from '../utils/AppError.js';

export function uploadImageBuffer(buffer, env, { subfolder = 'posts', transformation } = {}) {
  assertCloudinaryConfigured(env);

  const folder = `${env.cloudinary.folder}/${subfolder}`.replace(/\/+/g, '/');
  const folderOption =
    env.cloudinary.folderMode === 'fixed' ? { folder } : { asset_folder: folder };

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        ...folderOption,
        resource_type: 'image',
        unique_filename: true,
        overwrite: false,
        ...(transformation ? { transformation } : {}),
      },
      (error, result) => {
        if (error) {
          return reject(
            new AppError(
              502,
              error.message || 'Failed to upload image to Cloudinary.',
              'CLOUDINARY_UPLOAD_FAILED'
            )
          );
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes,
        });
      }
    );

    uploadStream.end(buffer);
  });
}

export async function uploadMultipleImageBuffers(files, env, options = {}) {
  if (!files || files.length === 0) return [];
  assertCloudinaryConfigured(env);

  const uploaded = [];
  try {
    for (const file of files) {
      const asset = await uploadImageBuffer(file.buffer, env, options);
      uploaded.push(asset);
    }
    return uploaded;
  } catch (err) {
    // Roll back any already-uploaded images from this batch to avoid orphans.
    if (uploaded.length > 0) {
      await deleteCloudinaryImages(
        uploaded.map((img) => img.publicId),
        env
      );
    }
    throw err;
  }
}

export async function deleteCloudinaryImage(publicId, env) {
  if (!publicId || !env.cloudinary.configured) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image', invalidate: true });
  } catch (err) {
    if (!env.isTest) {
      console.error(`[CLOUDINARY] Failed to delete asset ${publicId}:`, err.message);
    }
  }
}

export async function deleteCloudinaryImages(publicIds, env) {
  if (!Array.isArray(publicIds) || publicIds.length === 0 || !env.cloudinary.configured) {
    return;
  }
  await Promise.allSettled(
    publicIds.filter(Boolean).map((publicId) => deleteCloudinaryImage(publicId, env))
  );
}

