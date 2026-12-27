import { Router } from 'express';
import { createUserController } from '../controllers/userController.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordBodySchema,
  deleteAccountBodySchema,
  searchUsersQuerySchema,
  updateProfileBodySchema,
  usernameParamSchema,
} from '../validators/userValidators.js';
import { userPostsQuerySchema } from '../validators/postValidators.js';

export function createUserRouter({ env, auth, limiters, uploads }) {
  const router = Router();
  const controller = createUserController(env);

  // Public user search & listing
  router.get(
    '/',
    validate({ query: searchUsersQuerySchema }),
    controller.searchUsers
  );

  // Authenticated profile management (/me routes must precede /:username)
  router.patch(
    '/me',
    auth.requireAuth,
    limiters.writeLimiter,
    validate({ body: updateProfileBodySchema }),
    controller.updateProfile
  );

  router.patch(
    '/me/avatar',
    auth.requireAuth,
    limiters.writeLimiter,
    uploads.parseSingleAvatar,
    controller.updateAvatar
  );

  router.delete(
    '/me/avatar',
    auth.requireAuth,
    limiters.writeLimiter,
    controller.deleteAvatar
  );

  router.patch(
    '/me/password',
    auth.requireAuth,
    limiters.authLimiter,
    validate({ body: changePasswordBodySchema }),
    controller.changePassword
  );

  router.delete(
    '/me',
    auth.requireAuth,
    limiters.authLimiter,
    validate({ body: deleteAccountBodySchema }),
    controller.deleteAccount
  );

  // Public profile & authored posts
  router.get(
    '/:username',
    validate({ params: usernameParamSchema }),
    controller.getPublicProfile
  );

  router.get(
    '/:username/posts',
    auth.optionalAuth,
    validate({ params: usernameParamSchema, query: userPostsQuerySchema }),
    controller.getUserPosts
  );

  return router;
}

