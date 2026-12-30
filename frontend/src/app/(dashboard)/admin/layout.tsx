'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/auth.store';
import { Loader2, ShieldOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuthStore();
  const router = useRouter();

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-4 text-center">
        <ShieldOff className="h-12 w-12 text-muted-foreground" />
        <div>
          <p className="text-lg font-semibold">Access Denied</p>
          <p className="text-sm text-muted-foreground">
            You do not have permission to view this area.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/documents">Go back</Link>
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}
