import { Router } from 'express';
import { createPostController } from '../controllers/postController.js';
import { validate } from '../middleware/validate.js';
import {
  commentParamsSchema,
  commentsQuerySchema,
  createCommentBodySchema,
  createPostBodySchema,
  feedQuerySchema,
  likesQuerySchema,
  postIdParamSchema,
  updateCommentBodySchema,
  updatePostBodySchema,
} from '../validators/postValidators.js';

export function createPostRouter({ env, auth, limiters, uploads }) {
  const router = Router();
  const controller = createPostController(env);

  // Public feed (optionalAuth populates isLikedByMe when signed in)
  router.get(
    '/',
    auth.optionalAuth,
    validate({ query: feedQuerySchema }),
    controller.listPosts
  );

  router.post(
    '/',
    auth.requireAuth,
    limiters.writeLimiter,
    uploads.maybeParsePostMultipart,
    validate({ body: createPostBodySchema }),
    controller.createPost
  );

  router.get(
    '/:postId',
    auth.optionalAuth,
    validate({ params: postIdParamSchema }),
    controller.getPostById
  );

  router.patch(
    '/:postId',
    auth.requireAuth,
    limiters.writeLimiter,
    uploads.maybeParsePostMultipart,
    validate({ params: postIdParamSchema, body: updatePostBodySchema }),
    controller.updatePost
  );

  router.delete(
    '/:postId',
    auth.requireAuth,
    limiters.writeLimiter,
    validate({ params: postIdParamSchema }),
    controller.deletePost
  );

  // Likes (embedded in posts, atomic updates)
  router.get(
    '/:postId/likes',
    validate({ params: postIdParamSchema, query: likesQuerySchema }),
    controller.getPostLikes
  );

  router.post(
    '/:postId/like',
    auth.requireAuth,
    limiters.writeLimiter,
    validate({ params: postIdParamSchema }),
    controller.likePost
  );

  router.delete(
    '/:postId/like',
    auth.requireAuth,
    limiters.writeLimiter,
    validate({ params: postIdParamSchema }),
    controller.unlikePost
  );

  // Comments CRUD (embedded in posts, atomic updates)
  router.get(
    '/:postId/comments',
    validate({ params: postIdParamSchema, query: commentsQuerySchema }),
    controller.getPostComments
  );

  router.post(
    '/:postId/comments',
    auth.requireAuth,
    limiters.writeLimiter,
    validate({ params: postIdParamSchema, body: createCommentBodySchema }),
    controller.addComment
  );

  router.patch(
    '/:postId/comments/:commentId',
    auth.requireAuth,
    limiters.writeLimiter,
    validate({ params: commentParamsSchema, body: updateCommentBodySchema }),
    controller.updateComment
  );

  router.delete(
    '/:postId/comments/:commentId',
    auth.requireAuth,
    limiters.writeLimiter,
    validate({ params: commentParamsSchema }),
    controller.deleteComment
  );

  return router;
}

