import nodemailer from 'nodemailer';
import { logger } from '../utils/logger.js';
import { prisma } from '../config/database.js';
import { decrypt } from '../utils/encryption.js';
import { env } from '../config/env.js';

// ═══════════════════════════════════════════════════════
//  Email Service
//  Sends transactional emails (password reset, verification).
//  Falls back to console logging in dev when SMTP is unconfigured.
// ═══════════════════════════════════════════════════════

// ── Helpers ─────────────────────────────────────────

/** Generate a cryptographically random 6-digit code */
export function generateCode(): string {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return String(array[0] % 1_000_000).padStart(6, '0');
}

/** Save a new verification code and expire any old unused ones */
export async function saveCode(
  userId: string,
  type: 'PASSWORD_RESET' | 'EMAIL_VERIFICATION',
): Promise<string> {
  /* Expire all old unused codes of this type */
  await prisma.verificationCode.updateMany({
    where: { userId, type, usedAt: null },
    data: { usedAt: new Date() }, // mark used so they no longer match
  });

  const code = generateCode();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  await prisma.verificationCode.create({
    data: { userId, code, type, expiresAt },
  });

  return code;
}

/** Verify a 6-digit code — marks it used on success */
export async function verifyCode(
  userId: string,
  code: string,
  type: 'PASSWORD_RESET' | 'EMAIL_VERIFICATION',
): Promise<boolean> {
  const vc = await prisma.verificationCode.findFirst({
    where: {
      userId,
      code,
      type,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!vc) return false;

  await prisma.verificationCode.update({
    where: { id: vc.id },
    data: { usedAt: new Date() },
  });

  return true;
}

// ── Transporter ──────────────────────────────────────

/** Get configured nodemailer transporter from DB settings */
async function getTransporter(): Promise<nodemailer.Transporter | null> {
  const settings = await prisma.emailSettings.findFirst({
    where: { isActive: true },
    orderBy: { updatedAt: 'desc' },
  });

  if (!settings) return null;

  const password = decrypt(
    settings.encryptedPassword,
    undefined,
    settings.passwordIv,
    settings.passwordAuthTag,
  );

  return nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    auth: { user: settings.username, pass: password },
  });
}

// ── Email Senders ────────────────────────────────────

/** Send a password reset code email */
export async function sendPasswordResetCode(
  toEmail: string,
  firstName: string,
  code: string,
): Promise<void> {
  const transporter = await getTransporter();

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
    <body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f9fafb;margin:0;padding:40px 20px">
      <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:12px;padding:40px;box-shadow:0 1px 3px rgba(0,0,0,.1)">
        <div style="text-align:center;margin-bottom:32px">
          <div style="width:48px;height:48px;background:#6366f1;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px">
            <span style="color:#fff;font-size:24px">🔒</span>
          </div>
          <h1 style="margin:0;font-size:22px;color:#111827">Reset your password</h1>
        </div>
        <p style="color:#374151;margin:0 0 24px">Hi ${firstName},</p>
        <p style="color:#374151;margin:0 0 24px">
          We received a request to reset your DocuMind AI password. Enter the code below on the reset page:
        </p>
        <div style="background:#f3f4f6;border-radius:8px;padding:24px;text-align:center;margin-bottom:24px">
          <span style="font-size:36px;font-weight:700;letter-spacing:8px;color:#111827;font-family:monospace">${code}</span>
        </div>
        <p style="color:#6b7280;font-size:14px;margin:0 0 16px">
          This code expires in <strong>10 minutes</strong>. If you did not request a password reset, you can safely ignore this email.
        </p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0">
        <p style="color:#9ca3af;font-size:12px;text-align:center;margin:0">DocuMind AI — Password Reset</p>
      </div>
    </body>
    </html>
  `;

  if (!transporter) {
    /* Dev fallback — log to console */
    logger.info('📧 PASSWORD RESET CODE (no SMTP configured)', {
      to: toEmail,
      firstName,
      code,
    });
    return;
  }

  const settings = await prisma.emailSettings.findFirst({
    where: { isActive: true },
    orderBy: { updatedAt: 'desc' },
  });

  await transporter.sendMail({
    from: settings ? `"${settings.fromName}" <${settings.fromEmail}>` : '"DocuMind AI" <noreply@documind.ai>',
    to: toEmail,
    subject: `Your DocuMind AI password reset code: ${code}`,
    html,
  });

  logger.info('Password reset email sent', { to: toEmail });
}

/** Send an email verification code */
export async function sendVerificationCode(
  toEmail: string,
  firstName: string,
  code: string,
): Promise<void> {
  const transporter = await getTransporter();

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
    <body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f9fafb;margin:0;padding:40px 20px">
      <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:12px;padding:40px;box-shadow:0 1px 3px rgba(0,0,0,.1)">
        <div style="text-align:center;margin-bottom:32px">
          <div style="width:48px;height:48px;background:#10b981;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px">
            <span style="color:#fff;font-size:24px">✉️</span>
          </div>
          <h1 style="margin:0;font-size:22px;color:#111827">Verify your email</h1>
        </div>
        <p style="color:#374151;margin:0 0 24px">Welcome, ${firstName}!</p>
        <p style="color:#374151;margin:0 0 24px">
          Enter this code to verify your DocuMind AI account:
        </p>
        <div style="background:#f3f4f6;border-radius:8px;padding:24px;text-align:center;margin-bottom:24px">
          <span style="font-size:36px;font-weight:700;letter-spacing:8px;color:#111827;font-family:monospace">${code}</span>
        </div>
        <p style="color:#6b7280;font-size:14px;margin:0">
          This code expires in <strong>10 minutes</strong>.
        </p>
      </div>
    </body>
    </html>
  `;

  if (!transporter) {
    logger.info('📧 EMAIL VERIFICATION CODE (no SMTP configured)', {
      to: toEmail,
      firstName,
      code,
    });
    return;
  }

  const settings = await prisma.emailSettings.findFirst({
    where: { isActive: true },
    orderBy: { updatedAt: 'desc' },
  });

  await transporter.sendMail({
    from: settings ? `"${settings.fromName}" <${settings.fromEmail}>` : '"DocuMind AI" <noreply@documind.ai>',
    to: toEmail,
    subject: `Your DocuMind AI verification code: ${code}`,
    html,
  });

  logger.info('Verification email sent', { to: toEmail });
}
