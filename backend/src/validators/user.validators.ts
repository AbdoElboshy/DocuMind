import { z } from 'zod';

// ═══════════════════════════════════════════════════════
//  User Validators
//  Zod schemas for user profile endpoints.
// ═══════════════════════════════════════════════════════

/**
 * Reusable password rule (same as auth).
 */
const passwordRule = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(
    /[^A-Za-z0-9]/,
    'Password must contain at least one special character',
  );

// ── Update Profile ──────────────────────────────────

export const updateProfileSchema = z.object({
  firstName: z
    .string()
    .max(50, 'First name must be at most 50 characters')
    .trim()
    .optional(),
  lastName: z
    .string()
    .max(50, 'Last name must be at most 50 characters')
    .trim()
    .optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

// ── Change Password ─────────────────────────────────

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordRule,
});

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
