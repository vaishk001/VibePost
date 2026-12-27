import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { extractAccessToken, verifyAccessToken } from '../services/tokenService.js';

export function createAuthMiddleware(env) {
  const resolveUserFromToken = async (token) => {
    const payload = verifyAccessToken(token, env);
    const user = await User.findById(payload.sub).select('+tokenVersion');
    if (!user) {
      throw new AppError(401, 'User account no longer exists.', 'USER_NOT_FOUND');
    }
    if ((user.tokenVersion ?? 0) !== (payload.tv ?? 0)) {
      throw new AppError(401, 'Session has been revoked. Please log in again.', 'SESSION_REVOKED');
    }
    return user;
  };

  const requireAuth = asyncHandler(async (req, _res, next) => {
    const token = extractAccessToken(req, env);
    if (!token) {
      throw new AppError(401, 'Authentication required.', 'AUTH_REQUIRED');
    }
    req.user = await resolveUserFromToken(token);
    next();
  });

  const optionalAuth = asyncHandler(async (req, _res, next) => {
    const token = extractAccessToken(req, env);
    if (!token) {
      req.user = null;
      return next();
    }
    try {
      req.user = await resolveUserFromToken(token);
    } catch {
      req.user = null;
    }
    return next();
  });

  return { requireAuth, optionalAuth };
}

