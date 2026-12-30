'use client';

import { Skeleton } from '@/components/ui/skeleton';

// ═══════════════════════════════════════════════════════
//  Quiz Skeleton
//  Progress bar, question card with options, navigation
// ═══════════════════════════════════════════════════════

export function QuizSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header: title + timer */}
      <div className="flex items-center justify-between">
        <Skeleton variant="line" className="h-6 w-48" />
        <Skeleton variant="rect" className="h-8 w-20 rounded-md" />
      </div>

      {/* Progress bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Skeleton variant="line" className="h-3 w-24" />
          <Skeleton variant="line" className="h-3 w-16" />
        </div>
        <Skeleton variant="rect" className="h-2.5 w-full rounded-full" />
      </div>

      {/* Question card */}
      <div className="rounded-lg border bg-card p-6 shadow-sm space-y-5">
        {/* Question type badge */}
        <Skeleton variant="rect" className="h-5 w-28 rounded-full" />

        {/* Question heading */}
        <div className="space-y-2">
          <Skeleton variant="line" className="h-5 w-full" />
          <Skeleton variant="line" className="h-5 w-3/4" />
        </div>

        {/* 4 option rows */}
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-lg border p-4"
            >
              <Skeleton variant="circle" className="h-6 w-6 shrink-0" />
              <Skeleton
                variant="line"
                className={`h-4 ${i === 1 ? 'w-3/4' : i === 2 ? 'w-1/2' : i === 3 ? 'w-2/3' : 'w-[45%]'}`}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Navigation skeleton */}
      <div className="flex items-center justify-between">
        <Skeleton variant="rect" className="h-10 w-24 rounded-md" />
        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton
              key={i}
              variant="circle"
              className="h-8 w-8"
            />
          ))}
        </div>
        <Skeleton variant="rect" className="h-10 w-24 rounded-md" />
      </div>
    </div>
  );
}
