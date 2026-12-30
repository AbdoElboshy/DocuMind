import { v4 as uuidv4 } from 'uuid';
import { JSDOM } from 'jsdom';
import DOMPurify from 'dompurify';

// ═══════════════════════════════════════════════════════
//  Utility Helpers
// ═══════════════════════════════════════════════════════

/**
 * Generate a UUID v4 string.
 */
export function generateUUID(): string {
  return uuidv4();
}

// ── HTML Sanitisation (server-side via jsdom) ───────

const { window: jsdomWindow } = new JSDOM('');
// Cast through unknown to satisfy DOMPurify's WindowLike constraint
const purify = DOMPurify(jsdomWindow as unknown as typeof window);

/**
 * Sanitize an HTML string — strips all dangerous tags/attributes.
 * Safe for storing user-generated content.
 */
export function sanitizeHtml(dirty: string): string {
  return purify.sanitize(dirty, {
    ALLOWED_TAGS: [
      'b', 'i', 'em', 'strong', 'a', 'p', 'br', 'ul', 'ol', 'li',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'code', 'pre',
    ],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
  });
}

// ── Formatting ──────────────────────────────────────

/**
 * Convert bytes to a human-readable string.
 * e.g., 1536 → "1.50 KB"
 */
export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const value = parseFloat((bytes / Math.pow(k, i)).toFixed(decimals));
  return `${value} ${sizes[i]}`;
}

/**
 * Truncate text to a max length and append an ellipsis.
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + '…';
}

// ── Async ───────────────────────────────────────────

/**
 * Promise-based sleep / delay.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ── Object Utilities ────────────────────────────────

/**
 * Return a shallow copy of `obj` with the specified keys removed.
 *
 * @example
 * omitFields({ a: 1, b: 2, c: 3 }, ['b', 'c'])  // { a: 1 }
 */
export function omitFields<T extends Record<string, unknown>, K extends keyof T>(
  obj: T,
  keys: K[]
): Omit<T, K> {
  const result = { ...obj };
  for (const key of keys) {
    delete result[key];
  }
  return result;
}
