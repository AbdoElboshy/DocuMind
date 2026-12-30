import { QuizDifficulty, QuestionType } from '@prisma/client';
import { ValidationError } from '../../../utils/errors.js';

// ═══════════════════════════════════════════════════════
//  Quiz Prompt Templates
//  Builds system + user prompts for quiz generation,
//  and parses / validates the JSON response.
// ═══════════════════════════════════════════════════════

/** Approximate characters-per-token (conservative) */
const MAX_DOCUMENT_CHARS = 400_000;

const TRUNCATION_WARNING =
  '\n\n⚠️ NOTE: The document was too long and has been truncated. Generate questions only from the included portion.';

// ── Types ───────────────────────────────────────────

export interface QuizPromptConfig {
  documentText: string;
  questionCount: number;
  difficulty: QuizDifficulty;
  questionTypes: QuestionType[];
  focusArea?: string;
}

export interface QuizPrompts {
  systemPrompt: string;
  userPrompt: string;
}

/**
 * Shape of a single question returned by the AI.
 * Must match the schema we instruct the model to follow.
 */
export interface ParsedQuizQuestion {
  type: QuestionType;
  questionText: string;
  options: string[] | null;
  correctAnswer: string;
  explanation: string;
}

// ── Difficulty Descriptions ─────────────────────────

const DIFFICULTY_DESCRIPTIONS: Record<QuizDifficulty, string> = {
  EASY: 'Easy — straightforward recall questions that test basic understanding of the content.',
  MEDIUM: 'Medium — questions requiring comprehension and the ability to connect ideas from the document.',
  HARD: 'Hard — advanced questions requiring analysis, inference, and deep understanding of the material.',
  MIXED: 'Mixed — a balanced mix of easy, medium, and hard questions.',
};

// ── Question Type Descriptions ──────────────────────

const QUESTION_TYPE_DESCRIPTIONS: Record<QuestionType, string> = {
  MCQ: 'Multiple Choice (MCQ) — provide exactly 4 options labeled A, B, C, D. Only one option is correct. Set "options" to an array of 4 strings.',
  TRUE_FALSE: 'True/False — a statement that is either true or false. Set "options" to ["True", "False"]. The "correctAnswer" must be "True" or "False".',
  FILL_BLANK: 'Fill in the Blank — a sentence with a blank (indicated by "___") that the user must complete. Set "options" to null. The "correctAnswer" is the word or phrase that fills the blank.',
  SHORT_ANSWER: 'Short Answer — an open-ended question requiring a brief written response. Set "options" to null. The "correctAnswer" is a model answer.',
};

// ── JSON Schema for Response ────────────────────────

const JSON_SCHEMA = `{
  "questions": [
    {
      "type": "MCQ" | "TRUE_FALSE" | "FILL_BLANK" | "SHORT_ANSWER",
      "questionText": "The full question text",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."] | ["True", "False"] | null,
      "correctAnswer": "The correct answer (for MCQ use the full option text, e.g. 'A) ...')",
      "explanation": "Brief explanation of why this is the correct answer"
    }
  ]
}`;

// ── Public API ──────────────────────────────────────

/**
 * Build system + user prompts for quiz generation.
 */
export function getQuizPrompts(config: QuizPromptConfig): QuizPrompts {
  const { documentText, questionCount, difficulty, questionTypes, focusArea } = config;

  /* ── System prompt ── */
  const systemPrompt = [
    'You are an expert educational quiz generator.',
    'Your task is to create quiz questions based ONLY on the provided document content.',
    'Do NOT add information from external sources.',
    '',
    'CRITICAL: You MUST respond with valid JSON ONLY. No markdown, no explanations, no text before or after the JSON.',
    'Your entire response must be parseable JSON matching this exact schema:',
    JSON_SCHEMA,
    '',
    'Rules:',
    '- Every question must be directly answerable from the document.',
    '- Provide a clear, educational explanation for each correct answer.',
    '- Ensure questions are diverse and cover different parts of the document.',
    '- For MCQ questions, make distractors plausible but clearly wrong based on the document.',
    '- For TRUE_FALSE questions, include a roughly equal mix of true and false statements.',
    '- For FILL_BLANK questions, the blank should replace a key term or concept.',
    '- Each question\'s "type" field must exactly match one of: MCQ, TRUE_FALSE, FILL_BLANK, SHORT_ANSWER.',
  ].join('\n');

  /* ── Question type instructions ── */
  const typeInstructions = questionTypes
    .map((t) => `  • ${QUESTION_TYPE_DESCRIPTIONS[t]}`)
    .join('\n');

  /* ── Truncate document if needed ── */
  let text = documentText;
  let wasTruncated = false;

  if (text.length > MAX_DOCUMENT_CHARS) {
    text = text.slice(0, MAX_DOCUMENT_CHARS);
    wasTruncated = true;
  }

  /* ── User prompt ── */
  const parts: string[] = [
    `Generate exactly ${questionCount} quiz question${questionCount > 1 ? 's' : ''} from the following document.`,
    '',
    `Difficulty: ${DIFFICULTY_DESCRIPTIONS[difficulty]}`,
    '',
    `Allowed question types:\n${typeInstructions}`,
  ];

  if (questionTypes.length > 1) {
    parts.push(
      '',
      `Distribute the ${questionCount} questions across the allowed types as evenly as possible.`,
    );
  }

  if (focusArea) {
    parts.push('', `Focus area: "${focusArea}" — prioritize questions related to this topic.`);
  }

  parts.push(
    '',
    'Document content:',
    '',
    '---',
    text,
    '---',
  );

  if (wasTruncated) {
    parts.push(TRUNCATION_WARNING);
  }

  parts.push(
    '',
    'Remember: respond with ONLY valid JSON matching the schema above. No other text.',
  );

  return {
    systemPrompt,
    userPrompt: parts.join('\n'),
  };
}

// ── Response Parser ─────────────────────────────────

const VALID_QUESTION_TYPES = new Set<string>(['MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER']);

/**
 * Parse and validate the AI's JSON response into an array of quiz questions.
 *
 * Handles common AI quirks:
 * - Markdown code block wrappers (```json ... ```)
 * - Leading/trailing whitespace or text
 * - Missing or extra fields
 */
export function parseQuizResponse(response: string): ParsedQuizQuestion[] {
  /* ── Strip markdown code fences ── */
  let cleaned = response.trim();

  // Remove ```json ... ``` or ``` ... ```
  const codeBlockMatch = cleaned.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/);
  if (codeBlockMatch) {
    cleaned = codeBlockMatch[1].trim();
  }

  // If the response still doesn't start with {, try to find the first {
  if (!cleaned.startsWith('{')) {
    const firstBrace = cleaned.indexOf('{');
    if (firstBrace === -1) {
      throw new ValidationError(
        'AI response does not contain valid JSON. Please try generating the quiz again.',
      );
    }
    cleaned = cleaned.slice(firstBrace);
  }

  // Trim anything after the last }
  const lastBrace = cleaned.lastIndexOf('}');
  if (lastBrace !== -1) {
    cleaned = cleaned.slice(0, lastBrace + 1);
  }

  /* ── Parse JSON ── */
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new ValidationError(
      'AI returned invalid JSON. Please try generating the quiz again.',
    );
  }

  /* ── Validate top-level structure ── */
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('questions' in parsed) ||
    !Array.isArray((parsed as Record<string, unknown>).questions)
  ) {
    throw new ValidationError(
      'AI response is missing the "questions" array. Please try generating the quiz again.',
    );
  }

  const rawQuestions = (parsed as { questions: unknown[] }).questions;

  if (rawQuestions.length === 0) {
    throw new ValidationError(
      'AI returned an empty questions array. Please try generating the quiz again.',
    );
  }

  /* ── Validate each question ── */
  const questions: ParsedQuizQuestion[] = rawQuestions.map((q, index) => {
    if (typeof q !== 'object' || q === null) {
      throw new ValidationError(`Question ${index + 1} is not a valid object.`);
    }

    const question = q as Record<string, unknown>;

    /* type */
    const type = String(question.type ?? '').toUpperCase();
    if (!VALID_QUESTION_TYPES.has(type)) {
      throw new ValidationError(
        `Question ${index + 1} has invalid type "${question.type}". Expected one of: MCQ, TRUE_FALSE, FILL_BLANK, SHORT_ANSWER.`,
      );
    }

    /* questionText */
    const questionText = question.questionText ?? question.question_text ?? question.question;
    if (typeof questionText !== 'string' || questionText.trim().length === 0) {
      throw new ValidationError(`Question ${index + 1} is missing "questionText".`);
    }

    /* options */
    let options: string[] | null = null;
    if (type === 'MCQ' || type === 'TRUE_FALSE') {
      if (!Array.isArray(question.options) || question.options.length < 2) {
        throw new ValidationError(
          `Question ${index + 1} (${type}) must have an "options" array with at least 2 items.`,
        );
      }
      options = question.options.map(String);
    }

    /* correctAnswer */
    const correctAnswer = question.correctAnswer ?? question.correct_answer;
    if (typeof correctAnswer !== 'string' || correctAnswer.trim().length === 0) {
      throw new ValidationError(`Question ${index + 1} is missing "correctAnswer".`);
    }

    /* explanation */
    const explanation = question.explanation ?? '';

    return {
      type: type as QuestionType,
      questionText: String(questionText).trim(),
      options,
      correctAnswer: String(correctAnswer).trim(),
      explanation: String(explanation).trim(),
    };
  });

  return questions;
}
