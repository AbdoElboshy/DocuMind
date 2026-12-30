// ═══════════════════════════════════════════════════════
//  Base Document Parser
//  All parsers extend this class and implement parse().
// ═══════════════════════════════════════════════════════

/**
 * Result returned by every parser after extracting content.
 */
export interface ParseResult {
  /** Extracted plain text content */
  text: string;
  /** Number of pages (or approximate equivalent) */
  pageCount: number;
  /** Arbitrary metadata from the parser (word count, confidence, etc.) */
  metadata: Record<string, unknown>;
}

/**
 * Abstract base class for document parsers.
 * Each concrete parser handles one or more MIME types.
 */
export abstract class BaseParser {
  /** MIME types this parser can handle */
  abstract readonly supportedMimeTypes: string[];

  /**
   * Parse a file on disk and extract its text content.
   *
   * @param filePath — Absolute path to the file on disk
   * @returns ParseResult with text, page count, and metadata
   */
  abstract parse(filePath: string): Promise<ParseResult>;
}
