import { BaseParser } from './base.parser';
import { PdfParser } from './pdf.parser';
import { DocxParser } from './docx.parser';
import { ImageParser } from './image.parser';
import { TextParser } from './text.parser';
import { NotFoundError } from '../../utils/errors';

// ═══════════════════════════════════════════════════════
//  Parser Factory
//  Resolves the correct parser instance for a MIME type.
// ═══════════════════════════════════════════════════════

/** Singleton parser instances (stateless, safe to reuse) */
const parsers: BaseParser[] = [
  new PdfParser(),
  new DocxParser(),
  new ImageParser(),
  new TextParser(),
];

/** Pre-built MIME → parser lookup map */
const mimeToParser = new Map<string, BaseParser>();

for (const parser of parsers) {
  for (const mime of parser.supportedMimeTypes) {
    mimeToParser.set(mime, parser);
  }
}

/**
 * Get a parser for the given MIME type.
 *
 * @throws NotFoundError if no parser supports the MIME type
 */
export function getParser(mimeType: string): BaseParser {
  const parser = mimeToParser.get(mimeType);

  if (!parser) {
    const supported = getSupportedMimeTypes().join(', ');
    throw new NotFoundError(
      `No parser available for MIME type "${mimeType}". Supported types: ${supported}`
    );
  }

  return parser;
}

/**
 * Return all MIME types the system can parse.
 */
export function getSupportedMimeTypes(): string[] {
  return Array.from(mimeToParser.keys());
}
