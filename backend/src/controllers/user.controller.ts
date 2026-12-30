import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess } from '../utils/response.js';
import * as userService from '../services/user.service.js';

// ═══════════════════════════════════════════════════════
//  User Controller
//  Profile management, password change, account deletion.
// ═══════════════════════════════════════════════════════

// ── Get Profile ─────────────────────────────────────

export async function getProfile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const profile = await userService.getProfile(userId);

    sendSuccess({
      res,
      data: profile,
      message: 'Profile retrieved',
    });
  } catch (error) {
    next(error);
  }
}

// ── Update Profile ──────────────────────────────────

export async function updateProfile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const updated = await userService.updateProfile(userId, req.body);

    sendSuccess({
      res,
      data: updated,
      message: 'Profile updated',
    });
  } catch (error) {
    next(error);
  }
}

// ── Change Password ─────────────────────────────────

export async function changePassword(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const { currentPassword, newPassword } = req.body;

    await userService.changePassword(userId, currentPassword, newPassword);

    sendSuccess({
      res,
      message: 'Password changed successfully. Please log in again on other devices.',
    });
  } catch (error) {
    next(error);
  }
}

// ── Delete Account ──────────────────────────────────

export async function deleteAccount(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const exportedData = await userService.deleteAccount(userId);

    /* Return exported data as a downloadable JSON attachment */
    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="documind-data-export-${Date.now()}.json"`,
    );
    res.status(200).json({
      success: true,
      message: 'Account deleted. Your data export is attached.',
      data: exportedData,
    });
  } catch (error) {
    next(error);
  }
}
