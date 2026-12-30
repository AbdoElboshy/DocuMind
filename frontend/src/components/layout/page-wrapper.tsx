'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

// ── Types ────────────────────────────────────────────

export interface Breadcrumb {
  label: string;
  href?: string;
}

export interface PageWrapperProps {
  children: React.ReactNode;
  /** Page heading rendered as h1 */
  title?: string;
  /** Subtitle / description below the title */
  description?: string;
  /** Breadcrumb trail */
  breadcrumbs?: Breadcrumb[];
  /** Element rendered to the right of the title (e.g. a button) */
  action?: React.ReactNode;
  /** Additional className for the outer wrapper */
  className?: string;
}

// ── Component ────────────────────────────────────────

export function PageWrapper({
  children,
  title,
  description,
  breadcrumbs,
  action,
  className,
}: PageWrapperProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={cn('mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8', className)}
    >
      {/* ── Breadcrumbs ──────────────────────────── */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-4">
          <ol className="flex items-center gap-1 text-sm text-muted-foreground">
            {breadcrumbs.map((crumb, i) => {
              const isLast = i === breadcrumbs.length - 1;
              return (
                <li key={i} className="flex items-center gap-1">
                  {i > 0 && <ChevronRight className="h-3.5 w-3.5" />}
                  {crumb.href && !isLast ? (
                    <Link
                      href={crumb.href}
                      className="hover:text-foreground transition-colors"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className={cn(isLast && 'text-foreground font-medium')}>
                      {crumb.label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      {/* ── Header row ───────────────────────────── */}
      {(title || action) && (
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {title && (
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {title}
              </h1>
            )}
            {description && (
              <p className="mt-1 text-sm text-muted-foreground">{description}</p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}

      {/* ── Content ──────────────────────────────── */}
      {children}
    </motion.div>
  );
}
