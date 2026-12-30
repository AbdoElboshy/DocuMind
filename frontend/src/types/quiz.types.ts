// ═══════════════════════════════════════════════════════
//  Quiz Types
//  Quiz, questions (play + review), attempts, results.
// ═══════════════════════════════════════════════════════

export type QuizDifficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'MIXED';

export type QuestionType = 'MCQ' | 'TRUE_FALSE' | 'FILL_BLANK' | 'SHORT_ANSWER';

export interface Quiz {
  id: string;
  userId: string;
  documentId: string;
  modelConfigId: string | null;
  title: string;
  difficulty: QuizDifficulty;
  questionCount: number;
  focusArea: string | null;
  tokensUsed: number;
  generationTimeMs: number;
  createdAt: string;
  document?: {
    id: string;
    originalName: string;
  };
}

/** Play mode — no correct answer exposed */
export interface QuizQuestion {
  id: string;
  quizId: string;
  type: QuestionType;
  questionText: string;
  options: string[] | null;
  orderIndex: number;
}

/** Review mode — includes correct answer + explanation */
export interface QuizQuestionWithAnswer extends QuizQuestion {
  correctAnswer: string;
  explanation: string | null;
}

export interface QuizWithQuestions extends Quiz {
  questions: QuizQuestion[];
}

export interface QuizWithAnswers extends Quiz {
  questions: QuizQuestionWithAnswer[];
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  userId: string;
  score: number;
  totalQuestions: number;
  timeTakenSeconds: number | null;
  completedAt: string | null;
  createdAt: string;
  quiz?: {
    title: string;
    difficulty: QuizDifficulty;
  };
}

export interface QuizConfig {
  questionCount: number;
  difficulty: QuizDifficulty;
  questionTypes: QuestionType[];
  focusArea?: string;
}

export interface GenerateQuizRequest {
  documentId: string;
  modelConfigId: string;
  questionCount: number;
  difficulty: QuizDifficulty;
  questionTypes: QuestionType[];
  focusArea?: string;
}

export interface SubmitAttemptRequest {
  answers: { questionId: string; answer: string }[];
  timeTakenSeconds?: number;
}

export interface QuizGradedQuestion {
  questionId: string;
  correct: boolean;
  yourAnswer: string;
  correctAnswer: string;
  explanation: string;
}

export interface QuizResult {
  attemptId: string;
  score: number;
  total: number;
  percentage: number;
  results: QuizGradedQuestion[];
}

export interface GetQuizzesParams {
  page?: number;
  limit?: number;
  documentId?: string;
  difficulty?: QuizDifficulty;
}
