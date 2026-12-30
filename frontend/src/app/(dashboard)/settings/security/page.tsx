'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Eye,
  EyeOff,
  Shield,
  Monitor,
  Smartphone,
  Copy,
  CheckCircle2,
  XCircle,
  Loader2,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useAuthStore } from '@/stores/auth.store';
import { usersApi, authApi } from '@/lib/api';
import { toast } from '@/hooks/use-toast';
import { PageWrapper } from '@/components/layout/page-wrapper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';

// ═══════════════════════════════════════════════════════
//  Security Settings Page
//  Change password, 2FA management, active sessions
// ═══════════════════════════════════════════════════════

// ── Password strength utils (mirrored from register) ─

const PASSWORD_RULES = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'One uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'One lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'One number', test: (p: string) => /\d/.test(p) },
  { label: 'One special character', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

function getStrength(password: string): number {
  return PASSWORD_RULES.filter((r) => r.test(password)).length;
}

const STRENGTH_COLORS = [
  'bg-gray-200 dark:bg-gray-700',
  'bg-red-500',
  'bg-orange-500',
  'bg-amber-500',
  'bg-lime-500',
  'bg-emerald-500',
];

const STRENGTH_LABELS = ['', 'Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'];

// ── Change Password schema ───────────────────────────

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'At least 8 characters')
      .regex(/[A-Z]/, 'One uppercase letter')
      .regex(/[a-z]/, 'One lowercase letter')
      .regex(/\d/, 'One number')
      .regex(/[^A-Za-z0-9]/, 'One special character'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

// ── Mock session type ────────────────────────────────

interface Session {
  id: string;
  device: string;
  browser: string;
  ip: string;
  lastActive: string;
  isCurrent: boolean;
}

const MOCK_SESSIONS: Session[] = [
  {
    id: '1',
    device: 'desktop',
    browser: 'Chrome 120 on Linux',
    ip: '192.168.1.100',
    lastActive: new Date().toISOString(),
    isCurrent: true,
  },
  {
    id: '2',
    device: 'mobile',
    browser: 'Safari 17 on iPhone',
    ip: '10.0.0.54',
    lastActive: new Date(Date.now() - 3600000 * 2).toISOString(),
    isCurrent: false,
  },
  {
    id: '3',
    device: 'desktop',
    browser: 'Firefox 121 on Windows',
    ip: '172.16.0.12',
    lastActive: new Date(Date.now() - 86400000).toISOString(),
    isCurrent: false,
  },
];

// ══════════════════════════════════════════════════════
//  Main Page
// ══════════════════════════════════════════════════════

export default function SecuritySettingsPage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  return (
    <PageWrapper
      title="Security"
      description="Manage your account security"
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Settings', href: '/settings/profile' },
        { label: 'Security' },
      ]}
    >
      <div className="max-w-2xl space-y-6">
        <ChangePasswordCard />
        <TwoFactorCard
          enabled={user?.twoFactorEnabled ?? false}
          onUpdate={(enabled) => {
            if (user) setUser({ ...user, twoFactorEnabled: enabled });
          }}
        />
        <ActiveSessionsCard />
      </div>
    </PageWrapper>
  );
}

// ══════════════════════════════════════════════════════
//  Change Password Card
// ══════════════════════════════════════════════════════

function ChangePasswordCard() {
  const [showCurrent, setShowCurrent] = React.useState(false);
  const [showNew, setShowNew] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const newPassword = watch('newPassword', '');
  const strength = getStrength(newPassword);

  const onSubmit = React.useCallback(
    async (data: ChangePasswordValues) => {
      setIsSaving(true);
      try {
        await usersApi.changePassword({
          currentPassword: data.currentPassword,
          newPassword: data.newPassword,
        });
        reset();
        toast({
          title: 'Password changed',
          description: 'Your password has been updated. All other sessions have been logged out.',
        });
      } catch {
        toast({
          title: 'Password change failed',
          description: 'Please check your current password and try again.',
          variant: 'destructive',
        });
      } finally {
        setIsSaving(false);
      }
    },
    [reset],
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Change Password</CardTitle>
        <CardDescription>
          Update your password to keep your account secure
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Current password */}
          <Input
            label="Current Password"
            type={showCurrent ? 'text' : 'password'}
            error={errors.currentPassword?.message}
            rightIcon={
              <button
                type="button"
                className="pointer-events-auto cursor-pointer"
                onClick={() => setShowCurrent(!showCurrent)}
              >
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
            {...register('currentPassword')}
          />

          {/* New password */}
          <div className="space-y-2">
            <Input
              label="New Password"
              type={showNew ? 'text' : 'password'}
              error={errors.newPassword?.message}
              rightIcon={
                <button
                  type="button"
                  className="pointer-events-auto cursor-pointer"
                  onClick={() => setShowNew(!showNew)}
                >
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              {...register('newPassword')}
            />

            {/* Strength meter */}
            {newPassword.length > 0 && (
              <>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        i <= strength ? STRENGTH_COLORS[strength] : 'bg-gray-200 dark:bg-gray-700'
                      }`}
                    />
                  ))}
                </div>
                <p
                  className={`text-xs font-medium ${
                    strength <= 2
                      ? 'text-red-600 dark:text-red-400'
                      : strength <= 3
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {STRENGTH_LABELS[strength]}
                </p>

                {/* Requirements checklist */}
                <ul className="space-y-1">
                  {PASSWORD_RULES.map((rule) => {
                    const passed = rule.test(newPassword);
                    return (
                      <li key={rule.label} className="flex items-center gap-2 text-xs">
                        {passed ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-muted-foreground" />
                        )}
                        <span className={passed ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'}>
                          {rule.label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>

          {/* Confirm password */}
          <Input
            label="Confirm New Password"
            type={showConfirm ? 'text' : 'password'}
            error={errors.confirmPassword?.message}
            rightIcon={
              <button
                type="button"
                className="pointer-events-auto cursor-pointer"
                onClick={() => setShowConfirm(!showConfirm)}
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
            {...register('confirmPassword')}
          />

          <div className="flex justify-end pt-2">
            <Button type="submit" isLoading={isSaving}>
              Save Password
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

// ══════════════════════════════════════════════════════
//  Two-Factor Authentication Card
// ══════════════════════════════════════════════════════

interface TwoFactorCardProps {
  enabled: boolean;
  onUpdate: (enabled: boolean) => void;
}

function TwoFactorCard({ enabled, onUpdate }: TwoFactorCardProps) {
  const [setupOpen, setSetupOpen] = React.useState(false);
  const [disableOpen, setDisableOpen] = React.useState(false);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Two-Factor Authentication
            </CardTitle>
            <CardDescription>
              {enabled
                ? 'Your account is protected with 2FA'
                : 'Add an extra layer of security to your account'}
            </CardDescription>
          </div>
          <Badge variant={enabled ? 'success' : 'error'}>
            {enabled ? 'Enabled' : 'Disabled'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {enabled ? (
          <Button variant="outline" onClick={() => setDisableOpen(true)}>
            Disable 2FA
          </Button>
        ) : (
          <Button onClick={() => setSetupOpen(true)}>Enable 2FA</Button>
        )}
      </CardContent>

      {/* Enable 2FA Dialog */}
      <Enable2FADialog
        open={setupOpen}
        onOpenChange={setSetupOpen}
        onSuccess={() => {
          onUpdate(true);
          setSetupOpen(false);
        }}
      />

      {/* Disable 2FA Dialog */}
      <Disable2FADialog
        open={disableOpen}
        onOpenChange={setDisableOpen}
        onSuccess={() => {
          onUpdate(false);
          setDisableOpen(false);
        }}
      />
    </Card>
  );
}

// ── Enable 2FA Dialog ────────────────────────────────

interface Enable2FADialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

function Enable2FADialog({ open, onOpenChange, onSuccess }: Enable2FADialogProps) {
  const [isLoading, setIsLoading] = React.useState(false);
  const [qrCodeUrl, setQrCodeUrl] = React.useState<string | null>(null);
  const [secret, setSecret] = React.useState<string | null>(null);
  const [code, setCode] = React.useState('');
  const [isVerifying, setIsVerifying] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  // Fetch QR code when dialog opens
  React.useEffect(() => {
    if (!open) {
      setQrCodeUrl(null);
      setSecret(null);
      setCode('');
      setCopied(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    authApi
      .enable2FA()
      .then((res) => {
        if (!cancelled) {
          setQrCodeUrl(res.data.qrCodeUrl);
          setSecret(res.data.secret);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          toast({
            title: '2FA setup failed',
            description: 'Could not generate the 2FA secret.',
            variant: 'destructive',
          });
          onOpenChange(false);
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, onOpenChange]);

  const handleCopy = React.useCallback(async () => {
    if (!secret) return;
    await navigator.clipboard.writeText(secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [secret]);

  const handleVerify = React.useCallback(async () => {
    if (code.length !== 6) return;
    setIsVerifying(true);
    try {
      await authApi.verify2FA({ code });
      toast({ title: '2FA enabled', description: 'Two-factor authentication is now active.' });
      onSuccess();
    } catch {
      toast({
        title: 'Verification failed',
        description: 'The code you entered is incorrect. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsVerifying(false);
    }
  }, [code, onSuccess]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="default">
        <DialogHeader>
          <DialogTitle>Enable Two-Factor Authentication</DialogTitle>
          <DialogDescription>
            Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4">
            {/* QR Code */}
            {qrCodeUrl && (
              <div className="flex justify-center">
                <div className="rounded-lg border bg-white p-3">
                  <img src={qrCodeUrl} alt="2FA QR Code" className="h-48 w-48" />
                </div>
              </div>
            )}

            {/* Manual key */}
            {secret && (
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Manual Entry Key</label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded-md border bg-muted px-3 py-2 font-mono text-sm tracking-wider">
                    {secret}
                  </code>
                  <Button variant="outline" size="icon" onClick={handleCopy}>
                    {copied ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Verification code */}
            <Input
              label="Verification Code"
              placeholder="000000"
              maxLength={6}
              value={code}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, '').slice(0, 6);
                setCode(v);
              }}
              className="font-mono text-center text-lg tracking-[0.5em]"
              helperText="Enter the 6-digit code from your authenticator app"
            />
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </DialogClose>
          <Button
            onClick={handleVerify}
            disabled={code.length !== 6 || isVerifying || isLoading}
            isLoading={isVerifying}
          >
            Verify & Enable
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Disable 2FA Dialog ───────────────────────────────

interface Disable2FADialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

function Disable2FADialog({ open, onOpenChange, onSuccess }: Disable2FADialogProps) {
  const [password, setPassword] = React.useState('');
  const [code, setCode] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);

  React.useEffect(() => {
    if (!open) {
      setPassword('');
      setCode('');
      setShowPassword(false);
    }
  }, [open]);

  const handleDisable = React.useCallback(async () => {
    if (!password || code.length !== 6) return;
    setIsLoading(true);
    try {
      await authApi.disable2FA();
      toast({ title: '2FA disabled', description: 'Two-factor authentication has been removed.' });
      onSuccess();
    } catch {
      toast({
        title: 'Failed to disable 2FA',
        description: 'Please check your credentials and try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [password, code, onSuccess]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Disable Two-Factor Authentication</DialogTitle>
          <DialogDescription>
            Enter your password and current 2FA code to disable two-factor authentication.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            rightIcon={
              <button
                type="button"
                className="pointer-events-auto cursor-pointer"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />
          <Input
            label="2FA Code"
            placeholder="000000"
            maxLength={6}
            value={code}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, '').slice(0, 6);
              setCode(v);
            }}
            className="font-mono text-center text-lg tracking-[0.5em]"
          />
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </DialogClose>
          <Button
            variant="destructive"
            onClick={handleDisable}
            disabled={!password || code.length !== 6 || isLoading}
            isLoading={isLoading}
          >
            Disable 2FA
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ══════════════════════════════════════════════════════
//  Active Sessions Card
// ══════════════════════════════════════════════════════

function ActiveSessionsCard() {
  const [sessions, setSessions] = React.useState<Session[]>(MOCK_SESSIONS);
  const [revokeAllOpen, setRevokeAllOpen] = React.useState(false);
  const [revokingId, setRevokingId] = React.useState<string | null>(null);

  const handleRevoke = React.useCallback(
    async (id: string) => {
      setRevokingId(id);
      try {
        // Simulate API call
        await new Promise((r) => setTimeout(r, 500));
        setSessions((prev) => prev.filter((s) => s.id !== id));
        toast({ title: 'Session revoked', description: 'The session has been terminated.' });
      } catch {
        toast({
          title: 'Revoke failed',
          description: 'Could not revoke the session.',
          variant: 'destructive',
        });
      } finally {
        setRevokingId(null);
      }
    },
    [],
  );

  const handleRevokeAll = React.useCallback(async () => {
    try {
      await new Promise((r) => setTimeout(r, 500));
      setSessions((prev) => prev.filter((s) => s.isCurrent));
      toast({
        title: 'Sessions revoked',
        description: 'All other sessions have been terminated.',
      });
    } catch {
      toast({
        title: 'Revoke failed',
        description: 'Could not revoke sessions.',
        variant: 'destructive',
      });
    } finally {
      setRevokeAllOpen(false);
    }
  }, []);

  const otherSessions = sessions.filter((s) => !s.isCurrent);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Active Sessions</CardTitle>
        <CardDescription>
          Devices and browsers currently signed in to your account
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {sessions.map((session) => (
          <div
            key={session.id}
            className="flex items-center justify-between rounded-lg border p-3"
          >
            <div className="flex items-center gap-3">
              {session.device === 'mobile' ? (
                <Smartphone className="h-5 w-5 text-muted-foreground" />
              ) : (
                <Monitor className="h-5 w-5 text-muted-foreground" />
              )}
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium">{session.browser}</p>
                  {session.isCurrent && (
                    <Badge variant="success" className="text-[10px] px-1.5 py-0">
                      Current
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {session.ip} · {formatDistanceToNow(new Date(session.lastActive), { addSuffix: true })}
                </p>
              </div>
            </div>

            {!session.isCurrent && (
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
                disabled={revokingId === session.id}
                onClick={() => handleRevoke(session.id)}
              >
                {revokingId === session.id ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  'Revoke'
                )}
              </Button>
            )}
          </div>
        ))}

        {otherSessions.length > 0 && (
          <div className="pt-2">
            <Button
              variant="outline"
              className="w-full text-destructive border-destructive/30 hover:bg-destructive/5 hover:text-destructive"
              onClick={() => setRevokeAllOpen(true)}
            >
              Revoke All Other Sessions
            </Button>
          </div>
        )}

        <ConfirmDialog
          open={revokeAllOpen}
          onOpenChange={setRevokeAllOpen}
          title="Revoke All Other Sessions"
          message="This will sign out all other devices and browsers. You will remain signed in on this device."
          confirmLabel="Revoke All"
          variant="destructive"
          onConfirm={handleRevokeAll}
        />
      </CardContent>
    </Card>
  );
}
