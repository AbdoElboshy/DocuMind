import { UserRole } from '@prisma/client';
import { prisma } from '../config/database.js';
import { logger } from '../utils/logger.js';
import {
  NotFoundError,
  ConflictError,
  ForbiddenError,
  ValidationError,
} from '../utils/errors.js';
import { hashPassword, validatePasswordStrength } from '../utils/password.js';

// ═══════════════════════════════════════════════════════
//  Admin Service
//  System stats, user management, SMTP, audit.
// ═══════════════════════════════════════════════════════

export interface UserListParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
  isActive?: boolean;
  isSuspended?: boolean;
}

// ── System Stats ─────────────────────────────────────

export async function getSystemStats() {
  const [
    totalUsers,
    activeUsers,
    suspendedUsers,
    adminUsers,
    totalDocuments,
    totalSummaries,
    totalQuizzes,
    totalAttempts,
  ] = await prisma.$transaction([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true, isSuspended: false } }),
    prisma.user.count({ where: { isSuspended: true } }),
    prisma.user.count({ where: { role: 'ADMIN' } }),
    prisma.document.count(),
    prisma.summary.count(),
    prisma.quiz.count(),
    prisma.quizAttempt.count(),
  ]);

  /* New users in the last 7 days */
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const newUsersThisWeek = await prisma.user.count({
    where: { createdAt: { gte: sevenDaysAgo } },
  });

  return {
    users: { total: totalUsers, active: activeUsers, suspended: suspendedUsers, admin: adminUsers, newThisWeek: newUsersThisWeek },
    content: { documents: totalDocuments, summaries: totalSummaries, quizzes: totalQuizzes, attempts: totalAttempts },
  };
}

// ── User CRUD ────────────────────────────────────────

/** List users with pagination and filtering */
export async function getAllUsers(params: UserListParams = {}) {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(100, Math.max(1, params.limit ?? 20));
  const skip = (page - 1) * limit;

  const where: import('@prisma/client').Prisma.UserWhereInput = {};

  if (params.search) {
    const q = params.search.trim();
    where.OR = [
      { email: { contains: q } },
      { firstName: { contains: q } },
      { lastName: { contains: q } },
    ];
  }
  if (params.role !== undefined) where.role = params.role;
  if (params.isActive !== undefined) where.isActive = params.isActive;
  if (params.isSuspended !== undefined) where.isSuspended = params.isSuspended;

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isSuperAdmin: true,
        isVerified: true,
        isActive: true,
        isSuspended: true,
        suspendedAt: true,
        suspendedReason: true,
        lastLoginAt: true,
        lastLoginIp: true,
        twoFactorEnabled: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { documents: true, summaries: true, quizzes: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

/** Get a single user by ID */
export async function getUserById(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isSuperAdmin: true,
      isVerified: true,
      isActive: true,
      isSuspended: true,
      suspendedAt: true,
      suspendedReason: true,
      lastLoginAt: true,
      lastLoginIp: true,
      twoFactorEnabled: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { documents: true, summaries: true, quizzes: true, sessions: true } },
    },
  });

  if (!user) throw new NotFoundError('User not found');
  return user;
}

/** Create a new user (admin use only) */
export async function createUser(input: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  isSuperAdmin: boolean;
}) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
  });
  if (existing) throw new ConflictError('An account with this email already exists');

  const strength = validatePasswordStrength(input.password);
  if (!strength.isValid) {
    throw new ValidationError('Password does not meet requirements', { password: strength.errors });
  }

  const passwordHash = await hashPassword(input.password);

  const user = await prisma.user.create({
    data: {
      email: input.email.toLowerCase(),
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      role: input.role,
      isSuperAdmin: input.isSuperAdmin,
      isVerified: true, // admin-created users are pre-verified
      isActive: true,
    },
    select: {
      id: true, email: true, firstName: true, lastName: true,
      role: true, isSuperAdmin: true, isVerified: true, isActive: true,
      createdAt: true,
    },
  });

  logger.info('Admin created user', { newUserId: user.id, email: user.email });
  return user;
}

/** Update user fields */
export async function updateUser(
  targetId: string,
  input: {
    firstName?: string;
    lastName?: string;
    role?: UserRole;
    isSuperAdmin?: boolean;
    isActive?: boolean;
    isVerified?: boolean;
  },
  actorId: string,
  actorIsSuperAdmin: boolean,
) {
  /* Cannot demote self from super-admin */
  if (targetId === actorId && input.isSuperAdmin === false) {
    throw new ForbiddenError('Cannot remove your own super-admin status');
  }

  /* Only super-admins can promote to super-admin or manage other super-admins */
  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) throw new NotFoundError('User not found');

  if (target.isSuperAdmin && !actorIsSuperAdmin) {
    throw new ForbiddenError('Only super-admins can manage other super-admins');
  }

  if (input.isSuperAdmin && !actorIsSuperAdmin) {
    throw new ForbiddenError('Only super-admins can grant super-admin status');
  }

  const user = await prisma.user.update({
    where: { id: targetId },
    data: input,
    select: {
      id: true, email: true, firstName: true, lastName: true,
      role: true, isSuperAdmin: true, isVerified: true, isActive: true,
      isSuspended: true, updatedAt: true,
    },
  });

  logger.info('Admin updated user', { targetId, changes: Object.keys(input), actorId });
  return user;
}

/** Suspend a user and invalidate their sessions */
export async function suspendUser(
  targetId: string,
  reason: string,
  actorId: string,
  actorIsSuperAdmin: boolean,
) {
  if (targetId === actorId) throw new ForbiddenError('Cannot suspend yourself');

  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) throw new NotFoundError('User not found');

  if (target.isSuperAdmin && !actorIsSuperAdmin) {
    throw new ForbiddenError('Only super-admins can suspend other super-admins');
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: targetId },
      data: { isSuspended: true, suspendedAt: new Date(), suspendedReason: reason, isActive: false },
    }),
    /* Invalidate all sessions */
    prisma.session.deleteMany({ where: { userId: targetId } }),
  ]);

  logger.info('User suspended', { targetId, reason, actorId });
}

/** Unsuspend a user */
export async function unsuspendUser(targetId: string, actorId: string) {
  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) throw new NotFoundError('User not found');

  await prisma.user.update({
    where: { id: targetId },
    data: { isSuspended: false, suspendedAt: null, suspendedReason: null, isActive: true },
  });

  logger.info('User unsuspended', { targetId, actorId });
}

/** Delete a user (blocked for super-admins) */
export async function deleteUser(
  targetId: string,
  actorId: string,
  actorIsSuperAdmin: boolean,
) {
  if (targetId === actorId) throw new ForbiddenError('Cannot delete your own account');

  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) throw new NotFoundError('User not found');

  if (target.isSuperAdmin) {
    throw new ForbiddenError('Super-admin accounts cannot be deleted');
  }

  if (target.role === 'ADMIN' && !actorIsSuperAdmin) {
    throw new ForbiddenError('Only super-admins can delete admin accounts');
  }

  await prisma.user.delete({ where: { id: targetId } });
  logger.info('User deleted', { targetId, actorId });
}

/** Reset a user's password and invalidate their sessions */
export async function resetUserPassword(
  targetId: string,
  newPassword: string,
  actorId: string,
) {
  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) throw new NotFoundError('User not found');

  const strength = validatePasswordStrength(newPassword);
  if (!strength.isValid) {
    throw new ValidationError('Password too weak', { password: strength.errors });
  }

  const passwordHash = await hashPassword(newPassword);

  await prisma.$transaction([
    prisma.user.update({ where: { id: targetId }, data: { passwordHash } }),
    prisma.session.deleteMany({ where: { userId: targetId } }),
  ]);

  logger.info('Admin reset user password', { targetId, actorId });
}
