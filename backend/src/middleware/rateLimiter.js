import rateLimit from 'express-rate-limit';

const buildLimiter = ({ windowMs, max, code, message }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler(_req, res) {
      res.status(429).json({
        success: false,
        error: {
          code,
          message,
        },
      });
    },
  });

export function createRateLimiters(env) {
  return {
    apiLimiter: buildLimiter({
      windowMs: env.rateLimit.windowMs,
      max: env.rateLimit.max,
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests. Please slow down and try again later.',
    }),
    authLimiter: buildLimiter({
      windowMs: env.rateLimit.windowMs,
      max: env.rateLimit.authMax,
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      message: 'Too many authentication attempts. Please try again later.',
    }),
    writeLimiter: buildLimiter({
      windowMs: env.rateLimit.windowMs,
      max: env.rateLimit.writeMax,
      code: 'WRITE_RATE_LIMIT_EXCEEDED',
      message: 'Too many write requests. Please slow down and try again later.',
    }),
  };
}

