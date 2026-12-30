'use client';

import { Skeleton } from '@/components/ui/skeleton';

// ═══════════════════════════════════════════════════════
//  Summary Skeleton
//  Step indicators, paragraph text lines, metadata bar
// ═══════════════════════════════════════════════════════

export function SummarySkeleton() {
  return (
    <div className="space-y-6">
      {/* Step indicators */}
      <div className="flex items-center gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-2">
            <Skeleton variant="circle" className="h-8 w-8" />
            <Skeleton variant="line" className="h-4 w-20 hidden sm:block" />
            {i < 3 && (
              <Skeleton variant="line" className="h-px w-8 hidden sm:block" />
            )}
          </div>
        ))}
      </div>

      {/* Content area — simulated paragraph lines */}
      <div className="rounded-lg border bg-card p-6 shadow-sm space-y-3">
        <Skeleton variant="line" className="h-5 w-48" />
        <div className="space-y-2 pt-2">
          <Skeleton variant="line" className="h-4 w-full" />
          <Skeleton variant="line" className="h-4 w-[95%]" />
          <Skeleton variant="line" className="h-4 w-[88%]" />
          <Skeleton variant="line" className="h-4 w-full" />
          <Skeleton variant="line" className="h-4 w-[75%]" />
          <Skeleton variant="line" className="h-4 w-[92%]" />
          <Skeleton variant="line" className="h-4 w-[60%]" />
        </div>
      </div>

      {/* Metadata bar */}
      <div className="flex flex-wrap items-center gap-4">
        <Skeleton variant="rect" className="h-6 w-20 rounded-full" />
        <Skeleton variant="rect" className="h-6 w-24 rounded-full" />
        <Skeleton variant="rect" className="h-6 w-28 rounded-full" />
        <Skeleton variant="rect" className="h-6 w-16 rounded-full" />
      </div>
    </div>
  );
}
