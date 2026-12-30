import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// ── Variants ─────────────────────────────────────────

const skeletonVariants = cva('animate-pulse bg-muted', {
  variants: {
    variant: {
      line: 'h-4 w-full rounded-md',
      circle: 'rounded-full',
      rect: 'rounded-md',
    },
  },
  defaultVariants: {
    variant: 'rect',
  },
});

// ── Props ────────────────────────────────────────────

export interface SkeletonProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof skeletonVariants> {}

// ── Component ────────────────────────────────────────

const Skeleton = React.forwardRef<HTMLDivElement, SkeletonProps>(
  ({ className, variant, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(skeletonVariants({ variant, className }))}
      {...props}
    />
  ),
);
Skeleton.displayName = 'Skeleton';

export { Skeleton, skeletonVariants };
