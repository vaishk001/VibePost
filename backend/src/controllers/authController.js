import bcrypt from 'bcrypt';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  clearAuthCookies,
  extractRefreshToken,
  issueTokenPair,
  setAuthCookies,
  verifyRefreshToken,
} from '../services/tokenService.js';

export function createAuthController(env) {
  const signup = asyncHandler(async (req, res) => {
    const { username, email, password, displayName, bio } = req.validatedBody;

    const existing = await User.findOne({
      $or: [{ email }, { username }],
    })
      .select('email username')
      .lean();

    if (existing) {
      if (existing.email === email) {
        throw new AppError(409, 'An account with this email already exists.', 'EMAIL_TAKEN', {
          field: 'email',
        });
      }
      throw new AppError(409, 'This username is already taken.', 'USERNAME_TAKEN', {
        field: 'username',
      });
    }

    const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);

    const user = await User.create({
      username,
      email,
      passwordHash,
      displayName: displayName ?? username,
      bio: bio ?? '',
      tokenVersion: 0,
    });

    const tokens = issueTokenPair(user, env);
    setAuthCookies(res, tokens, env);

    res.status(201).json({
      success: true,
      data: {
        user: user.toPrivateJSON(),
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      },
    });
  });

  const login = asyncHandler(async (req, res) => {
    const { identifier, email, username, password } = req.validatedBody;
    const rawIdentifier = (identifier || email || username || '').trim().toLowerCase();

    const query = rawIdentifier.includes('@')
      ? { email: rawIdentifier }
      : { username: rawIdentifier };

    const user = await User.findOne(query).select('+passwordHash +tokenVersion');
    if (!user) {
      throw new AppError(401, 'Invalid credentials.', 'INVALID_CREDENTIALS');
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      throw new AppError(401, 'Invalid credentials.', 'INVALID_CREDENTIALS');
    }

    const tokens = issueTokenPair(user, env);
    setAuthCookies(res, tokens, env);

    res.status(200).json({
      success: true,
      data: {
        user: user.toPrivateJSON(),
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      },
    });
  });

  const me = asyncHandler(async (req, res) => {
    res.status(200).json({
      success: true,
      data: {
        user: req.user.toPrivateJSON(),
      },
    });
  });

  const refresh = asyncHandler(async (req, res) => {
    const token = extractRefreshToken(req, env);
    if (!token) {
      throw new AppError(401, 'Refresh token is required.', 'REFRESH_TOKEN_REQUIRED');
    }

    const payload = verifyRefreshToken(token, env);
    const user = await User.findById(payload.sub).select('+tokenVersion');
    if (!user) {
      clearAuthCookies(res, env);
      throw new AppError(401, 'User account no longer exists.', 'USER_NOT_FOUND');
    }

    if ((user.tokenVersion ?? 0) !== (payload.tv ?? 0)) {
      clearAuthCookies(res, env);
      throw new AppError(401, 'Session has been revoked. Please log in again.', 'SESSION_REVOKED');
    }

    const tokens = issueTokenPair(user, env);
    setAuthCookies(res, tokens, env);

    res.status(200).json({
      success: true,
      data: {
        user: user.toPrivateJSON(),
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      },
    });
  });

  const logout = asyncHandler(async (_req, res) => {
    clearAuthCookies(res, env);
    res.status(200).json({
      success: true,
      data: {
        message: 'Logged out successfully.',
      },
    });
  });

  const logoutAll = asyncHandler(async (req, res) => {
    await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
    clearAuthCookies(res, env);
    res.status(200).json({
      success: true,
      data: {
        message: 'Logged out from all sessions.',
      },
    });
  });

  return {
    signup,
    login,
    me,
    refresh,
    logout,
    logoutAll,
  };
}

