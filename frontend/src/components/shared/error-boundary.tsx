'use client';

import { Component, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

// ═══════════════════════════════════════════════════════
//  Reusable Error Boundary (class component)
//  Wraps children and catches render errors.
// ═══════════════════════════════════════════════════════

export interface ErrorBoundaryProps {
  children: ReactNode;
  /** Optional custom fallback to render on error */
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    // Log to error reporting service
    console.error('[ErrorBoundary]', error, errorInfo);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, error: null });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      // Use custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default fallback card
      return (
        <Card className="mx-auto max-w-md">
          <CardContent className="flex flex-col items-center py-10 text-center">
            <div className="mb-4 inline-flex rounded-full bg-destructive/10 p-3">
              <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>
            <h2 className="mb-2 text-xl font-semibold">Something went wrong</h2>
            <p className="mb-6 max-w-sm text-sm text-muted-foreground">
              An unexpected error occurred. Please try again.
            </p>
            <Button onClick={this.handleReset} variant="outline">
              Try Again
            </Button>

            {/* Show error message in development */}
            {process.env.NODE_ENV === 'development' && this.state.error && (
              <pre className="mt-4 max-w-full overflow-auto rounded-lg bg-muted p-3 text-left text-xs text-muted-foreground">
                {this.state.error.message}
              </pre>
            )}
          </CardContent>
        </Card>
      );
    }

    return this.props.children;
  }
}
