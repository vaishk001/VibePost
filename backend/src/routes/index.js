import { Router } from 'express';
import { createHealthRouter } from './healthRoutes.js';
import { createAuthRouter } from './authRoutes.js';
import { createUserRouter } from './userRoutes.js';
import { createPostRouter } from './postRoutes.js';

export function createApiRouter({ env, auth, limiters, uploads }) {
  const router = Router();

  router.use('/health', createHealthRouter(env));
  router.use('/auth', createAuthRouter({ env, auth, limiters }));
  router.use('/users', createUserRouter({ env, auth, limiters, uploads }));
  router.use('/posts', createPostRouter({ env, auth, limiters, uploads }));

  return router;
}

