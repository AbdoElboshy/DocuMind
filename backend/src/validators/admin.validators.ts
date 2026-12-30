import { z } from 'zod';

// ═══════════════════════════════════════════════════════
//  Admin Validators
// ═══════════════════════════════════════════════════════

const passwordRule = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Must contain an uppercase letter')
  .regex(/[a-z]/, 'Must contain a lowercase letter')
  .regex(/[0-9]/, 'Must contain a number')
  .regex(/[^A-Za-z0-9]/, 'Must contain a special character');

// ── User Management ──────────────────────────────────

export const createUserSchema = z.object({
  email: z.string().email('Invalid email').toLowerCase().trim(),
  password: passwordRule,
  firstName: z.string().min(1).max(50).trim(),
  lastName: z.string().min(1).max(50).trim(),
  role: z.enum(['USER', 'ADMIN']).default('USER'),
  isSuperAdmin: z.boolean().default(false),
});

export const updateUserSchema = z.object({
  firstName: z.string().min(1).max(50).trim().optional(),
  lastName: z.string().min(1).max(50).trim().optional(),
  role: z.enum(['USER', 'ADMIN']).optional(),
  isSuperAdmin: z.boolean().optional(),
  isActive: z.boolean().optional(),
  isVerified: z.boolean().optional(),
});

export const suspendUserSchema = z.object({
  reason: z.string().min(1, 'Suspension reason is required').max(500),
});

export const resetUserPasswordSchema = z.object({
  newPassword: passwordRule,
});

// ── SMTP ─────────────────────────────────────────────

export const smtpSettingsSchema = z.object({
  host: z.string().min(1, 'SMTP host is required'),
  port: z.coerce.number().int().min(1).max(65535).default(587),
  secure: z.boolean().default(false),
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
  fromName: z.string().min(1, 'Sender name is required').max(100),
  fromEmail: z.string().email('Invalid sender email'),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type SuspendUserInput = z.infer<typeof suspendUserSchema>;
export type ResetUserPasswordInput = z.infer<typeof resetUserPasswordSchema>;
export type SmtpSettingsInput = z.infer<typeof smtpSettingsSchema>;
