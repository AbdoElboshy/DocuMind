import { Request, Response, NextFunction } from 'express';
import { UserRole } from '@prisma/client';
import { sendSuccess } from '../utils/response.js';
import { AuthenticatedRequest } from '../types/index.js';
import * as adminService from '../services/admin.service.js';
import * as smtpService from '../services/smtp-settings.service.js';

// ═══════════════════════════════════════════════════════
//  Admin Controller
// ═══════════════════════════════════════════════════════

// ── Stats ────────────────────────────────────────────

export async function getStats(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const stats = await adminService.getSystemStats();
    sendSuccess({ res, data: stats });
  } catch (error) { next(error); }
}

// ── User List ────────────────────────────────────────

export async function listUsers(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const page = Number(req.query['page']) || 1;
    const limit = Number(req.query['limit']) || 20;
    const search = req.query['search'] as string | undefined;
    const role = req.query['role'] as UserRole | undefined;
    const isActive = req.query['isActive'] !== undefined ? req.query['isActive'] === 'true' : undefined;
    const isSuspended = req.query['isSuspended'] !== undefined ? req.query['isSuspended'] === 'true' : undefined;

    const result = await adminService.getAllUsers({ page, limit, search, role, isActive, isSuspended });

    res.json({
      success: true,
      data: result.users,
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    });
  } catch (error) { next(error); }
}

// ── Get One User ─────────────────────────────────────

export async function getUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await adminService.getUserById(req.params['id'] as string);
    sendSuccess({ res, data: user });
  } catch (error) { next(error); }
}

// ── Create User ──────────────────────────────────────

export async function createUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const actor = req as AuthenticatedRequest;
    const user = await adminService.createUser({
      ...req.body,
      role: req.body.role as UserRole,
    });
    sendSuccess({ res, data: user, statusCode: 201, message: 'User created successfully' });
  } catch (error) { next(error); }
}

// ── Update User ──────────────────────────────────────

export async function updateUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const actor = req as AuthenticatedRequest;
    const user = await adminService.updateUser(
      req.params['id'] as string,
      req.body,
      actor.userId,
      actor.isSuperAdmin ?? false,
    );
    sendSuccess({ res, data: user, message: 'User updated successfully' });
  } catch (error) { next(error); }
}

// ── Suspend User ─────────────────────────────────────

export async function suspendUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const actor = req as AuthenticatedRequest;
    await adminService.suspendUser(
      req.params['id'] as string,
      req.body.reason,
      actor.userId,
      actor.isSuperAdmin ?? false,
    );
    sendSuccess({ res, message: 'User suspended successfully' });
  } catch (error) { next(error); }
}

// ── Unsuspend User ───────────────────────────────────

export async function unsuspendUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const actor = req as AuthenticatedRequest;
    await adminService.unsuspendUser(req.params['id'] as string, actor.userId);
    sendSuccess({ res, message: 'User unsuspended successfully' });
  } catch (error) { next(error); }
}

// ── Delete User ──────────────────────────────────────

export async function deleteUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const actor = req as AuthenticatedRequest;
    await adminService.deleteUser(
      req.params['id'] as string,
      actor.userId,
      actor.isSuperAdmin ?? false,
    );
    sendSuccess({ res, statusCode: 204, message: 'User deleted' });
  } catch (error) { next(error); }
}

// ── Reset User Password ──────────────────────────────

export async function resetUserPassword(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const actor = req as AuthenticatedRequest;
    await adminService.resetUserPassword(
      req.params['id'] as string,
      req.body.newPassword,
      actor.userId,
    );
    sendSuccess({ res, message: 'User password reset successfully' });
  } catch (error) { next(error); }
}

// ── SMTP ─────────────────────────────────────────────

export async function getSmtpSettings(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const settings = await smtpService.getSettings();
    sendSuccess({ res, data: settings });
  } catch (error) { next(error); }
}

export async function saveSmtpSettings(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const settings = await smtpService.saveSettings(req.body);
    sendSuccess({ res, data: settings, message: 'SMTP settings saved successfully' });
  } catch (error) { next(error); }
}

export async function testSmtpConnection(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await smtpService.testConnection(req.body);
    sendSuccess({ res, data: result });
  } catch (error) { next(error); }
}
