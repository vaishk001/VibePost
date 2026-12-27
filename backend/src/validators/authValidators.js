import { z } from 'zod';

export const usernameSchema = z
  .string({ required_error: 'Username is required.' })
  .trim()
  .toLowerCase()
  .min(3, 'Username must be at least 3 characters.')
  .max(30, 'Username cannot exceed 30 characters.')
  .regex(
    /^[a-z0-9](?:[a-z0-9_]*[a-z0-9])?$/,
    'Username may contain only lowercase letters, numbers, and underscores, and cannot start or end with an underscore.'
  );

export const emailSchema = z
  .string({ required_error: 'Email is required.' })
  .trim()
  .toLowerCase()
  .email('Please provide a valid email address.')
  .max(254, 'Email cannot exceed 254 characters.');

export const passwordSchema = z
  .string({ required_error: 'Password is required.' })
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password cannot exceed 128 characters.')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
  .regex(/[0-9]/, 'Password must contain at least one number.');

export const signupBodySchema = z
  .object({
    username: usernameSchema,
    email: emailSchema,
    password: passwordSchema,
    displayName: z.string().trim().max(60, 'Display name cannot exceed 60 characters.').optional(),
    bio: z.string().trim().max(280, 'Bio cannot exceed 280 characters.').optional(),
  })
  .strict();

export const loginBodySchema = z
  .object({
    identifier: z.string().trim().min(1).max(254).optional(),
    email: z.string().trim().min(1).max(254).optional(),
    username: z.string().trim().min(1).max(30).optional(),
    password: z.string({ required_error: 'Password is required.' }).min(1, 'Password is required.').max(128),
  })
  .strict()
  .refine((data) => Boolean(data.identifier || data.email || data.username), {
    message: 'Provide email, username, or identifier to log in.',
    path: ['identifier'],
  });

