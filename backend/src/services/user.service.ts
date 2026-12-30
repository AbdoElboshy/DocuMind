import { prisma } from '../config/database.js';
import { logger } from '../utils/logger.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import { hashPassword, verifyPassword, validatePasswordStrength } from '../utils/password.js';

// ═══════════════════════════════════════════════════════
//  User Service
//  Profile, password, account management, data export.
// ═══════════════════════════════════════════════════════

/** Fields to never expose to the client */
const SENSITIVE_FIELDS = {
  passwordHash: true,
  twoFactorSecret: true,
} as const;

type SensitiveKey = keyof typeof SENSITIVE_FIELDS;

/** Strip sensitive fields from a user record */
function sanitize<T extends Record<string, unknown>>(user: T) {
  const copy = { ...user };
  for (const key of Object.keys(SENSITIVE_FIELDS) as SensitiveKey[]) {
    delete (copy as Record<string, unknown>)[key];
  }
  return copy;
}

// ── Get Profile ─────────────────────────────────────

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) throw new NotFoundError('User not found');

  return sanitize(user as unknown as Record<string, unknown>);
}

// ── Update Profile ──────────────────────────────────

export interface UpdateProfileInput {
  firstName?: string;
  lastName?: string;
  avatarUrl?: string | null;
}

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError('User not found');

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.firstName !== undefined && { firstName: input.firstName }),
      ...(input.lastName !== undefined && { lastName: input.lastName }),
      ...(input.avatarUrl !== undefined && { avatarUrl: input.avatarUrl }),
    },
  });

  logger.info('Profile updated', { userId });

  return sanitize(updated as unknown as Record<string, unknown>);
}

// ── Change Password ─────────────────────────────────

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError('User not found');

  /* Verify current password */
  const valid = await verifyPassword(currentPassword, user.passwordHash);
  if (!valid) {
    throw new ValidationError('Current password is incorrect');
  }

  /* Validate new password strength */
  const strength = validatePasswordStrength(newPassword);
  if (!strength.isValid) {
    throw new ValidationError('New password does not meet requirements', {
      password: strength.errors,
    });
  }

  /* Hash and update */
  const newHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: newHash },
  });

  /* Invalidate all OTHER sessions (keep current one alive) */
  // We can't determine "current" session here without sessionId,
  // so we invalidate ALL sessions — user will need to re-login on other devices.
  await prisma.session.deleteMany({ where: { userId } });

  logger.info('Password changed', { userId });
}

// ── Delete Account ──────────────────────────────────

export async function deleteAccount(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError('User not found');

  /* Export data before deactivation */
  const exportedData = await exportUserData(userId);

  /* Soft delete — mark inactive */
  await prisma.user.update({
    where: { id: userId },
    data: { isActive: false },
  });

  /* Delete all sessions */
  await prisma.session.deleteMany({ where: { userId } });

  logger.info('Account deactivated', { userId });

  return exportedData;
}

// ── Export User Data ────────────────────────────────

export async function exportUserData(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError('User not found');

  const [documents, summaries, quizzes, quizAttempts, modelConfigs] =
    await Promise.all([
      prisma.document.findMany({
        where: { userId },
        select: {
          id: true,
          originalName: true,
          mimeType: true,
          fileSize: true,
          pageCount: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.summary.findMany({
        where: { userId },
        select: {
          id: true,
          documentId: true,
          type: true,
          content: true,
          tokensUsed: true,
          generationTimeMs: true,
          createdAt: true,
        },
      }),
      prisma.quiz.findMany({
        where: { userId },
        include: {
          questions: {
            select: {
              id: true,
              type: true,
              questionText: true,
              options: true,
              correctAnswer: true,
              explanation: true,
              orderIndex: true,
            },
          },
        },
      }),
      prisma.quizAttempt.findMany({
        where: { userId },
        select: {
          id: true,
          quizId: true,
          score: true,
          totalQuestions: true,
          timeTakenSeconds: true,
          completedAt: true,
          createdAt: true,
        },
      }),
      prisma.aIModelConfig.findMany({
        where: { userId },
        select: {
          id: true,
          provider: true,
          modelName: true,
          displayName: true,
          isActive: true,
          totalRequests: true,
          createdAt: true,
          /* API keys excluded for security */
        },
      }),
    ]);

  return {
    exportedAt: new Date().toISOString(),
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      createdAt: user.createdAt,
    },
    documents,
    summaries,
    quizzes: quizzes.map((q) => ({
      id: q.id,
      title: q.title,
      documentId: q.documentId,
      difficulty: q.difficulty,
      questionCount: q.questionCount,
      focusArea: q.focusArea,
      tokensUsed: q.tokensUsed,
      createdAt: q.createdAt,
      questions: q.questions,
    })),
    quizAttempts,
    modelConfigs,
    stats: {
      totalDocuments: documents.length,
      totalSummaries: summaries.length,
      totalQuizzes: quizzes.length,
      totalAttempts: quizAttempts.length,
      totalModels: modelConfigs.length,
    },
  };
}
