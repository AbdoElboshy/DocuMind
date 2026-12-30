'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  BookOpen,
  List,
  Briefcase,
  Pencil,
  ChevronRight,
  ChevronLeft,
  Check,
  Copy,
  Download,
  RefreshCw,
  Plus,
  ThumbsUp,
  ThumbsDown,
  AlertTriangle,
  Loader2,
  Search,
  Upload,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDocumentStore } from '@/stores/document.store';
import { useModelStore } from '@/stores/model.store';
import { useSummaryStore } from '@/stores/summary.store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Document } from '@/types/document.types';
import type { AIModelConfig } from '@/types/model.types';
import type { SummaryType, Summary } from '@/types/summary.types';
import { summariesApi } from '@/lib/api';

// ═══════════════════════════════════════════════════════
//  Generate Summary — 3-step wizard
//  1) Select Document  2) Configure  3) Result
// ═══════════════════════════════════════════════════════

// ── Summary type cards ───────────────────────────────

const SUMMARY_TYPES: {
  type: SummaryType;
  icon: React.ElementType;
  title: string;
  description: string;
  estimate: string;
}[] = [
  {
    type: 'BRIEF',
    icon: FileText,
    title: 'Brief',
    description: 'Quick overview of the main points',
    estimate: '1-2 paragraphs',
  },
  {
    type: 'DETAILED',
    icon: BookOpen,
    title: 'Detailed',
    description: 'Comprehensive breakdown of all sections',
    estimate: 'Full breakdown',
  },
  {
    type: 'BULLET_POINTS',
    icon: List,
    title: 'Bullet Points',
    description: 'Concise list of key takeaways',
    estimate: 'Key takeaways',
  },
  {
    type: 'EXECUTIVE',
    icon: Briefcase,
    title: 'Executive',
    description: 'Business-focused high-level summary',
    estimate: 'Business focused',
  },
  {
    type: 'CUSTOM',
    icon: Pencil,
    title: 'Custom',
    description: 'Provide your own instructions',
    estimate: 'Your instructions',
  },
];

// ── Provider colors ──────────────────────────────────

const PROVIDER_COLORS: Record<string, string> = {
  OPENAI: 'text-emerald-600',
  ANTHROPIC: 'text-orange-500',
  GOOGLE: 'text-blue-500',
  CUSTOM: 'text-purple-500',
};

// ── Simple markdown renderer ─────────────────────────

function renderMarkdown(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/^### (.+)$/gm, '<h3 class="text-lg font-semibold mt-4 mb-2">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="text-xl font-semibold mt-5 mb-2">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="text-2xl font-bold mt-6 mb-3">$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^- (.+)$/gm, '<li class="ml-4 list-disc">$1</li>')
    .replace(/^(\d+)\. (.+)$/gm, '<li class="ml-4 list-decimal">$2</li>')
    .replace(/\n\n/g, '</p><p class="mb-3">')
    .replace(/\n/g, '<br />')
    .replace(/^/, '<p class="mb-3">')
    .replace(/$/, '</p>');
}

// ── File type helpers ────────────────────────────────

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

const STEPS = ['Select', 'Configure', 'Result'] as const;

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

export function GenerateSummary() {
  const router = useRouter();

  // ── Stores ──────────────────────────────────────────
  const {
    documents,
    fetchDocuments,
    isLoading: docsLoading,
  } = useDocumentStore();
  const { models, fetchModels, isLoading: modelsLoading } = useModelStore();
  const { generateSummary, isGenerating } = useSummaryStore();

  // ── Local state ─────────────────────────────────────
  const [step, setStep] = React.useState(1);
  const [search, setSearch] = React.useState('');
  const [selectedDoc, setSelectedDoc] = React.useState<Document | null>(null);
  const [selectedModelId, setSelectedModelId] = React.useState('');
  const [summaryType, setSummaryType] = React.useState<SummaryType>('BRIEF');
  const [customPrompt, setCustomPrompt] = React.useState('');
  const [result, setResult] = React.useState<Summary | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [feedback, setFeedback] = React.useState<'up' | 'down' | null>(null);

  // ── Load documents & models on mount ────────────────
  React.useEffect(() => {
    fetchDocuments({ limit: 100, status: 'READY' });
    fetchModels();
  }, [fetchDocuments, fetchModels]);

  // ── Auto-select default model ───────────────────────
  React.useEffect(() => {
    if (models.length > 0 && !selectedModelId) {
      const defaultModel =
        models.find((m) => m.isDefaultForSummary && m.isActive) ??
        models.find((m) => m.isDefault && m.isActive) ??
        models.find((m) => m.isActive);
      if (defaultModel) setSelectedModelId(defaultModel.id);
    }
  }, [models, selectedModelId]);

  // ── Load feedback from localStorage ─────────────────
  React.useEffect(() => {
    if (result) {
      const stored = localStorage.getItem(`summary-feedback-${result.id}`);
      if (stored === 'up' || stored === 'down') setFeedback(stored);
    }
  }, [result]);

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

  // ── Handlers ────────────────────────────────────────

  const handleGenerate = async () => {
    if (!selectedDoc || !selectedModelId) return;
    setError(null);
    try {
      const summary = await generateSummary({
        documentId: selectedDoc.id,
        modelConfigId: selectedModelId,
        type: summaryType,
        customPrompt: summaryType === 'CUSTOM' ? customPrompt : undefined,
      });
      if (summary) {
        setResult(summary);
        setStep(3);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate summary';
      setError(message);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExport = async (format: 'txt' | 'md') => {
    if (!result) return;
    try {
      const blob = await summariesApi.export(result.id, format);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `summary-${result.id}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // fallback: create blob from content
      const content = format === 'md' ? result.content : result.content;
      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `summary-${result.id}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const handleFeedback = (type: 'up' | 'down') => {
    if (!result) return;
    const newVal = feedback === type ? null : type;
    setFeedback(newVal);
    if (newVal) {
      localStorage.setItem(`summary-feedback-${result.id}`, newVal);
    } else {
      localStorage.removeItem(`summary-feedback-${result.id}`);
    }
  };

  const handleRegenerate = () => {
    setResult(null);
    setError(null);
    setFeedback(null);
    setStep(2);
  };

  const handleNewSummary = () => {
    setSelectedDoc(null);
    setSelectedModelId('');
    setSummaryType('BRIEF');
    setCustomPrompt('');
    setResult(null);
    setError(null);
    setFeedback(null);
    setStep(1);
  };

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
                {search ? 'No documents match your search' : 'No documents ready for summarization'}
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
                    <p className="truncate text-sm font-medium">{doc.originalName}</p>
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
                    <span className="text-sm font-medium">{selectedDoc.originalName}</span>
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

          {/* Or upload new */}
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
            <CardTitle className="text-lg">Configure Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Model selector */}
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
                <Select value={selectedModelId} onValueChange={setSelectedModelId}>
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

            {/* Summary type cards */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Summary Type</label>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                {SUMMARY_TYPES.map(({ type, icon: Icon, title, description, estimate }) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setSummaryType(type)}
                    className={cn(
                      'flex flex-col items-start gap-2 rounded-lg border p-4 text-left transition-all hover:bg-accent',
                      summaryType === type &&
                        'border-primary bg-primary/5 ring-1 ring-primary',
                    )}
                  >
                    <Icon
                      className={cn(
                        'h-5 w-5',
                        summaryType === type
                          ? 'text-primary'
                          : 'text-muted-foreground',
                      )}
                    />
                    <div>
                      <p className="text-sm font-medium">{title}</p>
                      <p className="text-xs text-muted-foreground">{description}</p>
                    </div>
                    <Badge variant="outline" className="text-[10px]">
                      {estimate}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom prompt */}
            <AnimatePresence>
              {summaryType === 'CUSTOM' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <Textarea
                    label="Custom Instructions"
                    placeholder="e.g., Focus on methodology and key findings..."
                    value={customPrompt}
                    onChange={(e) =>
                      setCustomPrompt(e.target.value.slice(0, 500))
                    }
                    maxLength={500}
                    showCount
                    rows={4}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            {/* Actions */}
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
                disabled={!selectedModelId || isGenerating}
                isLoading={isGenerating}
              >
                {isGenerating ? 'Generating...' : 'Generate Summary'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  };

  // ═════════════════════════════════════════════════════
  //  STEP 3 — Result
  // ═════════════════════════════════════════════════════

  const renderStep3 = () => {
    if (isGenerating || !result) {
      return (
        <motion.div
          key="step3-loading"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-4"
        >
          <Card>
            <CardContent className="py-12">
              <div className="mx-auto max-w-lg space-y-4">
                <div className="flex items-center justify-center gap-2 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="text-sm">Generating summary...</span>
                </div>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                >
                  <Skeleton variant="line" className="h-4 w-full" />
                </motion.div>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.8 }}
                >
                  <Skeleton variant="line" className="h-4 w-4/5" />
                </motion.div>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1.3 }}
                >
                  <Skeleton variant="line" className="h-4 w-3/5" />
                </motion.div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      );
    }

    const selectedModel = models.find((m) => m.id === result.modelConfigId);
    const genTimeSec = (result.generationTimeMs / 1000).toFixed(1);

    return (
      <motion.div
        key="step3-result"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-4"
      >
        <Card>
          <CardContent className="py-6">
            {/* Rendered summary */}
            <div
              className="prose prose-sm dark:prose-invert max-w-none"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(result.content) }}
            />

            {/* Metadata bar */}
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t pt-4">
              {selectedModel && (
                <Badge variant="outline" className="gap-1.5">
                  <span
                    className={cn(
                      'inline-block h-2 w-2 rounded-full',
                      selectedModel.provider === 'OPENAI' && 'bg-emerald-500',
                      selectedModel.provider === 'ANTHROPIC' && 'bg-orange-500',
                      selectedModel.provider === 'GOOGLE' && 'bg-blue-500',
                      selectedModel.provider === 'CUSTOM' && 'bg-purple-500',
                    )}
                  />
                  {selectedModel.displayName}
                </Badge>
              )}
              <Badge variant="secondary">
                {result.tokensUsed.toLocaleString()} tokens
              </Badge>
              <Badge variant="secondary">{genTimeSec}s</Badge>
              <Badge variant="outline">
                {SUMMARY_TYPES.find((t) => t.type === result.type)?.title ?? result.type}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleCopy}>
              {copied ? (
                <>
                  <Check className="mr-1.5 h-4 w-4 text-emerald-500" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="mr-1.5 h-4 w-4" />
                  Copy
                </>
              )}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Download className="mr-1.5 h-4 w-4" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem onClick={() => handleExport('txt')}>
                  Export as TXT
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport('md')}>
                  Export as Markdown
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button variant="outline" size="sm" onClick={handleRegenerate}>
              <RefreshCw className="mr-1.5 h-4 w-4" />
              Regenerate
            </Button>

            <Button variant="default" size="sm" onClick={handleNewSummary}>
              <Plus className="mr-1.5 h-4 w-4" />
              New Summary
            </Button>
          </div>

          {/* Feedback */}
          <div className="flex items-center gap-1">
            <Button
              variant={feedback === 'up' ? 'default' : 'ghost'}
              size="icon"
              className="h-8 w-8"
              onClick={() => handleFeedback('up')}
              title="Good summary"
            >
              <ThumbsUp className="h-4 w-4" />
            </Button>
            <Button
              variant={feedback === 'down' ? 'default' : 'ghost'}
              size="icon"
              className="h-8 w-8"
              onClick={() => handleFeedback('down')}
              title="Poor summary"
            >
              <ThumbsDown className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </motion.div>
    );
  };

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
