import { AppError } from '../utils/AppError.js';

function hasUnsafeKey(value) {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some(hasUnsafeKey);
  }
  for (const key of Object.keys(value)) {
    if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return true;
    }
    if (hasUnsafeKey(value[key])) return true;
  }
  return false;
}

export function sanitizeRequestKeys(req, _res, next) {
  if (hasUnsafeKey(req.body) || hasUnsafeKey(req.query) || hasUnsafeKey(req.params)) {
    return next(
      new AppError(
        400,
        'Request contains disallowed operator or prototype keys.',
        'INVALID_REQUEST_KEYS'
      )
    );
  }
  return next();
}

export function validate({ body, query, params } = {}) {
  return (req, _res, next) => {
    try {
      if (params) {
        req.validatedParams = params.parse(req.params);
      }
      if (query) {
        req.validatedQuery = query.parse(req.query);
      }
      if (body) {
        req.validatedBody = body.parse(req.body);
      }
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

