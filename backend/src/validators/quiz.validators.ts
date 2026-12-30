import { z } from 'zod';

// ═══════════════════════════════════════════════════════
//  Quiz Validators
//  Zod schemas for quiz endpoints.
// ═══════════════════════════════════════════════════════

/** Prisma QuizDifficulty enum values */
const quizDifficultyEnum = z.enum(['EASY', 'MEDIUM', 'HARD', 'MIXED']);

/** Prisma QuestionType enum values */
const questionTypeEnum = z.enum([
  'MCQ',
  'TRUE_FALSE',
  'FILL_BLANK',
  'SHORT_ANSWER',
]);

// ── Generate Quiz ───────────────────────────────────

export const generateQuizSchema = z.object({
  documentId: z.string().uuid('Invalid document ID'),
  modelConfigId: z.string().uuid('Invalid model config ID'),
  questionCount: z.number().int().min(5).max(50),
  difficulty: quizDifficultyEnum,
  questionTypes: z
    .array(questionTypeEnum)
    .min(1, 'At least one question type is required'),
  focusArea: z
    .string()
    .max(200, 'Focus area must be at most 200 characters')
    .optional(),
});

export type GenerateQuizInput = z.infer<typeof generateQuizSchema>;

// ── Submit Attempt ──────────────────────────────────

export const submitAttemptSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().uuid('Invalid question ID'),
        answer: z.string().min(1, 'Answer is required'),
      }),
    )
    .min(1, 'At least one answer is required'),
  timeTakenSeconds: z.number().int().min(0).optional(),
});

export type SubmitAttemptInput = z.infer<typeof submitAttemptSchema>;

// ── Get Quizzes (query params) ──────────────────────

export const getQuizzesSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  documentId: z.string().uuid('Invalid document ID').optional(),
  difficulty: quizDifficultyEnum.optional(),
});

export type GetQuizzesInput = z.infer<typeof getQuizzesSchema>;

// ── Quiz ID (route params) ──────────────────────────

export const quizIdSchema = z.object({
  id: z.string().uuid('Invalid quiz ID format'),
});

export type QuizIdParam = z.infer<typeof quizIdSchema>;
