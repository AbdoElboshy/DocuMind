'use client';

import * as React from 'react';
import * as ProgressPrimitives from '@radix-ui/react-progress';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// ── Variants ─────────────────────────────────────────

const progressVariants = cva('h-full w-full flex-1 transition-all duration-500 ease-out', {
  variants: {
    colorVariant: {
      primary: 'bg-primary',
      success: 'bg-emerald-500',
      warning: 'bg-amber-500',
      error: 'bg-red-500',
    },
  },
  defaultVariants: {
    colorVariant: 'primary',
  },
});

// ── Progress ─────────────────────────────────────────

export interface ProgressProps
  extends React.ComponentPropsWithoutRef<typeof ProgressPrimitives.Root> {
  /** Show percentage label above the bar */
  showLabel?: boolean;
  /** Indeterminate (loading) state — ignores value */
  indeterminate?: boolean;
  /** Bar color variant */
  colorVariant?: 'primary' | 'success' | 'warning' | 'error';
}

const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitives.Root>,
  ProgressProps
>(({ className, value, colorVariant, showLabel, indeterminate, ...props }, ref) => {
  const pct = indeterminate ? undefined : Math.min(100, Math.max(0, value ?? 0));

  return (
    <div className="w-full">
      {showLabel && !indeterminate && (
        <div className="mb-1 flex justify-end">
          <span className="text-xs font-medium text-muted-foreground">{pct}%</span>
        </div>
      )}
      <ProgressPrimitives.Root
        ref={ref}
        className={cn(
          'relative h-2.5 w-full overflow-hidden rounded-full bg-secondary',
          className
        )}
        value={pct}
        {...props}
      >
        <ProgressPrimitives.Indicator
          className={cn(
            progressVariants({ colorVariant }),
            'rounded-full',
            indeterminate && 'animate-indeterminate origin-left'
          )}
          style={
            indeterminate
              ? undefined
              : { transform: `translateX(-${100 - (pct ?? 0)}%)` }
          }
        />
      </ProgressPrimitives.Root>
    </div>
  );
});
Progress.displayName = ProgressPrimitives.Root.displayName;

// ── Exports ──────────────────────────────────────────

export { Progress, progressVariants };
