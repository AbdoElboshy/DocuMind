'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  CheckSquare,
  ToggleLeft,
  TextCursorInput,
  MessageSquare,
  ChevronRight,
  ChevronLeft,
  Check,
  AlertTriangle,
  Loader2,
  Search,
  Upload,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDocumentStore } from '@/stores/document.store';
import { useModelStore } from '@/stores/model.store';
import { useQuizStore } from '@/stores/quiz.store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { Document } from '@/types/document.types';
import type { QuizDifficulty, QuestionType } from '@/types/quiz.types';

// ═══════════════════════════════════════════════════════
//  Generate Quiz — 3-step wizard
//  1) Select Document  2) Configure  3) Redirect to play
// ═══════════════════════════════════════════════════════

// ── Question type cards ──────────────────────────────

const QUESTION_TYPES: {
  type: QuestionType;
  icon: React.ElementType;
  title: string;
  description: string;
}[] = [
  {
    type: 'MCQ',
    icon: CheckSquare,
    title: 'Multiple Choice',
    description: 'Multiple choice with 4 options',
  },
  {
    type: 'TRUE_FALSE',
    icon: ToggleLeft,
    title: 'True / False',
    description: 'Binary true or false questions',
  },
  {
    type: 'FILL_BLANK',
    icon: TextCursorInput,
    title: 'Fill in the Blank',
    description: 'Complete the missing word or phrase',
  },
  {
    type: 'SHORT_ANSWER',
    icon: MessageSquare,
    title: 'Short Answer',
    description: 'Write a brief answer in your own words',
  },
];

// ── Difficulty options ───────────────────────────────

const DIFFICULTIES: {
  value: QuizDifficulty;
  label: string;
  color: string;
  activeColor: string;
  description: string;
}[] = [
  {
    value: 'EASY',
    label: 'Easy',
    color: 'border-emerald-300 text-emerald-700 dark:text-emerald-400',
    activeColor: 'bg-emerald-500 text-white border-emerald-500',
    description: 'Basic recall and comprehension questions',
  },
  {
    value: 'MEDIUM',
    label: 'Medium',
    color: 'border-amber-300 text-amber-700 dark:text-amber-400',
    activeColor: 'bg-amber-500 text-white border-amber-500',
    description: 'Application and analysis questions',
  },
  {
    value: 'HARD',
    label: 'Hard',
    color: 'border-red-300 text-red-700 dark:text-red-400',
    activeColor: 'bg-red-500 text-white border-red-500',
    description: 'Evaluation and synthesis, tricky edge cases',
  },
  {
    value: 'MIXED',
    label: 'Mixed',
    color: 'border-indigo-300 text-indigo-700 dark:text-indigo-400',
    activeColor: 'bg-indigo-500 text-white border-indigo-500',
    description: 'A balanced blend of all difficulty levels',
  },
];

// ── Preset question counts ───────────────────────────

const PRESET_COUNTS = [5, 10, 15, 20] as const;

// ── Helpers ──────────────────────────────────────────

function getFileTypeBadge(mimeType: string): string {
  const map: Record<string, string> = {
    'application/pdf': 'PDF',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PPTX',
    'text/plain': 'TXT',
    'image/png': 'PNG',
    'image/jpeg': 'JPEG',
    'image/webp': 'WebP',
  };
  return map[mimeType] ?? 'File';
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// ── Step indicator ───────────────────────────────────

const STEPS = ['Select', 'Configure', 'Generate'] as const;

function StepIndicator({ current }: { current: number }) {
  return (
    <div className="mb-8 flex items-center justify-center gap-2">
      {STEPS.map((label, i) => {
        const stepNum = i + 1;
        const isActive = stepNum === current;
        const isComplete = stepNum < current;
        return (
          <React.Fragment key={label}>
            {i > 0 && (
              <div
                className={cn(
                  'h-px w-8 sm:w-12',
                  isComplete ? 'bg-primary' : 'bg-border',
                )}
              />
            )}
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-colors',
                  isActive && 'bg-primary text-primary-foreground',
                  isComplete && 'bg-primary/20 text-primary',
                  !isActive && !isComplete && 'bg-muted text-muted-foreground',
                )}
              >
                {isComplete ? <Check className="h-4 w-4" /> : stepNum}
              </div>
              <span
                className={cn(
                  'hidden text-sm sm:inline',
                  isActive ? 'font-medium text-foreground' : 'text-muted-foreground',
                )}
              >
                {label}
              </span>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
//  Main Component
// ═══════════════════════════════════════════════════════

export function GenerateQuiz() {
  const router = useRouter();

  // ── Stores ──────────────────────────────────────────
  const {
    documents,
    fetchDocuments,
    isLoading: docsLoading,
  } = useDocumentStore();
  const { models, fetchModels, isLoading: modelsLoading } = useModelStore();
  const { generateQuiz, isGenerating } = useQuizStore();

  // ── Local state ─────────────────────────────────────
  const [step, setStep] = React.useState(1);
  const [search, setSearch] = React.useState('');
  const [selectedDoc, setSelectedDoc] = React.useState<Document | null>(null);
  const [selectedModelId, setSelectedModelId] = React.useState('');
  const [questionCount, setQuestionCount] = React.useState(10);
  const [customCount, setCustomCount] = React.useState('');
  const [isCustomCount, setIsCustomCount] = React.useState(false);
  const [difficulty, setDifficulty] = React.useState<QuizDifficulty>('MIXED');
  const [questionTypes, setQuestionTypes] = React.useState<QuestionType[]>(['MCQ']);
  const [focusArea, setFocusArea] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);

  // ── Load documents & models on mount ────────────────
  React.useEffect(() => {
    fetchDocuments({ limit: 100, status: 'READY' });
    fetchModels();
  }, [fetchDocuments, fetchModels]);

  // ── Auto-select default model ───────────────────────
  React.useEffect(() => {
    if (models.length > 0 && !selectedModelId) {
      const defaultModel =
        models.find((m) => m.isDefaultForQuiz && m.isActive) ??
        models.find((m) => m.isDefault && m.isActive) ??
        models.find((m) => m.isActive);
      if (defaultModel) setSelectedModelId(defaultModel.id);
    }
  }, [models, selectedModelId]);

  // ── Filtered documents ──────────────────────────────
  const readyDocs = React.useMemo(
    () =>
      documents.filter(
        (d) =>
          d.status === 'READY' &&
          d.originalName.toLowerCase().includes(search.toLowerCase()),
      ),
    [documents, search],
  );

  // ── Toggle question type ────────────────────────────
  const toggleQuestionType = (type: QuestionType) => {
    setQuestionTypes((prev) => {
      if (prev.includes(type)) {
        if (prev.length === 1) return prev; // at least 1 required
        return prev.filter((t) => t !== type);
      }
      return [...prev, type];
    });
  };

  // ── Handle generate ─────────────────────────────────
  const handleGenerate = async () => {
    if (!selectedDoc || !selectedModelId) return;
    setError(null);
    try {
      const quiz = await generateQuiz({
        documentId: selectedDoc.id,
        modelConfigId: selectedModelId,
        questionCount,
        difficulty,
        questionTypes,
        focusArea: focusArea.trim() || undefined,
      });
      if (quiz) {
        setStep(3);
        // Navigate to quiz player
        router.push(`/dashboard/quizzes/play/${quiz.id}`);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate quiz';
      setError(message);
    }
  };

  // ── Config preview text ─────────────────────────────
  const configPreview = React.useMemo(() => {
    const typeLabels = questionTypes
      .map((t) => QUESTION_TYPES.find((qt) => qt.type === t)?.title ?? t)
      .join(' + ');
    const diffLabel = DIFFICULTIES.find((d) => d.value === difficulty)?.label ?? difficulty;
    const docName = selectedDoc?.originalName ?? 'document';
    return `${questionCount} ${diffLabel} questions, ${typeLabels}, from ${docName}`;
  }, [questionCount, difficulty, questionTypes, selectedDoc]);

  // ═════════════════════════════════════════════════════
  //  STEP 1 — Select Document
  // ═════════════════════════════════════════════════════

  const renderStep1 = () => (
    <motion.div
      key="step1"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.2 }}
    >
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Select a Document</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search */}
          <Input
            placeholder="Search documents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />

          {/* Document list */}
          {docsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} variant="rect" className="h-16 w-full" />
              ))}
            </div>
          ) : readyDocs.length === 0 ? (
            <div className="py-8 text-center">
              <FileText className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {search
                  ? 'No documents match your search'
                  : 'No documents ready for quiz generation'}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => router.push('/dashboard/documents')}
              >
                <Upload className="mr-2 h-4 w-4" />
                Upload Documents
              </Button>
            </div>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {readyDocs.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setSelectedDoc(doc)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-accent',
                    selectedDoc?.id === doc.id &&
                      'border-primary bg-primary/5 ring-1 ring-primary',
                  )}
                >
                  <FileText className="h-5 w-5 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {doc.originalName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(doc.createdAt)}
                    </p>
                  </div>
                  <Badge variant="secondary" className="shrink-0 text-[10px]">
                    {getFileTypeBadge(doc.mimeType)}
                  </Badge>
                </button>
              ))}
            </div>
          )}

          {/* Selected document preview */}
          <AnimatePresence>
            {selectedDoc && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium">
                      {selectedDoc.originalName}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span>{getFileTypeBadge(selectedDoc.mimeType)}</span>
                    <span>{selectedDoc.pageCount} pages</span>
                    <span>{formatDate(selectedDoc.createdAt)}</span>
                  </div>
                  {selectedDoc.textContent && (
                    <p className="mt-2 text-xs text-muted-foreground line-clamp-3">
                      {selectedDoc.textContent.slice(0, 200)}
                      {selectedDoc.textContent.length > 200 && '...'}
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Footer */}
          <div className="flex items-center justify-between border-t pt-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push('/dashboard/documents')}
            >
              <Upload className="mr-2 h-4 w-4" />
              Or upload new
            </Button>
            <Button
              onClick={() => setStep(2)}
              disabled={!selectedDoc}
              rightIcon={<ChevronRight className="h-4 w-4" />}
            >
              Next
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );

  // ═════════════════════════════════════════════════════
  //  STEP 2 — Configure
  // ═════════════════════════════════════════════════════

  const renderStep2 = () => {
    const activeModels = models.filter((m) => m.isActive);

    return (
      <motion.div
        key="step2"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 20 }}
        transition={{ duration: 0.2 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Configure Quiz</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* ── Model selector ─────────────────────── */}
            <div className="space-y-2">
              <label className="text-sm font-medium">AI Model</label>
              {modelsLoading ? (
                <Skeleton variant="rect" className="h-10 w-full" />
              ) : activeModels.length === 0 ? (
                <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 dark:border-amber-600 dark:bg-amber-950/30">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                      No AI models configured
                    </p>
                    <button
                      type="button"
                      onClick={() => router.push('/dashboard/settings')}
                      className="text-sm text-amber-600 underline hover:text-amber-800 dark:text-amber-400"
                    >
                      Go to Settings
                    </button>
                  </div>
                </div>
              ) : (
                <Select
                  value={selectedModelId}
                  onValueChange={setSelectedModelId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a model" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeModels.map((model) => (
                      <SelectItem key={model.id} value={model.id}>
                        <span className="flex items-center gap-2">
                          <span
                            className={cn(
                              'inline-block h-2 w-2 rounded-full',
                              model.provider === 'OPENAI' && 'bg-emerald-500',
                              model.provider === 'ANTHROPIC' && 'bg-orange-500',
                              model.provider === 'GOOGLE' && 'bg-blue-500',
                              model.provider === 'CUSTOM' && 'bg-purple-500',
                            )}
                          />
                          <span>{model.displayName}</span>
                          <span className="text-xs text-muted-foreground">
                            ({model.modelName})
                          </span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* ── Question count ──────────────────────── */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Number of Questions</label>
              <div className="flex flex-wrap items-center gap-2">
                {PRESET_COUNTS.map((count) => (
                  <Button
                    key={count}
                    type="button"
                    variant={
                      !isCustomCount && questionCount === count
                        ? 'default'
                        : 'outline'
                    }
                    size="sm"
                    onClick={() => {
                      setQuestionCount(count);
                      setIsCustomCount(false);
                      setCustomCount('');
                    }}
                  >
                    {count}
                  </Button>
                ))}
                <div className="flex items-center gap-1.5">
                  <Input
                    type="number"
                    placeholder="Custom"
                    min={5}
                    max={50}
                    value={customCount}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomCount(val);
                      const num = parseInt(val, 10);
                      if (num >= 5 && num <= 50) {
                        setQuestionCount(num);
                        setIsCustomCount(true);
                      }
                    }}
                    onFocus={() => {
                      if (customCount) setIsCustomCount(true);
                    }}
                    className={cn(
                      'w-20',
                      isCustomCount && 'ring-1 ring-primary border-primary',
                    )}
                  />
                  <span className="text-xs text-muted-foreground">5-50</span>
                </div>
              </div>
            </div>

            {/* ── Difficulty ──────────────────────────── */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Difficulty</label>
              <div className="flex flex-wrap gap-2">
                {DIFFICULTIES.map((d) => (
                  <Tooltip key={d.value}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => setDifficulty(d.value)}
                        className={cn(
                          'rounded-full border px-4 py-1.5 text-sm font-medium transition-all',
                          difficulty === d.value ? d.activeColor : d.color,
                        )}
                      >
                        {d.label}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      <p className="text-xs">{d.description}</p>
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            </div>

            {/* ── Question types ──────────────────────── */}
            <div className="space-y-2">
              <label className="text-sm font-medium">
                Question Types{' '}
                <span className="text-xs text-muted-foreground">
                  (select at least 1)
                </span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                {QUESTION_TYPES.map(({ type, icon: Icon, title, description }) => {
                  const isSelected = questionTypes.includes(type);
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => toggleQuestionType(type)}
                      className={cn(
                        'flex items-start gap-3 rounded-lg border p-3 text-left transition-all hover:bg-accent',
                        isSelected &&
                          'border-primary bg-primary/5 ring-1 ring-primary',
                      )}
                    >
                      <div
                        className={cn(
                          'mt-0.5 flex h-5 w-5 items-center justify-center rounded border transition-colors',
                          isSelected
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-muted-foreground/30',
                        )}
                      >
                        {isSelected && <Check className="h-3 w-3" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <Icon
                            className={cn(
                              'h-4 w-4',
                              isSelected
                                ? 'text-primary'
                                : 'text-muted-foreground',
                            )}
                          />
                          <span className="text-sm font-medium">{title}</span>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── Focus area ─────────────────────────── */}
            <div className="space-y-2">
              <label className="text-sm font-medium">
                Focus Area{' '}
                <span className="text-xs text-muted-foreground">(optional)</span>
              </label>
              <Input
                placeholder="e.g., Chapter 3: Neural Networks"
                value={focusArea}
                onChange={(e) => setFocusArea(e.target.value)}
              />
            </div>

            {/* ── Config preview ──────────────────────── */}
            <div className="rounded-lg border bg-muted/50 p-3">
              <p className="text-xs font-medium text-muted-foreground uppercase">
                Preview
              </p>
              <p className="mt-1 text-sm">{configPreview}</p>
              {focusArea.trim() && (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Focus: {focusArea}
                </p>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            {/* ── Actions ─────────────────────────────── */}
            <div className="flex items-center justify-between border-t pt-4">
              <Button
                variant="outline"
                onClick={() => setStep(1)}
                leftIcon={<ChevronLeft className="h-4 w-4" />}
              >
                Back
              </Button>
              <Button
                onClick={handleGenerate}
                disabled={!selectedModelId || isGenerating || questionTypes.length === 0}
                isLoading={isGenerating}
              >
                {isGenerating ? (
                  'Generating...'
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Generate Quiz
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  };

  // ═════════════════════════════════════════════════════
  //  STEP 3 — Generating / Redirect
  // ═════════════════════════════════════════════════════

  const renderStep3 = () => (
    <motion.div
      key="step3"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <Card>
        <CardContent className="py-16 text-center">
          <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin text-primary" />
          <h3 className="text-lg font-semibold">Quiz Generated!</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Redirecting to quiz player...
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );

  // ═════════════════════════════════════════════════════
  //  Render
  // ═════════════════════════════════════════════════════

  return (
    <div className="mx-auto max-w-3xl">
      <StepIndicator current={step} />
      <AnimatePresence mode="wait">
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
      </AnimatePresence>
    </div>
  );
}
