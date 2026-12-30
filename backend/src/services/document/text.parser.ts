import fs from 'fs';
import { BaseParser, type ParseResult } from './base.parser';
import { logger } from '../../utils/logger';

// ═══════════════════════════════════════════════════════
//  Plain Text / Markdown Parser
// ═══════════════════════════════════════════════════════

/** Approximate characters per page for page-count estimation */
const CHARS_PER_PAGE = 3000;

export class TextParser extends BaseParser {
  readonly supportedMimeTypes = ['text/plain', 'text/markdown'];

  async parse(filePath: string): Promise<ParseResult> {
    try {
      const text = fs.readFileSync(filePath, 'utf-8').trim();

      if (!text) {
        logger.warn('Empty text file', { filePath });
        return {
          text: '',
          pageCount: 0,
          metadata: { warning: 'Empty file' },
        };
      }

      const lines = text.split('\n');
      const wordCount = text.split(/\s+/).filter(Boolean).length;
      const pageCount = Math.max(1, Math.ceil(text.length / CHARS_PER_PAGE));

      /* Detect if it looks like Markdown */
      const isMarkdown =
        filePath.endsWith('.md') ||
        filePath.endsWith('.markdown') ||
        /^#{1,6}\s/m.test(text);

      return {
        text,
        pageCount,
        metadata: {
          lineCount: lines.length,
          wordCount,
          charCount: text.length,
          format: isMarkdown ? 'markdown' : 'plain',
          encoding: 'utf-8',
        },
      };
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unknown text error';
      logger.error('Text file parsing failed', { filePath, error: message });
      throw new Error(`Failed to read text file: ${message}`);
    }
  }
}
