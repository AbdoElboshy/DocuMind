'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

// ── Empty State ──────────────────────────────────────

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Lucide icon or any React element displayed above the title */
  icon?: React.ReactNode;
  /** Primary heading */
  title: string;
  /** Secondary description text */
  description?: string;
  /** Optional CTA rendered below the description */
  action?: React.ReactNode;
}

const EmptyState = React.forwardRef<HTMLDivElement, EmptyStateProps>(
  ({ className, icon, title, description, action, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center',
        className
      )}
      {...props}
    >
      {icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
          {icon}
        </div>
      )}
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
);
EmptyState.displayName = 'EmptyState';

// ── Exports ──────────────────────────────────────────

export { EmptyState };
