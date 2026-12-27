import { Router } from 'express';
import { createAuthController } from '../controllers/authController.js';
import { validate } from '../middleware/validate.js';
import { loginBodySchema, signupBodySchema } from '../validators/authValidators.js';

export function createAuthRouter({ env, auth, limiters }) {
  const router = Router();
  const controller = createAuthController(env);

  router.post(
    '/signup',
    limiters.authLimiter,
    validate({ body: signupBodySchema }),
    controller.signup
  );

  router.post(
    '/login',
    limiters.authLimiter,
    validate({ body: loginBodySchema }),
    controller.login
  );

  router.post('/refresh', limiters.authLimiter, controller.refresh);
  router.post('/logout', controller.logout);
  router.post('/logout-all', auth.requireAuth, controller.logoutAll);
  router.get('/me', auth.requireAuth, controller.me);

  return router;
}

