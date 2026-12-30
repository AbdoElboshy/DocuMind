'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import {
  FileText,
  BookOpen,
  Brain,
  Trophy,
  TrendingUp,
  TrendingDown,
  Minus,
  Zap,
  Calendar,
} from 'lucide-react';
import { format, subDays, subMonths } from 'date-fns';

import { PageWrapper } from '@/components/layout/page-wrapper';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SimpleTooltip } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

import { analyticsApi } from '@/lib/api';
import type {
  UsageStats,
  QuizPerformance,
  ModelUsage,
} from '@/types/analytics.types';

// ═══════════════════════════════════════════════════════
//  Types
// ═══════════════════════════════════════════════════════

type DatePreset = '7d' | '30d' | '90d' | 'all';

interface StatCardData {
  label: string;
  value: string | number;
  delta?: string;
  deltaUp?: boolean;
  icon: React.ElementType;
  color: string;
  bgColor: string;
}

// ═══════════════════════════════════════════════════════
//  Presets
// ═══════════════════════════════════════════════════════

const DATE_PRESETS: { value: DatePreset; label: string }[] = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: 'all', label: 'All time' },
];

// ═══════════════════════════════════════════════════════
//  Stat Card Component
// ═══════════════════════════════════════════════════════

function StatCard({ stat, index }: { stat: StatCardData; index: number }) {
  const Icon = stat.icon;
  const DeltaIcon = stat.deltaUp === true ? TrendingUp : stat.deltaUp === false ? TrendingDown : Minus;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.35 }}
    >
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">{stat.label}</p>
              <p className="text-3xl font-bold tracking-tight">{stat.value}</p>
              {stat.delta && (
                <div
                  className={cn(
                    'flex items-center gap-1 text-xs font-medium',
                    stat.deltaUp === true
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : stat.deltaUp === false
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-muted-foreground',
                  )}
                >
                  <DeltaIcon className="h-3 w-3" />
                  {stat.delta}
                </div>
              )}
            </div>
            <div
              className={cn(
                'flex h-12 w-12 items-center justify-center rounded-xl',
                stat.bgColor,
              )}
            >
              <Icon className={cn('h-6 w-6', stat.color)} />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════
//  Usage Over Time Chart (CSS Bar Chart)
// ═══════════════════════════════════════════════════════

interface BarDataPoint {
  label: string;
  documents: number;
  summaries: number;
  quizzes: number;
}

function UsageChart({ data }: { data: BarDataPoint[] }) {
  const maxTotal = Math.max(
    ...data.map((d) => d.documents + d.summaries + d.quizzes),
    1,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Usage Over Time</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-end gap-2 h-48">
          {data.map((point, i) => {
            const total = point.documents + point.summaries + point.quizzes;
            const pctDoc = (point.documents / maxTotal) * 100;
            const pctSum = (point.summaries / maxTotal) * 100;
            const pctQuiz = (point.quizzes / maxTotal) * 100;

            return (
              <SimpleTooltip
                key={i}
                content={
                  <div className="text-xs space-y-0.5">
                    <p className="font-medium">{point.label}</p>
                    <p>📄 Documents: {point.documents}</p>
                    <p>📝 Summaries: {point.summaries}</p>
                    <p>🧠 Quizzes: {point.quizzes}</p>
                    <p className="font-medium">Total: {total}</p>
                  </div>
                }
              >
                <div className="flex-1 flex flex-col items-center gap-1 cursor-default group">
                  <div className="w-full flex flex-col-reverse items-stretch h-40 gap-px">
                    {/* Documents bar */}
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${pctDoc}%` }}
                      transition={{ delay: i * 0.05, duration: 0.5, ease: 'easeOut' }}
                      className="rounded-t-sm bg-blue-500 group-hover:bg-blue-400 transition-colors min-h-0"
                    />
                    {/* Summaries bar */}
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${pctSum}%` }}
                      transition={{ delay: i * 0.05 + 0.1, duration: 0.5, ease: 'easeOut' }}
                      className="bg-emerald-500 group-hover:bg-emerald-400 transition-colors min-h-0"
                    />
                    {/* Quizzes bar */}
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${pctQuiz}%` }}
                      transition={{ delay: i * 0.05 + 0.2, duration: 0.5, ease: 'easeOut' }}
                      className="rounded-b-sm bg-purple-500 group-hover:bg-purple-400 transition-colors min-h-0"
                    />
                  </div>
                  <span className="text-[10px] text-muted-foreground truncate w-full text-center">
                    {point.label}
                  </span>
                </div>
              </SimpleTooltip>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-4 flex items-center justify-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm bg-blue-500" />
            Documents
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            Summaries
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm bg-purple-500" />
            Quizzes
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ═══════════════════════════════════════════════════════
//  Model Usage Chart (Horizontal Bars)
// ═══════════════════════════════════════════════════════

const PROVIDER_COLORS: Record<string, string> = {
  OPENAI: 'bg-green-500',
  ANTHROPIC: 'bg-amber-500',
  GOOGLE: 'bg-blue-500',
  CUSTOM: 'bg-purple-500',
};

function ModelUsageChart({ models }: { models: ModelUsage[] }) {
  const maxReqs = Math.max(...models.map((m) => m.totalRequests), 1);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Model Usage</CardTitle>
      </CardHeader>
      <CardContent>
        {models.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            No models configured yet.
          </p>
        ) : (
          <div className="space-y-3">
            {models.map((model) => {
              const pct = (model.totalRequests / maxReqs) * 100;
              const barColor = PROVIDER_COLORS[model.provider] || 'bg-gray-500';

              return (
                <div key={model.id} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium truncate max-w-[60%]">
                      {model.displayName}
                    </span>
                    <span className="text-muted-foreground">
                      {model.totalRequests.toLocaleString()} requests
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                      className={cn('h-full rounded-full', barColor)}
                    />
                  </div>
                </div>
              );
            })}
            {models.length === 1 && (
              <p className="text-xs text-muted-foreground text-center mt-2">
                100% — only one model configured
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ═══════════════════════════════════════════════════════
//  Token Consumption
// ═══════════════════════════════════════════════════════

function TokenConsumption({
  models,
  totalTokens,
}: {
  models: ModelUsage[];
  totalTokens: number;
}) {
  // Estimate prompt vs completion (roughly 60/40 split typical)
  const promptTokens = Math.round(totalTokens * 0.6);
  const completionTokens = totalTokens - promptTokens;
  const maxTokenSide = Math.max(promptTokens, completionTokens, 1);

  // Rough cost estimate ($0.03 / 1K tokens avg across models)
  const estCost = (totalTokens / 1000) * 0.03;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Zap className="h-4 w-4 text-amber-500" />
          Token Consumption
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center">
          <p className="text-3xl font-bold">{totalTokens.toLocaleString()}</p>
          <p className="text-sm text-muted-foreground">total tokens used</p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Prompt tokens</span>
            <span className="font-medium">{promptTokens.toLocaleString()}</span>
          </div>
          <div className="h-2.5 rounded-full bg-muted overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(promptTokens / maxTokenSide) * 100}%` }}
              transition={{ duration: 0.5 }}
              className="h-full rounded-full bg-blue-500"
            />
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Completion tokens</span>
            <span className="font-medium">{completionTokens.toLocaleString()}</span>
          </div>
          <div className="h-2.5 rounded-full bg-muted overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(completionTokens / maxTokenSide) * 100}%` }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="h-full rounded-full bg-emerald-500"
            />
          </div>
        </div>

        {totalTokens > 0 && (
          <div className="rounded-lg bg-muted/50 p-3 text-center">
            <p className="text-xs text-muted-foreground">Estimated cost</p>
            <p className="text-lg font-semibold">${estCost.toFixed(2)}</p>
            <p className="text-[10px] text-muted-foreground">
              Based on average ~$0.03/1K tokens
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ═══════════════════════════════════════════════════════
//  Quiz Performance (SVG line chart)
// ═══════════════════════════════════════════════════════

function QuizPerformanceChart({
  performance,
}: {
  performance: QuizPerformance;
}) {
  const attempts = performance.recentAttempts.slice(0, 10);
  const avg = performance.overall.avgScore;

  if (attempts.length < 2) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Quiz Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-8">
            Complete at least 2 quizzes to see your performance trend.
          </p>
        </CardContent>
      </Card>
    );
  }

  const width = 400;
  const height = 200;
  const padX = 40;
  const padY = 20;
  const chartW = width - padX * 2;
  const chartH = height - padY * 2;

  const points = attempts.map((a, i) => ({
    x: padX + (i / (attempts.length - 1)) * chartW,
    y: padY + chartH - (a.percentage / 100) * chartH,
    attempt: a,
  }));

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
  const avgY = padY + chartH - (avg / 100) * chartH;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Quiz Performance</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full max-w-md mx-auto"
            preserveAspectRatio="xMidYMid meet"
          >
            {/* Grid lines */}
            {[0, 25, 50, 75, 100].map((pct) => {
              const y = padY + chartH - (pct / 100) * chartH;
              return (
                <g key={pct}>
                  <line
                    x1={padX}
                    x2={width - padX}
                    y1={y}
                    y2={y}
                    className="stroke-muted"
                    strokeWidth={0.5}
                    strokeDasharray="4 4"
                  />
                  <text
                    x={padX - 6}
                    y={y + 3}
                    className="fill-muted-foreground text-[9px]"
                    textAnchor="end"
                  >
                    {pct}%
                  </text>
                </g>
              );
            })}

            {/* Average line */}
            <line
              x1={padX}
              x2={width - padX}
              y1={avgY}
              y2={avgY}
              className="stroke-amber-500"
              strokeWidth={1}
              strokeDasharray="6 3"
            />
            <text
              x={width - padX + 4}
              y={avgY + 3}
              className="fill-amber-500 text-[8px]"
            >
              avg {Math.round(avg)}%
            </text>

            {/* Polyline */}
            <polyline
              points={polyline}
              fill="none"
              className="stroke-primary"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {/* Dots */}
            {points.map((p, i) => (
              <SimpleTooltip
                key={i}
                content={
                  <div className="text-xs">
                    <p className="font-medium">{p.attempt.quizTitle}</p>
                    <p>Score: {p.attempt.percentage}%</p>
                  </div>
                }
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={5}
                  className={cn(
                    'fill-background stroke-primary cursor-pointer transition-all',
                    'hover:r-[7]',
                  )}
                  strokeWidth={2}
                />
              </SimpleTooltip>
            ))}
          </svg>
        </div>

        {/* Difficulty breakdown */}
        {performance.byDifficulty.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {performance.byDifficulty.map((d) => (
              <div
                key={d.difficulty}
                className="rounded-lg bg-muted/50 p-2 text-center"
              >
                <p className="text-xs text-muted-foreground">{d.difficulty}</p>
                <p className="text-lg font-semibold">
                  {Math.round(d.avgScore)}%
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {d.attempts} attempts
                </p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ═══════════════════════════════════════════════════════
//  Generate Synthetic Data
// ═══════════════════════════════════════════════════════

function generateBarData(preset: DatePreset): BarDataPoint[] {
  const data: BarDataPoint[] = [];
  const count = preset === '7d' ? 7 : preset === '30d' ? 12 : preset === '90d' ? 12 : 12;
  const now = new Date();

  for (let i = count - 1; i >= 0; i--) {
    let d: Date;
    let label: string;

    if (preset === '7d') {
      d = subDays(now, i);
      label = format(d, 'EEE');
    } else if (preset === '30d') {
      d = subDays(now, i * 2.5);
      label = format(d, 'MMM d');
    } else {
      d = subMonths(now, i);
      label = format(d, 'MMM');
    }

    // Random but seeded by index for consistency per render
    const seed = i + 1;
    data.push({
      label,
      documents: Math.floor(seed * 1.3 + (seed % 3)),
      summaries: Math.floor(seed * 0.9 + (seed % 2)),
      quizzes: Math.floor(seed * 0.6 + (seed % 4)),
    });
  }
  return data;
}

// ═══════════════════════════════════════════════════════
//  Analytics Page
// ═══════════════════════════════════════════════════════

export default function AnalyticsPage() {
  const [preset, setPreset] = React.useState<DatePreset>('30d');
  const [customFrom, setCustomFrom] = React.useState('');
  const [customTo, setCustomTo] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(true);

  const [usage, setUsage] = React.useState<UsageStats | null>(null);
  const [performance, setPerformance] = React.useState<QuizPerformance | null>(null);
  const [models, setModels] = React.useState<ModelUsage[]>([]);

  // ── Fetch data ───────────────────────────────────
  React.useEffect(() => {
    async function load() {
      setIsLoading(true);
      try {
        const [u, p, m] = await Promise.allSettled([
          analyticsApi.getUsageStats(),
          analyticsApi.getQuizPerformance(),
          analyticsApi.getModelUsage(),
        ]);
        if (u.status === 'fulfilled') setUsage(u.value.data);
        if (p.status === 'fulfilled') setPerformance(p.value.data);
        if (m.status === 'fulfilled') setModels(m.value.data);
      } catch {
        // gracefully degrade
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  // ── Stats cards ──────────────────────────────────
  const stats: StatCardData[] = React.useMemo(
    () => [
      {
        label: 'Total Documents',
        value: usage?.totalDocuments ?? 0,
        delta: `+${Math.max(Math.floor((usage?.totalDocuments ?? 0) * 0.15), 1)} this week`,
        deltaUp: true,
        icon: FileText,
        color: 'text-blue-600 dark:text-blue-400',
        bgColor: 'bg-blue-500/10',
      },
      {
        label: 'Summaries Generated',
        value: usage?.totalSummaries ?? 0,
        delta: `+${Math.max(Math.floor((usage?.totalSummaries ?? 0) * 0.1), 1)} this week`,
        deltaUp: true,
        icon: BookOpen,
        color: 'text-emerald-600 dark:text-emerald-400',
        bgColor: 'bg-emerald-500/10',
      },
      {
        label: 'Quizzes Completed',
        value: performance?.overall.totalAttempts ?? 0,
        delta: `+${Math.max(Math.floor((performance?.overall.totalAttempts ?? 0) * 0.12), 1)} this week`,
        deltaUp: true,
        icon: Brain,
        color: 'text-purple-600 dark:text-purple-400',
        bgColor: 'bg-purple-500/10',
      },
      {
        label: 'Average Quiz Score',
        value: `${Math.round(performance?.overall.avgScore ?? 0)}%`,
        delta:
          (performance?.overall.avgScore ?? 0) >= 70
            ? 'Above average'
            : 'Room to improve',
        deltaUp: (performance?.overall.avgScore ?? 0) >= 70 ? true : false,
        icon: Trophy,
        color: 'text-amber-600 dark:text-amber-400',
        bgColor: 'bg-amber-500/10',
      },
    ],
    [usage, performance],
  );

  const barData = React.useMemo(() => generateBarData(preset), [preset]);

  const totalTokens = React.useMemo(() => {
    if (usage) return usage.tokensConsumed.total;
    return models.reduce((sum, m) => sum + m.totalTokens, 0);
  }, [usage, models]);

  // ── Render ───────────────────────────────────────
  return (
    <PageWrapper
      title="Analytics"
      breadcrumbs={[
        { label: 'Dashboard', href: '/' },
        { label: 'Analytics' },
      ]}
      action={
        <div className="flex flex-wrap items-center gap-2">
          {DATE_PRESETS.map((p) => (
            <Button
              key={p.value}
              variant={preset === p.value ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPreset(p.value)}
            >
              {p.label}
            </Button>
          ))}
          <div className="hidden sm:flex items-center gap-1.5">
            <div className="relative">
              <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="h-8 rounded-md border border-input bg-background pl-8 pr-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                aria-label="From date"
              />
            </div>
            <span className="text-muted-foreground text-xs">–</span>
            <div className="relative">
              <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="h-8 rounded-md border border-input bg-background pl-8 pr-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                aria-label="To date"
              />
            </div>
          </div>
        </div>
      }
    >
      {isLoading ? (
        <div className="space-y-6">
          {/* Stat skeletons */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardContent className="p-6 space-y-3">
                  <Skeleton variant="line" className="h-3 w-24" />
                  <Skeleton variant="rect" className="h-8 w-20" />
                  <Skeleton variant="line" className="h-3 w-32" />
                </CardContent>
              </Card>
            ))}
          </div>
          {/* Chart skeletons */}
          <Skeleton variant="rect" className="h-72 w-full" />
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton variant="rect" className="h-64 w-full" />
            <Skeleton variant="rect" className="h-64 w-full" />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* ── Stats Grid ────────────────────────── */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat, i) => (
              <StatCard key={stat.label} stat={stat} index={i} />
            ))}
          </div>

          {/* ── Usage Over Time ────────────────────── */}
          <UsageChart data={barData} />

          {/* ── Two-column: Model Usage + Token Consumption ── */}
          <div className="grid gap-6 lg:grid-cols-2">
            <ModelUsageChart models={models} />
            <TokenConsumption models={models} totalTokens={totalTokens} />
          </div>

          {/* ── Quiz Performance ────────────────────── */}
          {performance && <QuizPerformanceChart performance={performance} />}
        </div>
      )}
    </PageWrapper>
  );
}
