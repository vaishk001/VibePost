import { z } from 'zod';
import { passwordSchema, usernameSchema } from './authValidators.js';

export const usernameParamSchema = z.object({
  username: z.string().trim().toLowerCase().min(1).max(30),
});

export const updateProfileBodySchema = z
  .object({
    username: usernameSchema.optional(),
    displayName: z.string().trim().max(60, 'Display name cannot exceed 60 characters.').optional(),
    bio: z.string().trim().max(280, 'Bio cannot exceed 280 characters.').optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.username !== undefined ||
      data.displayName !== undefined ||
      data.bio !== undefined,
    { message: 'Provide at least one profile field to update.' }
  );

export const changePasswordBodySchema = z
  .object({
    currentPassword: z
      .string({ required_error: 'Current password is required.' })
      .min(1, 'Current password is required.')
      .max(128),
    newPassword: passwordSchema,
  })
  .strict()
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from your current password.',
    path: ['newPassword'],
  });

export const deleteAccountBodySchema = z
  .object({
    password: z
      .string({ required_error: 'Password confirmation is required.' })
      .min(1, 'Password confirmation is required.')
      .max(128),
  })
  .strict();

export const searchUsersQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  cursor: z.string().trim().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(15),
});

