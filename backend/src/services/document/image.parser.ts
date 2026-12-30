import { createWorker } from 'tesseract.js';
import { BaseParser, type ParseResult } from './base.parser';
import { logger } from '../../utils/logger';

// ═══════════════════════════════════════════════════════
//  Image OCR Parser — uses tesseract.js
// ═══════════════════════════════════════════════════════

/** Minimum OCR confidence (0–100) before logging a warning */
const CONFIDENCE_THRESHOLD = 60;

export class ImageParser extends BaseParser {
  readonly supportedMimeTypes = [
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
  ];

  async parse(filePath: string): Promise<ParseResult> {
    let worker: Awaited<ReturnType<typeof createWorker>> | null = null;

    try {
      worker = await createWorker('eng');
      const { data } = await worker.recognize(filePath);

      const text = (data.text ?? '').trim();
      const confidence = data.confidence ?? 0;

      if (confidence < CONFIDENCE_THRESHOLD) {
        logger.warn('Low OCR confidence — text may be inaccurate', {
          filePath,
          confidence: `${confidence.toFixed(1)}%`,
          threshold: `${CONFIDENCE_THRESHOLD}%`,
        });
      }

      const wordCount = text.split(/\s+/).filter(Boolean).length;

      return {
        text,
        pageCount: 1,
        metadata: {
          confidence: Math.round(confidence * 100) / 100,
          wordCount,
          charCount: text.length,
          ocrEngine: 'tesseract.js',
          language: 'eng',
        },
      };
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unknown OCR error';
      logger.error('Image OCR failed', { filePath, error: message });
      throw new Error(`Failed to OCR image: ${message}`);
    } finally {
      /* Always clean up the tesseract worker */
      if (worker) {
        try {
          await worker.terminate();
        } catch {
          logger.warn('Failed to terminate tesseract worker');
        }
      }
    }
  }
}
