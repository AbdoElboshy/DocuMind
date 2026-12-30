'use client';

import * as React from 'react';
import * as SliderPrimitives from '@radix-ui/react-slider';
import { cn } from '@/lib/utils';

// ── Slider ───────────────────────────────────────────

export interface SliderProps
  extends React.ComponentPropsWithoutRef<typeof SliderPrimitives.Root> {
  /** Show current value label above the thumb */
  showLabel?: boolean;
  /** Format the displayed value label (e.g. add unit) */
  formatLabel?: (value: number) => string;
}

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitives.Root>,
  SliderProps
>(({ className, showLabel, formatLabel, value, defaultValue, ...props }, ref) => {
  const currentValue = value ?? defaultValue ?? [0];
  const displayValue = Array.isArray(currentValue) ? currentValue : [currentValue];

  return (
    <div className="relative w-full">
      {showLabel && (
        <div className="mb-2 flex justify-between">
          {displayValue.map((v, i) => (
            <span key={i} className="text-xs font-medium text-muted-foreground">
              {formatLabel ? formatLabel(v) : v}
            </span>
          ))}
        </div>
      )}
      <SliderPrimitives.Root
        ref={ref}
        className={cn(
          'relative flex w-full touch-none select-none items-center',
          className
        )}
        value={value}
        defaultValue={defaultValue}
        {...props}
      >
        <SliderPrimitives.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-secondary">
          <SliderPrimitives.Range className="absolute h-full bg-primary" />
        </SliderPrimitives.Track>
        {displayValue.map((_, i) => (
          <SliderPrimitives.Thumb
            key={i}
            className="block h-5 w-5 rounded-full border-2 border-primary bg-background ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
          />
        ))}
      </SliderPrimitives.Root>
      {props.min !== undefined && props.max !== undefined && (
        <div className="mt-1 flex justify-between">
          <span className="text-xs text-muted-foreground">
            {formatLabel ? formatLabel(props.min) : props.min}
          </span>
          <span className="text-xs text-muted-foreground">
            {formatLabel ? formatLabel(props.max) : props.max}
          </span>
        </div>
      )}
    </div>
  );
});
Slider.displayName = SliderPrimitives.Root.displayName;

// ── Exports ──────────────────────────────────────────

export { Slider };
