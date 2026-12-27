import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { createCorsMiddleware } from './config/cors.js';
import { configureCloudinary } from './config/cloudinary.js';
import { createRateLimiters } from './middleware/rateLimiter.js';
import { createUploadMiddleware } from './middleware/upload.js';
import { createAuthMiddleware } from './middleware/auth.js';
import { sanitizeRequestKeys } from './middleware/validate.js';
import { notFoundHandler } from './middleware/notFound.js';
import { createErrorHandler } from './middleware/errorHandler.js';
import { createApiRouter } from './routes/index.js';

export function createApp(env) {
  configureCloudinary(env);

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.trustProxy);

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // CORS
  app.use(createCorsMiddleware(env.corsOrigins));

  // Logging
  if (!env.isTest) {
    app.use(morgan(env.isProduction ? 'combined' : 'dev'));
  }

  // Body & cookie parsing
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  // Prevent MongoDB operator injection / prototype pollution keys
  app.use(sanitizeRequestKeys);

  // Rate limiting & shared middleware dependencies
  const limiters = createRateLimiters(env);
  const uploads = createUploadMiddleware(env);
  const auth = createAuthMiddleware(env);

  app.use('/api', limiters.apiLimiter);
  app.use('/api/v1', createApiRouter({ env, auth, limiters, uploads }));

  // Root metadata route
  app.get('/', (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        name: 'VibePost API',
        version: '1.0.0',
        health: '/api/v1/health',
        apiBase: '/api/v1',
      },
    });
  });

  // 404 & centralized error handling
  app.use(notFoundHandler);
  app.use(createErrorHandler(env));

  return app;
}

