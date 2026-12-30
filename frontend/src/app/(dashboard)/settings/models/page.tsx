'use client';

import * as React from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus,
  Pencil,
  Trash2,
  Zap,
  Loader2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Cpu,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useModelStore } from '@/stores/model.store';
import type {
  AIProvider,
  AIModelConfig,
  AddModelRequest,
  UpdateModelRequest,
} from '@/types/model.types';
import type { DefaultType } from '@/types/model.types';
import { toast } from '@/hooks/use-toast';
import { PageWrapper } from '@/components/layout/page-wrapper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { EmptyState } from '@/components/ui/empty-state';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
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

// ═══════════════════════════════════════════════════════
//  AI Models Settings Page
//  List, add, edit, test, set default, remove models.
// ═══════════════════════════════════════════════════════

// ── Provider metadata ────────────────────────────────

const PROVIDER_META: Record<
  AIProvider,
  { label: string; color: string; description: string; models: string[] }
> = {
  OPENAI: {
    label: 'OpenAI',
    color: '#10a37f',
    description: 'GPT-4o, GPT-4 Turbo, GPT-3.5 Turbo',
    models: ['gpt-4o', 'gpt-4-turbo', 'gpt-3.5-turbo'],
  },
  ANTHROPIC: {
    label: 'Anthropic',
    color: '#d4a574',
    description: 'Claude 3.5 Sonnet, Claude 3 Opus, Claude 3 Haiku',
    models: ['claude-3-5-sonnet-20241022', 'claude-3-opus-20240229', 'claude-3-haiku-20240307'],
  },
  GOOGLE: {
    label: 'Google',
    color: '#4285f4',
    description: 'Gemini 1.5 Pro, Gemini 1.5 Flash',
    models: ['gemini-1.5-pro', 'gemini-1.5-flash'],
  },
  CUSTOM: {
    label: 'Custom',
    color: '#6b7280',
    description: 'OpenAI-compatible endpoint',
    models: [],
  },
};

// ── Validation schema ────────────────────────────────

const modelFormSchema = z.object({
  provider: z.enum(['OPENAI', 'ANTHROPIC', 'GOOGLE', 'CUSTOM'] as const),
  modelName: z.string().min(1, 'Model name is required'),
  displayName: z.string().min(1, 'Display name is required').max(50),
  apiKey: z.string().min(1, 'API key is required'),
  baseUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  temperature: z.number().min(0).max(2),
  maxTokens: z.number().min(100).max(128000),
  topP: z.number().min(0).max(1),
  customSystemPrompt: z.string().max(2000).optional().or(z.literal('')),
});

type ModelFormValues = z.infer<typeof modelFormSchema>;

const DEFAULT_FORM: ModelFormValues = {
  provider: 'OPENAI',
  modelName: '',
  displayName: '',
  apiKey: '',
  baseUrl: '',
  temperature: 0.7,
  maxTokens: 4096,
  topP: 1.0,
  customSystemPrompt: '',
};

// ══════════════════════════════════════════════════════
//  Main Page
// ══════════════════════════════════════════════════════

export default function ModelsSettingsPage() {
  const {
    models,
    isLoading,
    testResult,
    fetchModels,
    addModel,
    updateModel,
    removeModel,
    setDefault,
    testModel,
    clearTestResult,
  } = useModelStore();

  const [addOpen, setAddOpen] = React.useState(false);
  const [editModel, setEditModel] = React.useState<AIModelConfig | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<AIModelConfig | null>(null);
  const [testingId, setTestingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetchModels();
  }, [fetchModels]);

  // ── Handlers ─────────────────────────────────────

  const handleToggleActive = React.useCallback(
    async (model: AIModelConfig) => {
      try {
        await updateModel(model.id, { isActive: !model.isActive });
        toast({
          title: model.isActive ? 'Model deactivated' : 'Model activated',
          description: `${model.displayName} has been ${model.isActive ? 'deactivated' : 'activated'}.`,
        });
      } catch {
        toast({
          title: 'Update failed',
          description: 'Could not toggle model status.',
          variant: 'destructive',
        });
      }
    },
    [updateModel],
  );

  const handleTest = React.useCallback(
    async (id: string) => {
      setTestingId(id);
      clearTestResult();
      await testModel(id);
      setTestingId(null);
    },
    [testModel, clearTestResult],
  );

  const handleSetDefault = React.useCallback(
    async (id: string, type: DefaultType) => {
      try {
        await setDefault(id, type);
        toast({
          title: 'Default updated',
          description: `Model set as default for ${type === 'both' ? 'summaries & quizzes' : type === 'summary' ? 'summaries' : 'quizzes'}.`,
        });
      } catch {
        toast({
          title: 'Update failed',
          description: 'Could not set default model.',
          variant: 'destructive',
        });
      }
    },
    [setDefault],
  );

  const handleDelete = React.useCallback(async () => {
    if (!deleteTarget) return;
    try {
      await removeModel(deleteTarget.id);
      toast({
        title: 'Model removed',
        description: `${deleteTarget.displayName} has been removed.`,
      });
    } catch {
      toast({
        title: 'Delete failed',
        description: 'Could not remove the model.',
        variant: 'destructive',
      });
    } finally {
      setDeleteTarget(null);
    }
  }, [deleteTarget, removeModel]);

  return (
    <PageWrapper
      title="AI Models"
      description="Configure your AI model connections"
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Settings', href: '/settings/profile' },
        { label: 'AI Models' },
      ]}
      action={
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>
          Add Model
        </Button>
      }
    >
      {/* ── Model List ────────────────────────────── */}
      {models.length === 0 && !isLoading ? (
        <EmptyState
          icon={<Cpu className="h-6 w-6" />}
          title="No AI models configured"
          description="Add your first AI model to start generating summaries and quizzes."
          action={
            <Button onClick={() => setAddOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
              Add Model
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {models.map((model) => (
            <ModelCard
              key={model.id}
              model={model}
              testingId={testingId}
              testResult={testResult}
              onToggleActive={handleToggleActive}
              onTest={handleTest}
              onEdit={setEditModel}
              onSetDefault={handleSetDefault}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      {/* ── Add Dialog ────────────────────────────── */}
      <AddModelDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onAdd={addModel}
      />

      {/* ── Edit Dialog ───────────────────────────── */}
      {editModel && (
        <EditModelDialog
          model={editModel}
          open={!!editModel}
          onOpenChange={(open) => {
            if (!open) setEditModel(null);
          }}
          onUpdate={updateModel}
        />
      )}

      {/* ── Delete Confirm ────────────────────────── */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Remove Model"
        message={
          deleteTarget
            ? `Are you sure you want to remove "${deleteTarget.displayName}"?${
                deleteTarget.isDefaultForSummary || deleteTarget.isDefaultForQuiz
                  ? ' This model is currently set as a default and removing it will clear that assignment.'
                  : ''
              }`
            : ''
        }
        confirmLabel="Remove"
        variant="destructive"
        onConfirm={handleDelete}
      />
    </PageWrapper>
  );
}

// ══════════════════════════════════════════════════════
//  Model Card
// ══════════════════════════════════════════════════════

interface ModelCardProps {
  model: AIModelConfig;
  testingId: string | null;
  testResult: { success: boolean; message: string } | null;
  onToggleActive: (model: AIModelConfig) => void;
  onTest: (id: string) => void;
  onEdit: (model: AIModelConfig) => void;
  onSetDefault: (id: string, type: DefaultType) => void;
  onDelete: (model: AIModelConfig) => void;
}

function ModelCard({
  model,
  testingId,
  testResult,
  onToggleActive,
  onTest,
  onEdit,
  onSetDefault,
  onDelete,
}: ModelCardProps) {
  const meta = PROVIDER_META[model.provider];
  const isTesting = testingId === model.id;
  const showResult = testResult && testingId === null && !isTesting;

  return (
    <Card>
      <CardContent className="p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          {/* Left: provider icon + info */}
          <div className="flex items-start gap-3 min-w-0">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white text-xs font-bold"
              style={{ backgroundColor: meta.color }}
            >
              {meta.label.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold truncate">{model.displayName}</h3>
                {model.isDefaultForSummary && (
                  <Badge variant="default" className="bg-blue-600 text-xs">
                    Summaries
                  </Badge>
                )}
                {model.isDefaultForQuiz && (
                  <Badge variant="default" className="bg-purple-600 text-xs">
                    Quizzes
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground truncate">
                {meta.label} · {model.modelName}
              </p>
              {/* Stats */}
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {model.lastUsedAt && (
                  <span>
                    Last used {formatDistanceToNow(new Date(model.lastUsedAt), { addSuffix: true })}
                  </span>
                )}
                <span>{model.totalRequests.toLocaleString()} requests</span>
              </div>
            </div>
          </div>

          {/* Right: switch + actions */}
          <div className="flex items-center gap-2 shrink-0">
            <Switch
              checked={model.isActive}
              onCheckedChange={() => onToggleActive(model)}
            />

            <Button variant="ghost" size="icon" onClick={() => onEdit(model)}>
              <Pencil className="h-4 w-4" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              disabled={isTesting}
              onClick={() => onTest(model.id)}
            >
              {isTesting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Zap className="h-4 w-4" />
              )}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="text-xs">
                  Set Default
                  <ChevronDown className="ml-1 h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onSetDefault(model.id, 'summary')}>
                  Default for Summaries
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onSetDefault(model.id, 'quiz')}>
                  Default for Quizzes
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onSetDefault(model.id, 'both')}>
                  Default for Both
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              variant="ghost"
              size="icon"
              className="text-destructive hover:text-destructive"
              onClick={() => onDelete(model)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Test result inline */}
        {showResult && (
          <div
            className={`mt-3 flex items-center gap-2 rounded-md border p-2 text-sm ${
              testResult.success
                ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400'
                : 'border-destructive/30 bg-destructive/5 text-destructive'
            }`}
          >
            {testResult.success ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0" />
            )}
            {testResult.message}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ══════════════════════════════════════════════════════
//  Add Model Dialog (2-step)
// ══════════════════════════════════════════════════════

interface AddModelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (req: AddModelRequest) => Promise<AIModelConfig | undefined>;
}

function AddModelDialog({ open, onOpenChange, onAdd }: AddModelDialogProps) {
  const [step, setStep] = React.useState<1 | 2>(1);
  const [selectedProvider, setSelectedProvider] = React.useState<AIProvider | null>(null);
  const [showAdvanced, setShowAdvanced] = React.useState(false);
  const [showApiKey, setShowApiKey] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ModelFormValues>({
    resolver: zodResolver(modelFormSchema),
    defaultValues: DEFAULT_FORM,
  });

  const provider = watch('provider');

  const handleClose = React.useCallback(() => {
    setStep(1);
    setSelectedProvider(null);
    setShowAdvanced(false);
    setShowApiKey(false);
    reset(DEFAULT_FORM);
    onOpenChange(false);
  }, [reset, onOpenChange]);

  const handleProviderSelect = React.useCallback(
    (p: AIProvider) => {
      setSelectedProvider(p);
      setValue('provider', p);
      const models = PROVIDER_META[p].models;
      if (models.length > 0) {
        setValue('modelName', models[0]);
        setValue('displayName', `${PROVIDER_META[p].label} - ${models[0]}`);
      } else {
        setValue('modelName', '');
        setValue('displayName', '');
      }
      setStep(2);
    },
    [setValue],
  );

  const onSubmit = React.useCallback(
    async (data: ModelFormValues) => {
      setIsSaving(true);
      try {
        const req: AddModelRequest = {
          provider: data.provider,
          modelName: data.modelName,
          displayName: data.displayName,
          apiKey: data.apiKey,
          ...(data.baseUrl ? { baseUrl: data.baseUrl } : {}),
          temperature: data.temperature,
          maxTokens: data.maxTokens,
          topP: data.topP,
          ...(data.customSystemPrompt ? { customSystemPrompt: data.customSystemPrompt } : {}),
        };
        await onAdd(req);
        toast({ title: 'Model added', description: `${data.displayName} has been configured.` });
        handleClose();
      } catch {
        toast({
          title: 'Failed to add model',
          description: 'Could not save the model configuration.',
          variant: 'destructive',
        });
      } finally {
        setIsSaving(false);
      }
    },
    [onAdd, handleClose],
  );

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose(); }}>
      <DialogContent size="lg" className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{step === 1 ? 'Select Provider' : 'Configure Model'}</DialogTitle>
          <DialogDescription>
            {step === 1
              ? 'Choose an AI provider to get started.'
              : `Configure your ${selectedProvider ? PROVIDER_META[selectedProvider].label : ''} model.`}
          </DialogDescription>
        </DialogHeader>

        {/* ── Step 1: Provider Grid ──────────────── */}
        {step === 1 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(Object.keys(PROVIDER_META) as AIProvider[]).map((p) => {
              const meta = PROVIDER_META[p];
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleProviderSelect(p)}
                  className="flex items-start gap-3 rounded-lg border p-4 text-left transition-colors hover:bg-muted"
                >
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white text-xs font-bold"
                    style={{ backgroundColor: meta.color }}
                  >
                    {meta.label.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold">{meta.label}</p>
                    <p className="text-xs text-muted-foreground">{meta.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* ── Step 2: Config Form ────────────────── */}
        {step === 2 && (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* API Key */}
            <Input
              label="API Key"
              type={showApiKey ? 'text' : 'password'}
              placeholder="sk-..."
              error={errors.apiKey?.message}
              helperText="Your key is encrypted securely"
              rightIcon={
                <button
                  type="button"
                  className="pointer-events-auto cursor-pointer"
                  onClick={() => setShowApiKey(!showApiKey)}
                >
                  {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              {...register('apiKey')}
            />

            {/* Model selection */}
            {provider !== 'CUSTOM' ? (
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Model</label>
                <Controller
                  control={control}
                  name="modelName"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(val) => {
                        field.onChange(val);
                        setValue(
                          'displayName',
                          `${PROVIDER_META[provider].label} - ${val}`,
                        );
                      }}
                    >
                      <SelectTrigger error={!!errors.modelName}>
                        <SelectValue placeholder="Select a model" />
                      </SelectTrigger>
                      <SelectContent>
                        {PROVIDER_META[provider].models.map((m) => (
                          <SelectItem key={m} value={m}>
                            {m}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.modelName && (
                  <p className="text-[0.8rem] font-medium text-destructive">
                    {errors.modelName.message}
                  </p>
                )}
              </div>
            ) : (
              <Input
                label="Model Name"
                placeholder="e.g. my-custom-model"
                error={errors.modelName?.message}
                {...register('modelName')}
              />
            )}

            {/* Display name */}
            <Input
              label="Display Name"
              placeholder="My Model"
              error={errors.displayName?.message}
              {...register('displayName')}
            />

            {/* Custom: Base URL */}
            {provider === 'CUSTOM' && (
              <Input
                label="Base URL"
                placeholder="https://api.example.com/v1"
                error={errors.baseUrl?.message}
                helperText="OpenAI-compatible endpoint"
                {...register('baseUrl')}
              />
            )}

            {/* ── Advanced Settings (collapsible) ── */}
            <div className="rounded-lg border">
              <button
                type="button"
                className="flex w-full items-center justify-between p-3 text-sm font-medium hover:bg-muted/50"
                onClick={() => setShowAdvanced(!showAdvanced)}
              >
                Advanced Settings
                {showAdvanced ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>

              {showAdvanced && (
                <div className="space-y-5 border-t p-4">
                  {/* Temperature */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Temperature</label>
                    <Controller
                      control={control}
                      name="temperature"
                      render={({ field }) => (
                        <Slider
                          min={0}
                          max={2}
                          step={0.1}
                          value={[field.value]}
                          onValueChange={(v) => field.onChange(v[0])}
                          showLabel
                          formatLabel={(v) => v.toFixed(1)}
                        />
                      )}
                    />
                  </div>

                  {/* Max Tokens */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Max Tokens</label>
                    <Controller
                      control={control}
                      name="maxTokens"
                      render={({ field }) => (
                        <Slider
                          min={100}
                          max={128000}
                          step={100}
                          value={[field.value]}
                          onValueChange={(v) => field.onChange(v[0])}
                          showLabel
                          formatLabel={(v) => v.toLocaleString()}
                        />
                      )}
                    />
                  </div>

                  {/* Top P */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Top P</label>
                    <Controller
                      control={control}
                      name="topP"
                      render={({ field }) => (
                        <Slider
                          min={0}
                          max={1}
                          step={0.05}
                          value={[field.value]}
                          onValueChange={(v) => field.onChange(v[0])}
                          showLabel
                          formatLabel={(v) => v.toFixed(2)}
                        />
                      )}
                    />
                  </div>

                  {/* Custom System Prompt */}
                  <Textarea
                    label="Custom System Prompt"
                    placeholder="Optional system prompt for this model..."
                    rows={3}
                    maxLength={2000}
                    showCount
                    {...register('customSystemPrompt')}
                  />
                </div>
              )}
            </div>

            {/* Footer */}
            <DialogFooter className="gap-2 sm:gap-0">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" isLoading={isSaving}>
                Save Model
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ══════════════════════════════════════════════════════
//  Edit Model Dialog
// ══════════════════════════════════════════════════════

interface EditModelDialogProps {
  model: AIModelConfig;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (id: string, req: UpdateModelRequest) => Promise<AIModelConfig | undefined>;
}

function EditModelDialog({ model, open, onOpenChange, onUpdate }: EditModelDialogProps) {
  const [showAdvanced, setShowAdvanced] = React.useState(false);
  const [showApiKey, setShowApiKey] = React.useState(false);
  const [changeApiKey, setChangeApiKey] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  const editSchema = React.useMemo(
    () =>
      z.object({
        displayName: z.string().min(1, 'Display name is required').max(50),
        apiKey: changeApiKey
          ? z.string().min(1, 'API key is required')
          : z.string().optional(),
        baseUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
        temperature: z.number().min(0).max(2),
        maxTokens: z.number().min(100).max(128000),
        topP: z.number().min(0).max(1),
        customSystemPrompt: z.string().max(2000).optional().or(z.literal('')),
      }),
    [changeApiKey],
  );

  type EditFormValues = z.infer<typeof editSchema>;

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<EditFormValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      displayName: model.displayName,
      apiKey: '',
      baseUrl: model.baseUrl ?? '',
      temperature: model.temperature,
      maxTokens: model.maxTokens,
      topP: model.topP,
      customSystemPrompt: model.customSystemPrompt ?? '',
    },
  });

  const onSubmit = React.useCallback(
    async (data: EditFormValues) => {
      setIsSaving(true);
      try {
        const req: UpdateModelRequest = {
          displayName: data.displayName,
          temperature: data.temperature,
          maxTokens: data.maxTokens,
          topP: data.topP,
          customSystemPrompt: data.customSystemPrompt || null,
          baseUrl: data.baseUrl || null,
        };
        if (changeApiKey && data.apiKey) {
          req.apiKey = data.apiKey;
        }
        await onUpdate(model.id, req);
        toast({ title: 'Model updated', description: `${data.displayName} saved.` });
        onOpenChange(false);
      } catch {
        toast({
          title: 'Update failed',
          description: 'Could not update the model.',
          variant: 'destructive',
        });
      } finally {
        setIsSaving(false);
      }
    },
    [changeApiKey, model.id, onUpdate, onOpenChange],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg" className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Model</DialogTitle>
          <DialogDescription>
            Update configuration for {model.displayName}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Display Name */}
          <Input
            label="Display Name"
            error={errors.displayName?.message}
            {...register('displayName')}
          />

          {/* API Key section */}
          <div className="space-y-2">
            {!changeApiKey ? (
              <div className="space-y-1.5">
                <label className="text-sm font-medium">API Key</label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded-md border bg-muted px-3 py-2 text-sm">
                    {model.apiKeyMasked}
                  </code>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setChangeApiKey(true)}
                  >
                    Change API Key
                  </Button>
                </div>
              </div>
            ) : (
              <Input
                label="New API Key"
                type={showApiKey ? 'text' : 'password'}
                placeholder="sk-..."
                error={errors.apiKey?.message}
                helperText="Your key is encrypted securely"
                rightIcon={
                  <button
                    type="button"
                    className="pointer-events-auto cursor-pointer"
                    onClick={() => setShowApiKey(!showApiKey)}
                  >
                    {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
                {...register('apiKey')}
              />
            )}
          </div>

          {/* Base URL for custom */}
          {model.provider === 'CUSTOM' && (
            <Input
              label="Base URL"
              placeholder="https://api.example.com/v1"
              error={errors.baseUrl?.message}
              {...register('baseUrl')}
            />
          )}

          {/* Advanced */}
          <div className="rounded-lg border">
            <button
              type="button"
              className="flex w-full items-center justify-between p-3 text-sm font-medium hover:bg-muted/50"
              onClick={() => setShowAdvanced(!showAdvanced)}
            >
              Advanced Settings
              {showAdvanced ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showAdvanced && (
              <div className="space-y-5 border-t p-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Temperature</label>
                  <Controller
                    control={control}
                    name="temperature"
                    render={({ field }) => (
                      <Slider
                        min={0}
                        max={2}
                        step={0.1}
                        value={[field.value]}
                        onValueChange={(v) => field.onChange(v[0])}
                        showLabel
                        formatLabel={(v) => v.toFixed(1)}
                      />
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Max Tokens</label>
                  <Controller
                    control={control}
                    name="maxTokens"
                    render={({ field }) => (
                      <Slider
                        min={100}
                        max={128000}
                        step={100}
                        value={[field.value]}
                        onValueChange={(v) => field.onChange(v[0])}
                        showLabel
                        formatLabel={(v) => v.toLocaleString()}
                      />
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Top P</label>
                  <Controller
                    control={control}
                    name="topP"
                    render={({ field }) => (
                      <Slider
                        min={0}
                        max={1}
                        step={0.05}
                        value={[field.value]}
                        onValueChange={(v) => field.onChange(v[0])}
                        showLabel
                        formatLabel={(v) => v.toFixed(2)}
                      />
                    )}
                  />
                </div>

                <Textarea
                  label="Custom System Prompt"
                  placeholder="Optional system prompt..."
                  rows={3}
                  maxLength={2000}
                  showCount
                  {...register('customSystemPrompt')}
                />
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" isLoading={isSaving}>
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
