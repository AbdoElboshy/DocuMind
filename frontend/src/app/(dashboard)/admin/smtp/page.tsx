'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { adminApi } from '@/lib/api';
import { toast } from '@/hooks/use-toast';
import { useAuthStore } from '@/stores/auth.store';
import { Loader2, Mail, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';

// ── Schema ───────────────────────────────────────────

const smtpSchema = z.object({
  host: z.string().min(1, 'Host is required'),
  port: z.coerce.number().int().min(1).max(65535),
  secure: z.boolean(),
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
  fromName: z.string().min(1, 'From name is required'),
  fromEmail: z.string().email('Invalid email'),
});

type SmtpFormValues = z.infer<typeof smtpSchema>;

// ── Page ─────────────────────────────────────────────

export default function AdminSmtpPage() {
  const { user } = useAuthStore();
  const isSuperAdmin = user?.isSuperAdmin;

  const [isLoadingData, setIsLoadingData] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);
  const [isTesting, setIsTesting] = React.useState(false);
  const [testResult, setTestResult] = React.useState<{ success: boolean; message: string } | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<SmtpFormValues>({
    resolver: zodResolver(smtpSchema),
    defaultValues: {
      port: 587,
      secure: false,
    },
  });

  const secureValue = watch('secure');

  // Load existing settings
  React.useEffect(() => {
    adminApi
      .getSmtpSettings()
      .then((res) => {
        if (res.data) {
          reset({
            host: res.data.host,
            port: res.data.port,
            secure: res.data.secure,
            username: res.data.username,
            password: '',      // never pre-fill password
            fromName: res.data.fromName,
            fromEmail: res.data.fromEmail,
          });
        }
      })
      .catch(() => {/* no settings yet — use defaults */})
      .finally(() => setIsLoadingData(false));
  }, [reset]);

  async function onSubmit(data: SmtpFormValues) {
    if (!isSuperAdmin) {
      toast({ title: 'Permission denied', description: 'Only super-admins can change SMTP settings.', variant: 'destructive' });
      return;
    }
    setIsSaving(true);
    try {
      await adminApi.saveSmtpSettings(data);
      toast({ title: 'SMTP settings saved' });
      setTestResult(null);
    } catch {
      toast({ title: 'Failed to save settings', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleTest() {
    if (!isSuperAdmin) return;
    const values = watch();
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await adminApi.testSmtpConnection(values);
      const result = res.data ?? { success: false, message: 'Unknown result' };
      setTestResult(result);
      toast({
        title: result.success ? 'Connection successful' : 'Connection failed',
        description: result.message,
        variant: result.success ? 'default' : 'destructive',
      });
    } catch {
      setTestResult({ success: false, message: 'Connection failed' });
      toast({ title: 'SMTP test failed', variant: 'destructive' });
    } finally {
      setIsTesting(false);
    }
  }

  if (isLoadingData) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">SMTP Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure outgoing email for password reset and verification.
          {!isSuperAdmin && (
            <span className="ml-2 text-amber-600 dark:text-amber-400">(Read-only — super-admin required)</span>
          )}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Email Server Configuration
          </CardTitle>
          <CardDescription>
            Settings are stored encrypted in the database.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                {...register('host')}
                label="SMTP Host"
                placeholder="smtp.example.com"
                error={errors.host?.message}
                disabled={!isSuperAdmin}
              />
              <Input
                {...register('port')}
                type="number"
                label="Port"
                placeholder="587"
                error={errors.port?.message}
                disabled={!isSuperAdmin}
              />
            </div>

            <div className="flex items-center gap-3">
              <Switch
                id="secure"
                checked={secureValue}
                onCheckedChange={(v) => setValue('secure', v)}
                disabled={!isSuperAdmin}
              />
              <label htmlFor="secure" className="text-sm font-medium cursor-pointer">Use SSL/TLS (port 465)</label>
            </div>

            <Input
              {...register('username')}
              label="Username / Email"
              placeholder="noreply@example.com"
              error={errors.username?.message}
              disabled={!isSuperAdmin}
            />

            <Input
              {...register('password')}
              type="password"
              label="Password"
              placeholder="Leave blank to keep existing password"
              error={errors.password?.message}
              disabled={!isSuperAdmin}
            />

            <div className="grid grid-cols-2 gap-4">
              <Input
                {...register('fromName')}
                label="From Name"
                placeholder="DocuMind AI"
                error={errors.fromName?.message}
                disabled={!isSuperAdmin}
              />
              <Input
                {...register('fromEmail')}
                label="From Email"
                placeholder="noreply@example.com"
                error={errors.fromEmail?.message}
                disabled={!isSuperAdmin}
              />
            </div>

            {/* Test result */}
            {testResult && (
              <div className={`flex items-center gap-2 rounded-md p-3 text-sm ${testResult.success ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400' : 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-400'}`}>
                {testResult.success
                  ? <CheckCircle2 className="h-4 w-4 shrink-0" />
                  : <XCircle className="h-4 w-4 shrink-0" />
                }
                {testResult.message}
              </div>
            )}

            {isSuperAdmin && (
              <div className="flex gap-3 pt-2">
                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save settings
                </Button>
                <Button type="button" variant="outline" onClick={handleTest} disabled={isTesting}>
                  {isTesting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
                  Test connection
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
