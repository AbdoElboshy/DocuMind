'use client';

import * as React from 'react';
import * as TooltipPrimitives from '@radix-ui/react-tooltip';
import { cn } from '@/lib/utils';

// ── Provider ─────────────────────────────────────────

const TooltipProvider = TooltipPrimitives.Provider;

// ── Root ─────────────────────────────────────────────

const Tooltip = TooltipPrimitives.Root;

// ── Trigger ──────────────────────────────────────────

const TooltipTrigger = TooltipPrimitives.Trigger;

// ── Content ──────────────────────────────────────────

const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitives.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitives.Content>
>(({ className, sideOffset = 4, ...props }, ref) => (
  <TooltipPrimitives.Content
    ref={ref}
    sideOffset={sideOffset}
    className={cn(
      'z-50 overflow-hidden rounded-md border bg-popover px-3 py-1.5 text-sm text-popover-foreground shadow-md animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
      className
    )}
    {...props}
  >
    {props.children}
    <TooltipPrimitives.Arrow className="fill-popover" />
  </TooltipPrimitives.Content>
));
TooltipContent.displayName = TooltipPrimitives.Content.displayName;

// ── Simple Tooltip Wrapper ───────────────────────────

export interface SimpleTooltipProps {
  children: React.ReactNode;
  content: React.ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
  delayDuration?: number;
}

function SimpleTooltip({
  children,
  content,
  side = 'top',
  delayDuration = 300,
}: SimpleTooltipProps) {
  // TooltipTrigger with asChild requires exactly ONE React element child
  // that accepts a ref. Wrap bare strings / fragments in a span to be safe.
  const trigger = React.isValidElement(children) ? (
    children
  ) : (
    <span>{children}</span>
  );

  return (
    <Tooltip delayDuration={delayDuration}>
      <TooltipTrigger asChild>{trigger}</TooltipTrigger>
      <TooltipContent side={side}>{content}</TooltipContent>
    </Tooltip>
  );
}
SimpleTooltip.displayName = 'SimpleTooltip';

// ── Exports ──────────────────────────────────────────

export {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
  SimpleTooltip,
};
