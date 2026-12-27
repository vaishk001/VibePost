import { ZodError } from 'zod';
import multer from 'multer';
import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';

function formatZodError(err) {
  return err.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}

export function createErrorHandler(env) {
  // eslint-disable-next-line no-unused-vars
  return function errorHandler(err, _req, res, _next) {
    let statusCode = 500;
    let code = 'INTERNAL_SERVER_ERROR';
    let message = 'An unexpected error occurred.';
    let details = null;

    if (err instanceof AppError) {
      statusCode = err.statusCode;
      code = err.code;
      message = err.message;
      details = err.details;
    } else if (err instanceof ZodError) {
      statusCode = 400;
      code = 'VALIDATION_ERROR';
      message = 'Request validation failed.';
      details = formatZodError(err);
    } else if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        statusCode = 413;
        code = 'FILE_TOO_LARGE';
        message = `Image size exceeds the maximum limit of ${env.uploads.maxImageSizeMb} MB.`;
      } else if (err.code === 'LIMIT_FILE_COUNT') {
        statusCode = 400;
        code = 'TOO_MANY_FILES';
        message = `You can upload at most ${env.uploads.maxImagesPerPost} images per request.`;
      } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        statusCode = 400;
        code = 'UNEXPECTED_FILE_FIELD';
        message = `Unexpected file field '${err.field || 'unknown'}'.`;
      } else {
        statusCode = 400;
        code = 'UPLOAD_ERROR';
        message = err.message;
      }
    } else if (err instanceof mongoose.Error.ValidationError) {
      statusCode = 400;
      code = 'MONGOOSE_VALIDATION_ERROR';
      message = 'Database validation failed.';
      details = Object.values(err.errors).map((e) => ({
        field: e.path,
        message: e.message,
      }));
    } else if (err instanceof mongoose.Error.CastError) {
      statusCode = 400;
      code = 'INVALID_IDENTIFIER';
      message = `Invalid value for field '${err.path}'.`;
    } else if (err?.code === 11000) {
      statusCode = 409;
      code = 'DUPLICATE_KEY';
      const duplicateField = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
      message = `A record with that ${duplicateField} already exists.`;
      details = { field: duplicateField };
    } else if (err?.name === 'JsonWebTokenError') {
      statusCode = 401;
      code = 'INVALID_TOKEN';
      message = 'Authentication token is invalid.';
    } else if (err?.name === 'TokenExpiredError') {
      statusCode = 401;
      code = 'TOKEN_EXPIRED';
      message = 'Authentication token has expired.';
    } else if (err?.type === 'entity.parse.failed') {
      statusCode = 400;
      code = 'INVALID_JSON';
      message = 'Malformed JSON request body.';
    } else if (err?.type === 'entity.too.large') {
      statusCode = 413;
      code = 'PAYLOAD_TOO_LARGE';
      message = 'Request body exceeds allowed size limit.';
    }

    if (!env.isTest && statusCode >= 500) {
      console.error('[ERROR]', err);
    }

    const payload = {
      success: false,
      error: {
        code,
        message,
        ...(details ? { details } : {}),
        ...(!env.isProduction && statusCode >= 500 ? { stack: err.stack } : {}),
      },
    };

    res.status(statusCode).json(payload);
  };
}

