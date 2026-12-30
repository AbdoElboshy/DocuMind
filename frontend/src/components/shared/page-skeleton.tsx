'use client';

import { Skeleton } from '@/components/ui/skeleton';

// ═══════════════════════════════════════════════════════
//  Page Skeleton — Full page loading placeholder
//  Header, 4 stat cards, large content area
// ═══════════════════════════════════════════════════════

export function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Page title */}
      <div className="space-y-2">
        <Skeleton variant="line" className="h-8 w-48" />
        <Skeleton variant="line" className="h-4 w-72" />
      </div>

      {/* Stat cards row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-lg border bg-card p-6 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="space-y-2 flex-1">
                <Skeleton variant="line" className="h-3 w-24" />
                <Skeleton variant="rect" className="h-8 w-16" />
              </div>
              <Skeleton variant="rect" className="h-12 w-12 rounded-xl" />
            </div>
            <Skeleton variant="line" className="h-3 w-32" />
          </div>
        ))}
      </div>

      {/* Large content area */}
      <div className="rounded-lg border bg-card p-6 shadow-sm space-y-4">
        <Skeleton variant="line" className="h-5 w-40" />
        <Skeleton variant="rect" className="h-64 w-full" />
      </div>
    </div>
  );
}
