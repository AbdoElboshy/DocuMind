import fs from 'fs';
import mammoth from 'mammoth';
import { BaseParser, type ParseResult } from './base.parser';
import { logger } from '../../utils/logger';

// ═══════════════════════════════════════════════════════
//  DOCX Parser — uses mammoth
// ═══════════════════════════════════════════════════════

/** Approximate characters per page for DOCX page estimation */
const CHARS_PER_PAGE = 3000;

export class DocxParser extends BaseParser {
  readonly supportedMimeTypes = [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];

  async parse(filePath: string): Promise<ParseResult> {
    const buffer = fs.readFileSync(filePath);

    try {
      const result = await mammoth.extractRawText({ buffer });

      const text = (result.value ?? '').trim();
      const warnings = result.messages
        .filter((m) => m.type === 'warning')
        .map((m) => m.message);

      if (warnings.length > 0) {
        logger.warn('DOCX parsing warnings', { filePath, warnings });
      }

      /* Approximate page count from character length */
      const pageCount = text.length > 0
        ? Math.max(1, Math.ceil(text.length / CHARS_PER_PAGE))
        : 0;

      const paragraphs = text.split(/\n\n+/).filter(Boolean);
      const wordCount = text.split(/\s+/).filter(Boolean).length;

      return {
        text,
        pageCount,
        metadata: {
          paragraphCount: paragraphs.length,
          wordCount,
          charCount: text.length,
          warnings: warnings.length > 0 ? warnings : undefined,
        },
      };
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unknown DOCX error';
      logger.error('DOCX parsing failed', { filePath, error: message });
      throw new Error(`Failed to parse DOCX: ${message}`);
    }
  }
}
