import { SummaryType } from '@prisma/client';

// ═══════════════════════════════════════════════════════
//  Summary Prompt Templates
//  Builds system + user prompts for each SummaryType.
// ═══════════════════════════════════════════════════════

/** Approximate characters-per-token (conservative) */
const CHARS_PER_TOKEN = 4;

/** Max characters to send as document text (~100k tokens) */
const MAX_DOCUMENT_CHARS = 400_000;

/** Shared instruction appended to every system prompt */
const GROUNDING_RULE =
  'Base your summary ONLY on the provided document. Do not add external information, opinions, or assumptions. If the document is unclear on a topic, state that explicitly rather than guessing.';

/** Warning appended when document text is truncated */
const TRUNCATION_WARNING =
  '\n\n⚠️ NOTE: The document was too long and has been truncated. Your summary covers only the included portion.';

// ── System Prompts by Type ──────────────────────────

const SYSTEM_PROMPTS: Record<SummaryType, string> = {
  BRIEF: [
    'You are an expert document summarizer.',
    'Provide a concise 1–2 paragraph summary that captures the most important points of the document.',
    'Focus on the main thesis, key findings, and conclusions.',
    'Use clear, professional language.',
    GROUNDING_RULE,
  ].join('\n'),

  DETAILED: [
    'You are an expert document analyst and summarizer.',
    'Provide a comprehensive, well-structured summary that covers all major sections and key details of the document.',
    'Use headings and subheadings where appropriate to organize the summary logically.',
    'Include important data points, arguments, evidence, and conclusions.',
    'The summary should give the reader a thorough understanding of the document without reading the original.',
    GROUNDING_RULE,
  ].join('\n'),

  BULLET_POINTS: [
    'You are an expert document summarizer.',
    'Extract the key takeaways from the document as a structured list of bullet points.',
    'Group related points under descriptive headings when the document covers multiple topics.',
    'Each bullet point should be self-contained and informative.',
    'Order points by importance, with the most critical information first.',
    GROUNDING_RULE,
  ].join('\n'),

  EXECUTIVE: [
    'You are a senior business analyst preparing an executive summary for C-level stakeholders.',
    'Write an executive summary that highlights:',
    '1. Overview / Purpose — what this document is about',
    '2. Key Findings — the most impactful discoveries or data',
    '3. Implications — what this means for the business or organization',
    '4. Recommendations / Next Steps — actionable items (if applicable)',
    'Keep the tone professional and results-oriented. Avoid jargon unless it is standard for the audience.',
    GROUNDING_RULE,
  ].join('\n'),

  CUSTOM: [
    'You are an expert document summarizer.',
    'Follow the user\'s specific instructions for how to summarize the document.',
    'Adapt your format, length, and focus areas based on their guidance.',
    GROUNDING_RULE,
  ].join('\n'),
};

// ── User Prompt Builders ────────────────────────────

const USER_PROMPT_INTROS: Record<SummaryType, string> = {
  BRIEF:
    'Please provide a concise 1–2 paragraph summary of the following document:',
  DETAILED:
    'Please provide a comprehensive, detailed summary of the following document. Use headings to organize the content:',
  BULLET_POINTS:
    'Please extract the key takeaways from the following document as organized bullet points:',
  EXECUTIVE:
    'Please write an executive summary of the following document, suitable for business stakeholders:',
  CUSTOM:
    'Please summarize the following document according to the instructions provided:',
};

// ── Public API ──────────────────────────────────────

export interface SummaryPrompts {
  systemPrompt: string;
  userPrompt: string;
}

/**
 * Build system + user prompts for a summary generation request.
 *
 * @param type               - The summary style to generate
 * @param documentText       - Raw extracted text of the document
 * @param customInstructions - Additional guidance (only used for CUSTOM type,
 *                             but appended for any type if provided)
 */
export function getSummaryPrompts(
  type: SummaryType,
  documentText: string,
  customInstructions?: string,
): SummaryPrompts {
  /* ── System prompt ── */
  let systemPrompt = SYSTEM_PROMPTS[type];

  if (customInstructions) {
    systemPrompt += `\n\nAdditional instructions from the user:\n${customInstructions}`;
  }

  /* ── Truncate if needed ── */
  let text = documentText;
  let wasTruncated = false;

  if (text.length > MAX_DOCUMENT_CHARS) {
    text = text.slice(0, MAX_DOCUMENT_CHARS);
    wasTruncated = true;
  }

  /* ── User prompt ── */
  let userPrompt = `${USER_PROMPT_INTROS[type]}\n\n---\n\n${text}\n\n---`;

  if (wasTruncated) {
    userPrompt += TRUNCATION_WARNING;
  }

  return { systemPrompt, userPrompt };
}
