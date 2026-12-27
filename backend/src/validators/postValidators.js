import { z } from 'zod';
import { isValidObjectId } from '../utils/cursor.js';

export const objectIdSchema = z
  .string()
  .trim()
  .refine((val) => isValidObjectId(val), { message: 'Invalid ID format.' });

export const postIdParamSchema = z.object({
  postId: objectIdSchema,
});

export const commentParamsSchema = z.object({
  postId: objectIdSchema,
  commentId: objectIdSchema,
});

export const createPostBodySchema = z.object({
  text: z
    .string()
    .trim()
    .max(2000, 'Post text cannot exceed 2000 characters.')
    .optional()
    .default(''),
});

const parseStringArrayField = (val) => {
  if (val === undefined || val === null || val === '') return [];
  if (Array.isArray(val)) return val.map((item) => String(item).trim()).filter(Boolean);
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        // Fall through to comma-separated parsing
      }
    }
    return trimmed
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const parseBooleanField = (val) => {
  if (typeof val === 'boolean') return val;
  if (val === 'true' || val === '1') return true;
  if (val === 'false' || val === '0' || val === '' || val === undefined || val === null) {
    return false;
  }
  return val;
};

export const updatePostBodySchema = z.object({
  text: z
    .string()
    .trim()
    .max(2000, 'Post text cannot exceed 2000 characters.')
    .optional(),
  removeImagePublicIds: z.preprocess(
    parseStringArrayField,
    z.array(z.string().trim().min(1)).max(10)
  ),
  clearImages: z.preprocess(parseBooleanField, z.boolean()).default(false),
});

export const feedQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  author: z.string().trim().toLowerCase().max(30).optional(),
  sort: z
    .enum(['newest', 'oldest', 'popular', 'most_commented', 'relevance'])
    .optional(),
  cursor: z.string().trim().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const userPostsQuerySchema = z.object({
  sort: z.enum(['newest', 'oldest', 'popular', 'most_commented']).default('newest'),
  cursor: z.string().trim().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const createCommentBodySchema = z
  .object({
    text: z
      .string({ required_error: 'Comment text is required.' })
      .trim()
      .min(1, 'Comment cannot be empty.')
      .max(1000, 'Comment cannot exceed 1000 characters.'),
  })
  .strict();

export const updateCommentBodySchema = createCommentBodySchema;

export const commentsQuerySchema = z.object({
  sort: z.enum(['newest', 'oldest']).default('oldest'),
  cursor: z.string().trim().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const likesQuerySchema = z.object({
  offset: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

