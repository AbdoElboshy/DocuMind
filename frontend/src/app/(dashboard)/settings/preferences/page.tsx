'use client';

import * as React from 'react';
import { Sun, Moon, Monitor, Save } from 'lucide-react';
import { useThemeContext } from '@/components/providers/theme-provider';
import { toast } from '@/hooks/use-toast';
import { PageWrapper } from '@/components/layout/page-wrapper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// ═══════════════════════════════════════════════════════
//  Preferences Settings Page
//  Theme, default summary/quiz settings, notifications
// ═══════════════════════════════════════════════════════

type ThemeOption = 'light' | 'dark' | 'system';

const THEME_OPTIONS: {
  value: ThemeOption;
  label: string;
  icon: React.ReactNode;
  description: string;
  previewClass: string;
}[] = [
  {
    value: 'light',
    label: 'Light',
    icon: <Sun className="h-5 w-5" />,
    description: 'Light background',
    previewClass: 'bg-white border-gray-200',
  },
  {
    value: 'dark',
    label: 'Dark',
    icon: <Moon className="h-5 w-5" />,
    description: 'Dark background',
    previewClass: 'bg-gray-900 border-gray-700',
  },
  {
    value: 'system',
    label: 'System',
    icon: <Monitor className="h-5 w-5" />,
    description: 'Matches your device',
    previewClass: 'bg-gradient-to-r from-white to-gray-900 border-gray-400',
  },
];

const SUMMARY_TYPES = [
  { value: 'BRIEF', label: 'Brief' },
  { value: 'DETAILED', label: 'Detailed' },
  { value: 'BULLET_POINTS', label: 'Bullet Points' },
  { value: 'EXECUTIVE', label: 'Executive' },
] as const;

const DIFFICULTY_OPTIONS = [
  { value: 'EASY', label: 'Easy' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HARD', label: 'Hard' },
  { value: 'MIXED', label: 'Mixed' },
] as const;

const QUESTION_TYPES = [
  { value: 'MCQ', label: 'Multiple Choice' },
  { value: 'TRUE_FALSE', label: 'True / False' },
  { value: 'FILL_BLANK', label: 'Fill in the Blank' },
  { value: 'SHORT_ANSWER', label: 'Short Answer' },
] as const;

export default function PreferencesSettingsPage() {
  const { theme, setTheme } = useThemeContext();

  // Local state for preferences (persisted locally)
  const [summaryType, setSummaryType] = React.useState('BRIEF');
  const [questionCount, setQuestionCount] = React.useState(10);
  const [difficulty, setDifficulty] = React.useState('MEDIUM');
  const [questionTypes, setQuestionTypes] = React.useState<string[]>([
    'MCQ',
    'TRUE_FALSE',
  ]);

  // Notification toggles
  const [emailQuizResults, setEmailQuizResults] = React.useState(true);
  const [productUpdates, setProductUpdates] = React.useState(false);
  const [weeklyDigest, setWeeklyDigest] = React.useState(true);

  const [isSaving, setIsSaving] = React.useState(false);

  // Load preferences from localStorage on mount
  React.useEffect(() => {
    try {
      const stored = localStorage.getItem('documind-preferences');
      if (stored) {
        const prefs = JSON.parse(stored);
        if (prefs.summaryType) setSummaryType(prefs.summaryType);
        if (prefs.questionCount) setQuestionCount(prefs.questionCount);
        if (prefs.difficulty) setDifficulty(prefs.difficulty);
        if (prefs.questionTypes) setQuestionTypes(prefs.questionTypes);
        if (prefs.emailQuizResults !== undefined) setEmailQuizResults(prefs.emailQuizResults);
        if (prefs.productUpdates !== undefined) setProductUpdates(prefs.productUpdates);
        if (prefs.weeklyDigest !== undefined) setWeeklyDigest(prefs.weeklyDigest);
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleQuestionType = React.useCallback((type: string) => {
    setQuestionTypes((prev) => {
      if (prev.includes(type)) {
        if (prev.length === 1) return prev; // must keep at least one
        return prev.filter((t) => t !== type);
      }
      return [...prev, type];
    });
  }, []);

  const handleSave = React.useCallback(async () => {
    setIsSaving(true);
    try {
      const prefs = {
        summaryType,
        questionCount,
        difficulty,
        questionTypes,
        emailQuizResults,
        productUpdates,
        weeklyDigest,
      };
      localStorage.setItem('documind-preferences', JSON.stringify(prefs));

      // Simulate async save
      await new Promise((resolve) => setTimeout(resolve, 300));

      toast({
        title: 'Preferences saved',
        description: 'Your preferences have been updated.',
      });
    } catch {
      toast({
        title: 'Save failed',
        description: 'Could not save your preferences.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  }, [
    summaryType,
    questionCount,
    difficulty,
    questionTypes,
    emailQuizResults,
    productUpdates,
    weeklyDigest,
  ]);

  return (
    <PageWrapper
      title="Preferences"
      description="Customize your experience"
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Settings', href: '/settings/profile' },
        { label: 'Preferences' },
      ]}
    >
      <div className="max-w-2xl space-y-6">
        {/* ── Appearance ────────────────────────── */}
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Choose how DocuMind looks to you</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3">
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTheme(opt.value)}
                  className={`flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-colors ${
                    theme === opt.value
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-muted-foreground/30'
                  }`}
                >
                  <div
                    className={`flex h-12 w-full items-center justify-center rounded-md border ${opt.previewClass}`}
                  >
                    {opt.icon}
                  </div>
                  <span className="text-sm font-medium">{opt.label}</span>
                  <span className="text-xs text-muted-foreground">
                    {opt.description}
                  </span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ── Default Summary Settings ──────────── */}
        <Card>
          <CardHeader>
            <CardTitle>Default Summary Settings</CardTitle>
            <CardDescription>
              Set your preferred defaults when generating summaries
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Default Summary Type</label>
              <Select value={summaryType} onValueChange={setSummaryType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUMMARY_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* ── Default Quiz Settings ─────────────── */}
        <Card>
          <CardHeader>
            <CardTitle>Default Quiz Settings</CardTitle>
            <CardDescription>
              Configure defaults for quiz generation
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Question count */}
            <Input
              label="Default Question Count"
              type="number"
              min={5}
              max={50}
              value={questionCount}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                if (!isNaN(v) && v >= 5 && v <= 50) setQuestionCount(v);
              }}
              helperText="Between 5 and 50 questions"
            />

            {/* Difficulty */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Default Difficulty</label>
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DIFFICULTY_OPTIONS.map((d) => (
                    <SelectItem key={d.value} value={d.value}>
                      {d.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Question types */}
            <div className="space-y-2">
              <label className="text-sm font-medium">
                Default Question Types
              </label>
              <div className="grid grid-cols-2 gap-2">
                {QUESTION_TYPES.map((qt) => {
                  const checked = questionTypes.includes(qt.value);
                  return (
                    <label
                      key={qt.value}
                      className={`flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm transition-colors ${
                        checked
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:bg-muted/50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                        checked={checked}
                        onChange={() => toggleQuestionType(qt.value)}
                      />
                      {qt.label}
                    </label>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">
                At least one type must be selected
              </p>
            </div>
          </CardContent>
        </Card>

        {/* ── Notifications ─────────────────────── */}
        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>
              Manage how you receive updates
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Switch
              label="Email quiz results"
              description="Receive quiz results and scores via email"
              checked={emailQuizResults}
              onCheckedChange={setEmailQuizResults}
            />
            <Switch
              label="Product updates"
              description="Get notified about new features and improvements"
              checked={productUpdates}
              onCheckedChange={setProductUpdates}
            />
            <Switch
              label="Weekly digest"
              description="Receive a weekly summary of your activity"
              checked={weeklyDigest}
              onCheckedChange={setWeeklyDigest}
            />
          </CardContent>
        </Card>

        {/* ── Save ──────────────────────────────── */}
        <div className="flex justify-end">
          <Button
            onClick={handleSave}
            isLoading={isSaving}
            leftIcon={<Save className="h-4 w-4" />}
          >
            Save Preferences
          </Button>
        </div>
      </div>
    </PageWrapper>
  );
}
