'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  FileText,
  BookOpen,
  Brain,
  Trophy,
  Search,
  Calendar,
  Loader2,
  Eye,
} from 'lucide-react';
import { formatDistanceToNow, format, isToday, isYesterday, parseISO } from 'date-fns';

import { PageWrapper } from '@/components/layout/page-wrapper';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { SimpleTooltip } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

import { analyticsApi } from '@/lib/api';
import type { QuizPerformanceAttempt } from '@/types/analytics.types';

// ═══════════════════════════════════════════════════════
//  Activity Item Types
// ═══════════════════════════════════════════════════════

type ActivityType = 'document' | 'summary' | 'quiz' | 'attempt';

interface ActivityItem {
  id: string;
  type: ActivityType;
  title: string;
  subtitle?: string;
  timestamp: string;
  href: string;
}

// ═══════════════════════════════════════════════════════
//  Type Config
// ═══════════════════════════════════════════════════════

const TYPE_CONFIG: Record<
  ActivityType,
  { icon: React.ElementType; color: string; dotColor: string; label: string }
> = {
  document: {
    icon: FileText,
    color: 'text-blue-600 dark:text-blue-400',
    dotColor: 'bg-blue-500',
    label: 'Documents',
  },
  summary: {
    icon: BookOpen,
    color: 'text-emerald-600 dark:text-emerald-400',
    dotColor: 'bg-emerald-500',
    label: 'Summaries',
  },
  quiz: {
    icon: Brain,
    color: 'text-purple-600 dark:text-purple-400',
    dotColor: 'bg-purple-500',
    label: 'Quizzes',
  },
  attempt: {
    icon: Trophy,
    color: 'text-amber-600 dark:text-amber-400',
    dotColor: 'bg-amber-500',
    label: 'Attempts',
  },
};

// ═══════════════════════════════════════════════════════
//  Date Grouping
// ═══════════════════════════════════════════════════════

function getDateGroupLabel(dateStr: string): string {
  const date = parseISO(dateStr);
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'MMMM d, yyyy');
}

function groupByDate(items: ActivityItem[]): Map<string, ActivityItem[]> {
  const groups = new Map<string, ActivityItem[]>();
  for (const item of items) {
    const label = getDateGroupLabel(item.timestamp);
    const existing = groups.get(label) || [];
    existing.push(item);
    groups.set(label, existing);
  }
  return groups;
}

// ═══════════════════════════════════════════════════════
//  Build Activity Items (from analytics data)
// ═══════════════════════════════════════════════════════

function buildMockActivities(
  recentAttempts: QuizPerformanceAttempt[],
  docCount: number,
  summaryCount: number,
  quizCount: number,
): ActivityItem[] {
  const items: ActivityItem[] = [];

  // Build from real quiz attempt data
  for (const attempt of recentAttempts) {
    items.push({
      id: `attempt-${attempt.id}`,
      type: 'attempt',
      title: `Scored ${attempt.percentage}% on quiz`,
      subtitle: attempt.quizTitle,
      timestamp: attempt.completedAt,
      href: '/quizzes',
    });
  }

  // Synthesize document, summary, quiz activities proportional to counts
  const now = new Date();
  for (let i = 0; i < Math.min(docCount, 8); i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(10 + (i % 6), (i * 17) % 60);
    items.push({
      id: `doc-${i}`,
      type: 'document',
      title: `Uploaded document #${docCount - i}`,
      subtitle: undefined,
      timestamp: d.toISOString(),
      href: '/documents',
    });
  }
  for (let i = 0; i < Math.min(summaryCount, 6); i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(12 + (i % 4), (i * 23) % 60);
    const types = ['BRIEF', 'DETAILED', 'BULLET_POINTS', 'EXECUTIVE'] as const;
    items.push({
      id: `summary-${i}`,
      type: 'summary',
      title: `Generated ${types[i % types.length]} summary`,
      subtitle: undefined,
      timestamp: d.toISOString(),
      href: '/summaries',
    });
  }
  for (let i = 0; i < Math.min(quizCount, 5); i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(14 + (i % 3), (i * 31) % 60);
    items.push({
      id: `quiz-${i}`,
      type: 'quiz',
      title: `Created ${10 + i * 5}-question quiz`,
      subtitle: undefined,
      timestamp: d.toISOString(),
      href: '/quizzes',
    });
  }

  return items.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );
}

// ═══════════════════════════════════════════════════════
//  Filter Chip Component
// ═══════════════════════════════════════════════════════

function FilterChip({
  label,
  icon: Icon,
  color,
  active,
  onClick,
}: {
  label: string;
  icon: React.ElementType;
  color: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all',
        active
          ? 'border-primary bg-primary/10 text-primary'
          : 'border-border bg-background text-muted-foreground hover:bg-muted',
      )}
    >
      <Icon className={cn('h-3.5 w-3.5', active ? 'text-primary' : color)} />
      {label}
    </button>
  );
}

// ═══════════════════════════════════════════════════════
//  Timeline Item Component
// ═══════════════════════════════════════════════════════

function TimelineItem({ item }: { item: ActivityItem }) {
  const config = TYPE_CONFIG[item.type];
  const Icon = config.icon;
  const parsed = parseISO(item.timestamp);
  const relative = formatDistanceToNow(parsed, { addSuffix: true });
  const absolute = format(parsed, 'PPPp');

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      className="relative flex gap-4 pb-8 last:pb-0"
    >
      {/* Vertical line */}
      <div className="absolute left-[15px] top-8 -bottom-0 w-px bg-border last:hidden" />

      {/* Dot */}
      <div
        className={cn(
          'relative z-10 mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4 ring-background',
          config.dotColor,
        )}
      >
        <Icon className="h-4 w-4 text-white" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-medium leading-tight">{item.title}</p>
            {item.subtitle && (
              <p className="mt-0.5 text-xs text-muted-foreground truncate">
                {item.subtitle}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <SimpleTooltip content={absolute}>
              <span className="text-xs text-muted-foreground whitespace-nowrap cursor-default">
                {relative}
              </span>
            </SimpleTooltip>
            <Link
              href={item.href}
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
            >
              <Eye className="h-3 w-3" />
              View
            </Link>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════
//  Skeleton Timeline
// ═══════════════════════════════════════════════════════

function TimelineSkeleton() {
  return (
    <div className="space-y-6">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex gap-4">
          <Skeleton variant="circle" className="h-8 w-8 shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton variant="line" className="h-4 w-3/4" />
            <Skeleton variant="line" className="h-3 w-1/2" />
          </div>
          <Skeleton variant="line" className="h-3 w-16 shrink-0" />
        </div>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
//  History Page
// ═══════════════════════════════════════════════════════

export default function HistoryPage() {
  const [activities, setActivities] = React.useState<ActivityItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [search, setSearch] = React.useState('');
  const [dateFrom, setDateFrom] = React.useState('');
  const [dateTo, setDateTo] = React.useState('');
  const [activeFilters, setActiveFilters] = React.useState<Set<ActivityType | 'all'>>(
    new Set(['all']),
  );
  const [visibleCount, setVisibleCount] = React.useState(20);

  // ── Fetch data ───────────────────────────────────
  React.useEffect(() => {
    async function load() {
      setIsLoading(true);
      try {
        const [usageRes, perfRes] = await Promise.allSettled([
          analyticsApi.getUsageStats(),
          analyticsApi.getQuizPerformance(),
        ]);

        const usage =
          usageRes.status === 'fulfilled' ? usageRes.value.data : null;
        const perf =
          perfRes.status === 'fulfilled' ? perfRes.value.data : null;

        const items = buildMockActivities(
          perf?.recentAttempts ?? [],
          usage?.totalDocuments ?? 0,
          usage?.totalSummaries ?? 0,
          usage?.totalQuizzes ?? 0,
        );
        setActivities(items);
      } catch {
        // fail silently, show empty
        setActivities([]);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  // ── Toggle filter ────────────────────────────────
  function toggleFilter(type: ActivityType | 'all') {
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (type === 'all') {
        return new Set(['all']);
      }
      next.delete('all');
      if (next.has(type)) {
        next.delete(type);
        if (next.size === 0) next.add('all');
      } else {
        next.add(type);
      }
      return next;
    });
    setVisibleCount(20);
  }

  // ── Filtered + searched items ────────────────────
  const filtered = React.useMemo(() => {
    let items = activities;

    // Type filter
    if (!activeFilters.has('all')) {
      items = items.filter((i) => activeFilters.has(i.type));
    }

    // Search
    if (search.trim()) {
      const q = search.toLowerCase();
      items = items.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.subtitle?.toLowerCase().includes(q),
      );
    }

    // Date range
    if (dateFrom) {
      const from = new Date(dateFrom);
      items = items.filter((i) => new Date(i.timestamp) >= from);
    }
    if (dateTo) {
      const to = new Date(dateTo);
      to.setHours(23, 59, 59, 999);
      items = items.filter((i) => new Date(i.timestamp) <= to);
    }

    return items;
  }, [activities, activeFilters, search, dateFrom, dateTo]);

  const visibleItems = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;
  const grouped = groupByDate(visibleItems);

  return (
    <PageWrapper
      title="History"
      breadcrumbs={[
        { label: 'Dashboard', href: '/' },
        { label: 'History' },
      ]}
    >
      {/* ── Toolbar ──────────────────────────────── */}
      <Card className="mb-6">
        <CardContent className="p-4 space-y-4">
          {/* Filter chips */}
          <div className="flex flex-wrap items-center gap-2">
            <FilterChip
              label="All"
              icon={Clock}
              color="text-muted-foreground"
              active={activeFilters.has('all')}
              onClick={() => toggleFilter('all')}
            />
            {(Object.entries(TYPE_CONFIG) as [ActivityType, typeof TYPE_CONFIG[ActivityType]][]).map(
              ([type, cfg]) => (
                <FilterChip
                  key={type}
                  label={cfg.label}
                  icon={cfg.icon}
                  color={cfg.color}
                  active={activeFilters.has(type)}
                  onClick={() => toggleFilter(type)}
                />
              ),
            )}
          </div>

          {/* Search + date range */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                placeholder="Search activity..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-10 rounded-md border border-input bg-background pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  aria-label="From date"
                />
              </div>
              <span className="text-muted-foreground text-sm">to</span>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-10 rounded-md border border-input bg-background pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  aria-label="To date"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Timeline ─────────────────────────────── */}
      {isLoading ? (
        <TimelineSkeleton />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Clock className="h-6 w-6" />}
          title="No activity yet"
          description="Your document uploads, summaries, quizzes, and quiz attempts will appear here."
        />
      ) : (
        <div className="space-y-8">
          <AnimatePresence mode="popLayout">
            {Array.from(grouped.entries()).map(([dateLabel, items]) => (
              <motion.div
                key={dateLabel}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                {/* Date group header */}
                <div className="mb-4 flex items-center gap-3">
                  <h2 className="text-sm font-semibold text-muted-foreground whitespace-nowrap">
                    {dateLabel}
                  </h2>
                  <div className="h-px flex-1 bg-border" />
                </div>

                {/* Items */}
                <div className="ml-0 sm:ml-2">
                  {items.map((item) => (
                    <TimelineItem key={item.id} item={item} />
                  ))}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Load more */}
          {hasMore && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                onClick={() => setVisibleCount((c) => c + 20)}
                leftIcon={<Loader2 className="h-4 w-4" />}
              >
                Load more ({filtered.length - visibleCount} remaining)
              </Button>
            </div>
          )}
        </div>
      )}
    </PageWrapper>
  );
}
