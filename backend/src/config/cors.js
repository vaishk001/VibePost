import cors from 'cors';
import { AppError } from '../utils/AppError.js';

export function createCorsMiddleware(allowedOrigins) {
  const allowAll = allowedOrigins.includes('*');
  const originSet = new Set(allowedOrigins.map((o) => o.replace(/\/+$/, '')));

  return cors({
    origin(origin, callback) {
      // Allow server-to-server requests, curl, and same-origin requests without an Origin header.
      if (!origin) {
        return callback(null, true);
      }
      if (allowAll || originSet.has(origin.replace(/\/+$/, ''))) {
        return callback(null, true);
      }
      return callback(
        new AppError(403, `CORS policy blocked request from origin: ${origin}`, 'CORS_BLOCKED')
      );
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    exposedHeaders: ['RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset', 'Retry-After'],
    maxAge: 86_400,
  });
}

