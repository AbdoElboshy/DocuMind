'use client';

import { Skeleton } from '@/components/ui/skeleton';

// ═══════════════════════════════════════════════════════
//  Document List Skeleton
//  Toolbar skeleton + 6 card skeletons in grid
// ═══════════════════════════════════════════════════════

export function DocumentListSkeleton() {
  return (
    <div className="space-y-6">
      {/* Toolbar skeleton: search + filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Skeleton variant="rect" className="h-10 w-full sm:max-w-xs" />
        <div className="flex items-center gap-2">
          <Skeleton variant="rect" className="h-10 w-32" />
          <Skeleton variant="rect" className="h-10 w-32" />
          <Skeleton variant="rect" className="h-10 w-10" />
        </div>
      </div>

      {/* Card grid: 6 cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="rounded-lg border bg-card p-5 shadow-sm space-y-4"
          >
            {/* Icon circle + file name */}
            <div className="flex items-start gap-3">
              <Skeleton variant="circle" className="h-10 w-10 shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton variant="line" className="h-4 w-3/4" />
                <Skeleton variant="line" className="h-3 w-1/2" />
              </div>
            </div>

            {/* Detail lines */}
            <Skeleton variant="line" className="h-3 w-full" />

            {/* Badge + meta row */}
            <div className="flex items-center justify-between">
              <Skeleton variant="rect" className="h-5 w-16 rounded-full" />
              <Skeleton variant="line" className="h-3 w-20" />
            </div>
          </div>
        ))}
      </div>

      {/* Pagination skeleton */}
      <div className="flex items-center justify-between">
        <Skeleton variant="line" className="h-4 w-32" />
        <div className="flex items-center gap-1">
          <Skeleton variant="rect" className="h-8 w-8 rounded-md" />
          <Skeleton variant="rect" className="h-8 w-8 rounded-md" />
          <Skeleton variant="rect" className="h-8 w-8 rounded-md" />
        </div>
      </div>
    </div>
  );
}
