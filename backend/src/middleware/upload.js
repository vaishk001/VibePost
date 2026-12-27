import multer from 'multer';
import { AppError } from '../utils/AppError.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

function matchesMagicBytes(buffer, mimeType) {
  if (!buffer || buffer.length < 12) return false;

  switch (mimeType) {
    case 'image/jpeg':
      // FF D8 FF
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/png':
      // 89 50 4E 47 0D 0A 1A 0A
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    case 'image/gif': {
      // GIF87a or GIF89a
      const sig = buffer.subarray(0, 6).toString('ascii');
      return sig === 'GIF87a' || sig === 'GIF89a';
    }
    case 'image/webp': {
      // RIFF....WEBP
      const riff = buffer.subarray(0, 4).toString('ascii');
      const webp = buffer.subarray(8, 12).toString('ascii');
      return riff === 'RIFF' && webp === 'WEBP';
    }
    default:
      return false;
  }
}

export function validateUploadedImages(files) {
  if (!files || files.length === 0) return;

  for (const file of files) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      throw new AppError(
        400,
        `Unsupported image format '${file.mimetype}'. Allowed formats: JPEG, PNG, WebP, GIF.`,
        'INVALID_IMAGE_TYPE'
      );
    }
    if (!matchesMagicBytes(file.buffer, file.mimetype)) {
      throw new AppError(
        400,
        `Uploaded file '${file.originalname}' content does not match declared MIME type '${file.mimetype}'.`,
        'INVALID_IMAGE_SIGNATURE'
      );
    }
  }
}

export function collectUploadedFiles(req) {
  if (req.file) return [req.file];
  if (Array.isArray(req.files)) return req.files;
  if (req.files && typeof req.files === 'object') {
    const combined = [];
    for (const fieldFiles of Object.values(req.files)) {
      if (Array.isArray(fieldFiles)) {
        combined.push(...fieldFiles);
      }
    }
    return combined;
  }
  return [];
}

export function createUploadMiddleware(env) {
  const storage = multer.memoryStorage();

  const fileFilter = (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new AppError(
          400,
          `Unsupported image format '${file.mimetype}'. Allowed formats: JPEG, PNG, WebP, GIF.`,
          'INVALID_IMAGE_TYPE'
        )
      );
    }
    return cb(null, true);
  };

  const multerInstance = multer({
    storage,
    fileFilter,
    limits: {
      fileSize: env.uploads.maxImageSizeBytes,
      files: env.uploads.maxImagesPerPost,
    },
  });

  const maybeParsePostMultipart = (req, res, next) => {
    if (!req.is('multipart/form-data')) {
      return next();
    }
    return multerInstance.fields([
      { name: 'image', maxCount: 1 },
      { name: 'images', maxCount: env.uploads.maxImagesPerPost },
    ])(req, res, (err) => {
      if (err) return next(err);
      const files = collectUploadedFiles(req);
      if (files.length > env.uploads.maxImagesPerPost) {
        return next(
          new AppError(
            400,
            `A post can contain at most ${env.uploads.maxImagesPerPost} images.`,
            'TOO_MANY_IMAGES'
          )
        );
      }
      try {
        validateUploadedImages(files);
        req.uploadedImages = files;
        return next();
      } catch (validationError) {
        return next(validationError);
      }
    });
  };

  const parseSingleAvatar = (req, res, next) => {
    return multerInstance.single('avatar')(req, res, (err) => {
      if (err) return next(err);
      const files = collectUploadedFiles(req);
      try {
        validateUploadedImages(files);
        return next();
      } catch (validationError) {
        return next(validationError);
      }
    });
  };

  return {
    maybeParsePostMultipart,
    parseSingleAvatar,
  };
}

