'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Loader2, Activity } from 'lucide-react';
import { apiClient } from '@/lib/api';

interface HealthData {
  status: string;
  uptime: number;
  timestamp: string;
  services: { database: string; redis: string };
}

/**
 * Live health check component that pings the backend API.
 * Displays connection status for all services.
 */
export function HealthStatus() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkHealth = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await apiClient.get<{ data: HealthData }>('/health');
        setHealth(res.data.data);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Connection failed';
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const StatusIcon = ({ healthy }: { healthy: boolean }) =>
    healthy ? (
      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
    ) : (
      <XCircle className="h-4 w-4 text-rose-500" />
    );

  return (
    <div className="rounded-xl border bg-card p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <Activity className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">System Status</h3>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-4">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          <span className="ml-2 text-sm text-muted-foreground">Checking services...</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          <XCircle className="h-4 w-4 shrink-0" />
          <span>Backend unreachable: {error}</span>
        </div>
      )}

      {health && !loading && (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
            <span className="text-sm font-medium">Overall</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                health.status === 'healthy'
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
              }`}
            >
              {health.status === 'healthy' ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <XCircle className="h-3 w-3" />
              )}
              {health.status}
            </span>
          </div>

          <div className="flex items-center justify-between px-3 py-1.5">
            <span className="text-sm text-muted-foreground">PostgreSQL</span>
            <StatusIcon healthy={health.services.database === 'healthy'} />
          </div>

          <div className="flex items-center justify-between px-3 py-1.5">
            <span className="text-sm text-muted-foreground">Redis</span>
            <StatusIcon healthy={health.services.redis === 'healthy'} />
          </div>

          <div className="border-t pt-3 text-center">
            <span className="font-mono text-xs text-muted-foreground">
              Uptime: {Math.floor(health.uptime)}s
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
