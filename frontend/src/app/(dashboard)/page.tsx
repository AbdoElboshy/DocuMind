'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  FileText,
  BookOpen,
  Brain,
  Trophy,
  Upload,
  Sparkles,
  HelpCircle,
  Clock,
  ArrowRight,
  type LucideIcon,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { analyticsApi } from '@/lib/api';
import type { UsageStats, QuizPerformance } from '@/types/analytics.types';
import { PageWrapper } from '@/components/layout/page-wrapper';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';

// ── Types ────────────────────────────────────────────

interface StatCard {
  label: string;
  value: string | number;
  icon: LucideIcon;
  iconColor: string;
  bgColor: string;
}

interface ActivityItem {
  id: string;
  type: 'summary' | 'quiz' | 'upload';
  description: string;
  timestamp: string;
}

// ── Helpers ──────────────────────────────────────────

const CARD_ANIMATION = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

const QUICK_ACTIONS = [
  {
    href: '/documents',
    label: 'Upload Document',
    description: 'Upload PDF, DOCX, or images for processing',
    icon: Upload,
    color: 'text-blue-600 dark:text-blue-400',
    bg: 'bg-blue-50 dark:bg-blue-950',
  },
  {
    href: '/summaries',
    label: 'Generate Summary',
    description: 'Create AI-powered summaries from your documents',
    icon: Sparkles,
    color: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-950',
  },
  {
    href: '/quizzes',
    label: 'Create Quiz',
    description: 'Generate quizzes to test your knowledge',
    icon: HelpCircle,
    color: 'text-purple-600 dark:text-purple-400',
    bg: 'bg-purple-50 dark:bg-purple-950',
  },
] as const;

function getActivityIcon(type: ActivityItem['type']) {
  switch (type) {
    case 'summary':
      return <BookOpen className="h-4 w-4 text-emerald-500" />;
    case 'quiz':
      return <Brain className="h-4 w-4 text-purple-500" />;
    case 'upload':
      return <FileText className="h-4 w-4 text-blue-500" />;
  }
}

function buildRecentActivity(
  quizPerformance: QuizPerformance | null,
): ActivityItem[] {
  const items: ActivityItem[] = [];

  // Add recent quiz attempts
  if (quizPerformance?.recentAttempts) {
    for (const attempt of quizPerformance.recentAttempts.slice(0, 5)) {
      items.push({
        id: `quiz-${attempt.id}`,
        type: 'quiz',
        description: `Scored ${attempt.percentage}% on "${attempt.quizTitle}"`,
        timestamp: attempt.completedAt,
      });
    }
  }

  // Sort by time and take last 5
  return items
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    )
    .slice(0, 5);
}

// ── Page ─────────────────────────────────────────────

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);

  const [stats, setStats] = React.useState<UsageStats | null>(null);
  const [quizPerf, setQuizPerf] = React.useState<QuizPerformance | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  // Fetch dashboard data on mount
  React.useEffect(() => {
    async function loadDashboard() {
      setIsLoading(true);
      try {
        const [usageRes, perfRes] = await Promise.allSettled([
          analyticsApi.getUsageStats(),
          analyticsApi.getQuizPerformance(),
        ]);

        if (usageRes.status === 'fulfilled') {
          setStats(usageRes.value.data);
        }
        if (perfRes.status === 'fulfilled') {
          setQuizPerf(perfRes.value.data);
        }
      } catch {
        // Fail silently — dashboard degrades gracefully
      } finally {
        setIsLoading(false);
      }
    }

    loadDashboard();
  }, []);

  // Build stat cards from fetched data
  const statCards: StatCard[] = [
    {
      label: 'Total Documents',
      value: stats?.totalDocuments ?? 0,
      icon: FileText,
      iconColor: 'text-blue-600 dark:text-blue-400',
      bgColor: 'bg-blue-50 dark:bg-blue-950',
    },
    {
      label: 'Summaries Generated',
      value: stats?.totalSummaries ?? 0,
      icon: BookOpen,
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950',
    },
    {
      label: 'Quizzes Created',
      value: stats?.totalQuizzes ?? 0,
      icon: Brain,
      iconColor: 'text-purple-600 dark:text-purple-400',
      bgColor: 'bg-purple-50 dark:bg-purple-950',
    },
    {
      label: 'Average Quiz Score',
      value: quizPerf?.overall
        ? `${Math.round(quizPerf.overall.avgScore)}%`
        : '—',
      icon: Trophy,
      iconColor: 'text-amber-600 dark:text-amber-400',
      bgColor: 'bg-amber-50 dark:bg-amber-950',
    },
  ];

  const recentActivity = buildRecentActivity(quizPerf);

  return (
    <PageWrapper
      title="Dashboard"
      breadcrumbs={[{ label: 'Dashboard' }]}
    >
      {/* ── Welcome banner ─────────────────────── */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold tracking-tight">
          Welcome back, {user?.firstName ?? 'there'}! 👋
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Here&apos;s an overview of your DocuMind activity.
        </p>
      </div>

      {/* ── Stats grid ─────────────────────────── */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, i) => (
          <motion.div
            key={stat.label}
            {...CARD_ANIMATION}
            transition={{ delay: i * 0.08, duration: 0.35 }}
          >
            {isLoading ? (
              <Card className="p-6">
                <div className="flex items-center gap-4">
                  <Skeleton variant="rect" className="h-12 w-12 rounded-lg" />
                  <div className="space-y-2">
                    <Skeleton variant="line" className="h-3 w-24" />
                    <Skeleton variant="line" className="h-6 w-16" />
                  </div>
                </div>
              </Card>
            ) : (
              <Card hover className="p-6">
                <div className="flex items-center gap-4">
                  <div
                    className={cn(
                      'flex h-12 w-12 shrink-0 items-center justify-center rounded-lg',
                      stat.bgColor,
                    )}
                  >
                    <stat.icon className={cn('h-6 w-6', stat.iconColor)} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      {stat.label}
                    </p>
                    <p className="text-2xl font-bold tracking-tight">
                      {stat.value}
                    </p>
                  </div>
                </div>
              </Card>
            )}
          </motion.div>
        ))}
      </div>

      {/* ── Two-column: Activity + Quick Actions ── */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* ── Recent Activity (2 cols) ─────────── */}
        <motion.div
          className="lg:col-span-2"
          {...CARD_ANIMATION}
          transition={{ delay: 0.35, duration: 0.35 }}
        >
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base font-semibold">
                Recent Activity
              </CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <Skeleton variant="circle" className="h-8 w-8" />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton variant="line" className="h-3 w-3/4" />
                        <Skeleton variant="line" className="h-2.5 w-20" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : recentActivity.length === 0 ? (
                <EmptyState
                  icon={<Clock className="h-6 w-6" />}
                  title="No recent activity"
                  description="Your recent summaries, quizzes, and uploads will appear here."
                  className="border-0 py-6"
                />
              ) : (
                <div className="space-y-4">
                  {recentActivity.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start gap-3"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                        {getActivityIcon(item.type)}
                      </div>
                      <div className="flex-1 space-y-0.5">
                        <p className="text-sm">{item.description}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(item.timestamp), {
                            addSuffix: true,
                          })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* ── Quick Actions (1 col) ────────────── */}
        <motion.div
          {...CARD_ANIMATION}
          transition={{ delay: 0.45, duration: 0.35 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold">
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {QUICK_ACTIONS.map((action) => (
                <Link key={action.href} href={action.href}>
                  <Button
                    variant="outline"
                    className="group h-auto w-full justify-start gap-3 p-3 text-left"
                  >
                    <div
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
                        action.bg,
                      )}
                    >
                      <action.icon className={cn('h-5 w-5', action.color)} />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="text-sm font-medium">{action.label}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {action.description}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                  </Button>
                </Link>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </PageWrapper>
  );
}
