import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { Request } from 'express';
import { env } from '../config/env';
import { ValidationError } from '../utils/errors';

// ═══════════════════════════════════════════════════════
//  Multer Upload Configuration
//  Disk storage, magic-byte MIME validation, size limits.
// ═══════════════════════════════════════════════════════

/* ── Ensure upload directory exists ───────────────────── */

const uploadDir = path.resolve(env.UPLOAD_DIR);
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

/* ── Allowed file types with magic-byte signatures ───── */

interface MagicByteSignature {
  mime: string;
  ext: string[];
  /** Array of [offset, bytes] pairs to check */
  signatures: Array<{ offset: number; bytes: number[] }>;
}

const ALLOWED_TYPES: MagicByteSignature[] = [
  {
    mime: 'application/pdf',
    ext: ['.pdf'],
    signatures: [{ offset: 0, bytes: [0x25, 0x50, 0x44, 0x46] }], // %PDF
  },
  {
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ext: ['.docx'],
    signatures: [{ offset: 0, bytes: [0x50, 0x4b, 0x03, 0x04] }], // PK (ZIP)
  },
  {
    mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ext: ['.pptx'],
    signatures: [{ offset: 0, bytes: [0x50, 0x4b, 0x03, 0x04] }], // PK (ZIP)
  },
  {
    mime: 'image/png',
    ext: ['.png'],
    signatures: [{ offset: 0, bytes: [0x89, 0x50, 0x4e, 0x47] }], // ‰PNG
  },
  {
    mime: 'image/jpeg',
    ext: ['.jpg', '.jpeg'],
    signatures: [{ offset: 0, bytes: [0xff, 0xd8, 0xff] }],       // JFIF/EXIF
  },
  {
    mime: 'image/webp',
    ext: ['.webp'],
    // WebP: RIFF at 0-3 and WEBP at 8-11
    signatures: [
      { offset: 0, bytes: [0x52, 0x49, 0x46, 0x46] },             // RIFF
    ],
  },
  {
    mime: 'text/plain',
    ext: ['.txt'],
    signatures: [],                                                  // No magic bytes — rely on extension
  },
  {
    mime: 'text/markdown',
    ext: ['.md'],
    signatures: [],                                                  // No magic bytes — rely on extension
  },
];

const ALLOWED_EXTENSIONS = ALLOWED_TYPES.flatMap((t) => t.ext);

/**
 * Check file buffer against magic-byte signatures.
 * For text-based formats (.txt, .md) where no magic bytes exist,
 * we fall back to extension-only validation.
 */
function validateMagicBytes(buffer: Buffer, ext: string): boolean {
  const matchingType = ALLOWED_TYPES.find((t) => t.ext.includes(ext));
  if (!matchingType) return false;

  /* Text files have no magic bytes — extension check is sufficient */
  if (matchingType.signatures.length === 0) return true;

  /* Check every signature for this type */
  return matchingType.signatures.some((sig) => {
    if (buffer.length < sig.offset + sig.bytes.length) return false;
    return sig.bytes.every(
      (byte, i) => buffer[sig.offset + i] === byte
    );
  });
}

/* ── Disk storage with random filenames ──────────────── */

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = crypto.randomBytes(16).toString('hex');
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

/* ── File filter (extension check first, magic bytes after) ── */

const fileFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    cb(
      new ValidationError(
        `File type "${ext}" is not allowed. Accepted: ${ALLOWED_EXTENSIONS.join(', ')}`
      )
    );
    return;
  }

  cb(null, true);
};

/* ── Multer instance ─────────────────────────────────── */

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: env.MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

/**
 * Single-file upload middleware.
 * Field name: "file".
 *
 * After multer accepts the file, we perform magic-byte validation
 * on the written file. If invalid, the file is deleted.
 */
export function singleFileUpload(req: Request, res: any, next: any): void {
  const uploadSingle = upload.single('file');

  uploadSingle(req, res, async (err: any) => {
    /* ── Multer errors ──────────────────────────────── */
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        next(
          new ValidationError(
            `File too large. Maximum size is ${env.MAX_FILE_SIZE_MB} MB`
          )
        );
        return;
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        next(new ValidationError('Only one file can be uploaded at a time'));
        return;
      }
      next(new ValidationError(`Upload error: ${err.message}`));
      return;
    }

    if (err) {
      next(err);
      return;
    }

    /* ── No file provided ───────────────────────────── */
    if (!req.file) {
      next(new ValidationError('No file provided'));
      return;
    }

    /* ── Magic-byte validation on the saved file ────── */
    try {
      const ext = path.extname(req.file.originalname).toLowerCase();
      const headerBuffer = Buffer.alloc(16);
      const fd = fs.openSync(req.file.path, 'r');
      fs.readSync(fd, headerBuffer, 0, 16, 0);
      fs.closeSync(fd);

      if (!validateMagicBytes(headerBuffer, ext)) {
        /* Delete the suspicious file */
        fs.unlinkSync(req.file.path);
        next(
          new ValidationError(
            `File content does not match its extension "${ext}". Possible spoofed file.`
          )
        );
        return;
      }

      next();
    } catch (readError) {
      /* Clean up on any read error */
      if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      next(readError);
    }
  });
}
