'use client';

import * as React from 'react';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

// ═══════════════════════════════════════════════════════
//  Global Error Boundary (Next.js App Router)
//  Catches unhandled errors at the route level.
// ═══════════════════════════════════════════════════════

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [showDetails, setShowDetails] = React.useState(false);
  const isDev = process.env.NODE_ENV === 'development';

  React.useEffect(() => {
    // Log to an error reporting service in production
    console.error('[GlobalError]', error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      {/* Icon */}
      <div className="mb-6 inline-flex rounded-full bg-destructive/10 p-4">
        <AlertTriangle className="h-10 w-10 text-destructive" />
      </div>

      {/* Heading */}
      <h1 className="mb-2 text-3xl font-bold">Something went wrong</h1>
      <p className="mb-8 max-w-md text-muted-foreground">
        An unexpected error occurred. Please try again.
      </p>

      {/* Actions */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={reset}>Try Again</Button>
        <Button variant="outline" asChild>
          <Link href="/">Go Home</Link>
        </Button>
      </div>

      {/* Dev-only error details */}
      {isDev && error.message && (
        <div className="mt-8 w-full max-w-lg text-left">
          <button
            onClick={() => setShowDetails((v) => !v)}
            className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            {showDetails ? '▾ Hide details' : '▸ Show details'}
          </button>

          {showDetails && (
            <pre className="mt-2 max-h-64 overflow-auto rounded-lg border bg-muted p-4 text-xs text-muted-foreground">
              <code>{error.message}</code>
              {error.stack && (
                <>
                  {'\n\n'}
                  <code className="opacity-60">{error.stack}</code>
                </>
              )}
            </pre>
          )}
        </div>
      )}
    </main>
  );
}
