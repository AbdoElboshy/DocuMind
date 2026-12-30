import nodemailer from 'nodemailer';
import { prisma } from '../config/database.js';
import { encrypt, decrypt } from '../utils/encryption.js';
import { logger } from '../utils/logger.js';

// ═══════════════════════════════════════════════════════
//  SMTP Settings Service
//  Manages encrypted SMTP configuration in the database.
// ═══════════════════════════════════════════════════════

export interface SmtpSettingsInput {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
}

export interface SmtpSettingsResponse {
  id: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string; // '••••••••' when masked
  fromName: string;
  fromEmail: string;
  isActive: boolean;
  updatedAt: Date;
}

/** Return current SMTP settings with masked password */
export async function getSettings(): Promise<SmtpSettingsResponse | null> {
  const settings = await prisma.emailSettings.findFirst({
    where: { isActive: true },
    orderBy: { updatedAt: 'desc' },
  });

  if (!settings) return null;

  return {
    id: settings.id,
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    username: settings.username,
    password: '••••••••',
    fromName: settings.fromName,
    fromEmail: settings.fromEmail,
    isActive: settings.isActive,
    updatedAt: settings.updatedAt,
  };
}

/** Save new SMTP settings — deactivates old, encrypts password */
export async function saveSettings(input: SmtpSettingsInput): Promise<SmtpSettingsResponse> {
  /* Deactivate all existing settings */
  await prisma.emailSettings.updateMany({
    where: { isActive: true },
    data: { isActive: false },
  });

  /* Encrypt the SMTP password */
  const { encrypted, iv, authTag } = encrypt(input.password);

  const settings = await prisma.emailSettings.create({
    data: {
      host: input.host,
      port: input.port,
      secure: input.secure,
      username: input.username,
      encryptedPassword: encrypted,
      passwordIv: iv,
      passwordAuthTag: authTag,
      fromName: input.fromName,
      fromEmail: input.fromEmail,
      isActive: true,
    },
  });

  logger.info('SMTP settings saved');

  return {
    id: settings.id,
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    username: settings.username,
    password: '••••••••',
    fromName: settings.fromName,
    fromEmail: settings.fromEmail,
    isActive: settings.isActive,
    updatedAt: settings.updatedAt,
  };
}

/** Test SMTP connection with provided credentials */
export async function testConnection(
  input: SmtpSettingsInput,
): Promise<{ success: boolean; message: string }> {
  try {
    const transporter = nodemailer.createTransport({
      host: input.host,
      port: input.port,
      secure: input.secure,
      auth: { user: input.username, pass: input.password },
    });

    await transporter.verify();
    return { success: true, message: 'Connection successful — SMTP server is reachable' };
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, message: `Connection failed: ${msg}` };
  }
}

/** Get a live transporter with decrypted credentials */
export async function getTransporter(): Promise<nodemailer.Transporter | null> {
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
