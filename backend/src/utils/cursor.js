import mongoose from 'mongoose';
import { AppError } from './AppError.js';

export function encodeCursor(payload) {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function decodeCursor(cursorString, expectedSort) {
  if (!cursorString || typeof cursorString !== 'string') {
    throw new AppError(400, 'Invalid cursor parameter.', 'INVALID_CURSOR');
  }

  let parsed;
  try {
    const raw = Buffer.from(cursorString, 'base64url').toString('utf8');
    parsed = JSON.parse(raw);
  } catch {
    throw new AppError(400, 'Malformed pagination cursor.', 'INVALID_CURSOR');
  }

  if (!parsed || typeof parsed !== 'object' || typeof parsed.id !== 'string') {
    throw new AppError(400, 'Malformed pagination cursor payload.', 'INVALID_CURSOR');
  }

  if (!isValidObjectId(parsed.id)) {
    throw new AppError(400, 'Invalid cursor identifier.', 'INVALID_CURSOR');
  }

  if (expectedSort && parsed.sort !== expectedSort) {
    throw new AppError(
      400,
      `Pagination cursor does not match sort order '${expectedSort}'.`,
      'CURSOR_SORT_MISMATCH'
    );
  }

  return parsed;
}

const OBJECT_ID_HEX_REGEX = /^[0-9a-fA-F]{24}$/;

export function isValidObjectId(id) {
  return typeof id === 'string' && OBJECT_ID_HEX_REGEX.test(id);
}

