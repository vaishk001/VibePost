import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError.js';

function parseDurationToMs(duration) {
  if (typeof duration === 'number') return duration * 1000;
  const match = /^(\d+)(s|m|h|d)$/i.exec(String(duration).trim());
  if (!match) return 15 * 60 * 1000;
  const amount = Number.parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * multipliers[unit];
}

export function issueTokenPair(user, env) {
  const userId = user._id.toString();
  const tokenVersion = typeof user.tokenVersion === 'number' ? user.tokenVersion : 0;

  const accessToken = jwt.sign(
    {
      sub: userId,
      username: user.username,
      tv: tokenVersion,
      type: 'access',
    },
    env.jwt.accessSecret,
    {
      expiresIn: env.jwt.accessExpiresIn,
      issuer: env.jwt.issuer,
      audience: env.jwt.audience,
    }
  );

  const refreshToken = jwt.sign(
    {
      sub: userId,
      tv: tokenVersion,
      type: 'refresh',
    },
    env.jwt.refreshSecret,
    {
      expiresIn: env.jwt.refreshExpiresIn,
      issuer: env.jwt.issuer,
      audience: env.jwt.audience,
    }
  );

  return {
    accessToken,
    refreshToken,
    accessMaxAgeMs: parseDurationToMs(env.jwt.accessExpiresIn),
    refreshMaxAgeMs: parseDurationToMs(env.jwt.refreshExpiresIn),
  };
}

export function verifyAccessToken(token, env) {
  const payload = jwt.verify(token, env.jwt.accessSecret, {
    issuer: env.jwt.issuer,
    audience: env.jwt.audience,
  });
  if (payload.type !== 'access' || !payload.sub) {
    throw new AppError(401, 'Invalid access token type.', 'INVALID_TOKEN');
  }
  return payload;
}

export function verifyRefreshToken(token, env) {
  const payload = jwt.verify(token, env.jwt.refreshSecret, {
    issuer: env.jwt.issuer,
    audience: env.jwt.audience,
  });
  if (payload.type !== 'refresh' || !payload.sub) {
    throw new AppError(401, 'Invalid refresh token type.', 'INVALID_TOKEN');
  }
  return payload;
}

function getBaseCookieOptions(env) {
  return {
    httpOnly: true,
    sameSite: env.cookie.sameSite,
    secure: env.cookie.secure,
    path: '/',
    ...(env.cookie.domain ? { domain: env.cookie.domain } : {}),
  };
}

export function setAuthCookies(res, tokens, env) {
  const base = getBaseCookieOptions(env);
  res.cookie(env.cookie.accessName, tokens.accessToken, {
    ...base,
    maxAge: tokens.accessMaxAgeMs,
  });
  res.cookie(env.cookie.refreshName, tokens.refreshToken, {
    ...base,
    maxAge: tokens.refreshMaxAgeMs,
  });
}

export function clearAuthCookies(res, env) {
  const base = getBaseCookieOptions(env);
  res.clearCookie(env.cookie.accessName, base);
  res.clearCookie(env.cookie.refreshName, base);
}

export function extractAccessToken(req, env) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookieToken = req.cookies?.[env.cookie.accessName];
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return cookieToken.trim();
  }
  return null;
}

export function extractRefreshToken(req, env) {
  const cookieToken = req.cookies?.[env.cookie.refreshName];
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return cookieToken.trim();
  }
  if (req.body && typeof req.body.refreshToken === 'string' && req.body.refreshToken.trim()) {
    return req.body.refreshToken.trim();
  }
  return null;
}

