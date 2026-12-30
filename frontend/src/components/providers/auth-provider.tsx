'use client';

import { useEffect, type ReactNode } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import { Skeleton } from '@/components/ui/skeleton';

// ── Full-screen loading skeleton ─────────────────────

function AuthLoadingSkeleton() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-6">
        {/* Logo placeholder */}
        <Skeleton variant="circle" className="h-16 w-16" />
        {/* Title placeholder */}
        <div className="space-y-2">
          <Skeleton variant="line" className="h-4 w-48" />
          <Skeleton variant="line" className="h-3 w-32 mx-auto" />
        </div>
        {/* Loading bar */}
        <div className="h-1 w-48 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-1/3 animate-indeterminate rounded-full bg-primary" />
        </div>
      </div>
    </div>
  );
}

// ── Auth Provider ────────────────────────────────────

export interface AuthProviderProps {
  children: ReactNode;
}

/**
 * Checks authentication on mount. While loading, displays a
 * full-screen skeleton. Once complete, renders children.
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const isLoading = useAuthStore((s) => s.isLoading);
  const checkAuth = useAuthStore((s) => s.checkAuth);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      if (mounted) {
        await checkAuth();
      }
    };

    init();

    return () => {
      mounted = false;
    };
  }, [checkAuth]);

  // Show loading skeleton only on the initial auth check
  // (isLoading is true and user hasn't been determined yet)
  if (isLoading && !isAuthenticated) {
    return <AuthLoadingSkeleton />;
  }

  return <>{children}</>;
}
