'use client';

import * as React from 'react';
import Link from 'next/link';
import { adminApi } from '@/lib/api';
import type { SystemStats } from '@/types/admin.types';
import { Users, FileText, BookOpen, Brain, ShieldCheck, UserX, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

// ── Stat Card ────────────────────────────────────────

function StatCard({
  title,
  value,
  icon: Icon,
  description,
}: {
  title: string;
  value: number | string;
  icon: React.ElementType;
  description?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-bold">{value}</p>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}

// ── Admin Dashboard ──────────────────────────────────

export default function AdminPage() {
  const [stats, setStats] = React.useState<SystemStats | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    adminApi
      .getStats()
      .then((res) => setStats(res.data ?? null))
      .catch(() => setError('Failed to load stats'))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex h-64 items-center justify-center text-muted-foreground">
        {error ?? 'No data available'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            System overview and management
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/users">Manage Users</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/smtp">SMTP Settings</Link>
          </Button>
        </div>
      </div>

      {/* User Stats */}
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Users
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard title="Total Users" value={stats.users.total} icon={Users} />
          <StatCard title="Active" value={stats.users.active} icon={Users} />
          <StatCard title="Suspended" value={stats.users.suspended} icon={UserX} />
          <StatCard title="Admins" value={stats.users.admins} icon={ShieldCheck} />
          <StatCard
            title="New This Month"
            value={stats.users.newThisMonth}
            icon={Users}
          />
        </div>
      </div>

      {/* Content Stats */}
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Content
        </h2>
        <div className="grid grid-cols-3 gap-4">
          <StatCard title="Documents" value={stats.content.documents} icon={FileText} />
          <StatCard title="Summaries" value={stats.content.summaries} icon={BookOpen} />
          <StatCard title="Quizzes" value={stats.content.quizzes} icon={Brain} />
        </div>
      </div>
    </div>
  );
}
