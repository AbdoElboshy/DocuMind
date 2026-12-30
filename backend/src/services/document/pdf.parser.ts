import fs from 'fs';
import pdfParse from 'pdf-parse';
import { BaseParser, type ParseResult } from './base.parser';
import { logger } from '../../utils/logger';

// ═══════════════════════════════════════════════════════
//  PDF Parser — uses pdf-parse
// ═══════════════════════════════════════════════════════

export class PdfParser extends BaseParser {
  readonly supportedMimeTypes = ['application/pdf'];

  async parse(filePath: string): Promise<ParseResult> {
    const buffer = fs.readFileSync(filePath);

    if (buffer.length === 0) {
      logger.warn('Empty PDF file', { filePath });
      return {
        text: '',
        pageCount: 0,
        metadata: { warning: 'Empty PDF file' },
      };
    }

    try {
      const data = await pdfParse(buffer);

      const text = (data.text ?? '').trim();

      if (!text) {
        logger.warn('PDF has no extractable text (possibly scanned/image-only)', {
          filePath,
          pages: data.numpages,
        });
      }

      return {
        text,
        pageCount: data.numpages ?? 0,
        metadata: {
          pdfVersion: data.version ?? null,
          info: data.info ?? {},
          wordCount: text.split(/\s+/).filter(Boolean).length,
        },
      };
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unknown PDF error';

      /* Encrypted / password-protected PDFs */
      if (message.toLowerCase().includes('encrypt')) {
        logger.warn('Encrypted PDF detected', { filePath, error: message });
        return {
          text: '[Error: This PDF is encrypted or password-protected and cannot be parsed]',
          pageCount: 0,
          metadata: { error: 'encrypted', originalError: message },
        };
      }

      logger.error('PDF parsing failed', { filePath, error: message });
      throw new Error(`Failed to parse PDF: ${message}`);
    }
  }
}
