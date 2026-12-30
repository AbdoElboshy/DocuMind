'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import {
  Lock,
  Mail,
  KeyRound,
  Eye,
  EyeOff,
  Check,
  CheckCircle,
  ArrowLeft,
  Loader2,
} from 'lucide-react';
import { authApi } from '@/lib/api';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

// ── Schema ───────────────────────────────────────────

const schema = z
  .object({
    email: z.string().email('Enter a valid email'),
    code: z
      .string()
      .length(6, 'Code must be 6 digits')
      .regex(/^\d{6}$/, 'Code must be 6 digits'),
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Must contain an uppercase letter')
      .regex(/[a-z]/, 'Must contain a lowercase letter')
      .regex(/[0-9]/, 'Must contain a number')
      .regex(/[^A-Za-z0-9]/, 'Must contain a special character'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type FormValues = z.infer<typeof schema>;

// ── Password strength ────────────────────────────────

const PASSWORD_RULES = [
  { label: '8+ characters', test: (v: string) => v.length >= 8 },
  { label: 'Uppercase letter', test: (v: string) => /[A-Z]/.test(v) },
  { label: 'Lowercase letter', test: (v: string) => /[a-z]/.test(v) },
  { label: 'Number', test: (v: string) => /[0-9]/.test(v) },
  { label: 'Special character', test: (v: string) => /[^A-Za-z0-9]/.test(v) },
] as const;

function getStrength(p: string) {
  return PASSWORD_RULES.filter((r) => r.test(p)).length;
}

const STRENGTH_CONFIG = [
  { label: '', color: 'bg-muted', textColor: 'text-muted-foreground' },
  { label: 'Very weak', color: 'bg-red-500', textColor: 'text-red-500' },
  { label: 'Weak', color: 'bg-orange-500', textColor: 'text-orange-500' },
  { label: 'Fair', color: 'bg-amber-500', textColor: 'text-amber-500' },
  { label: 'Good', color: 'bg-lime-500', textColor: 'text-lime-500' },
  { label: 'Strong', color: 'bg-emerald-500', textColor: 'text-emerald-500' },
] as const;

// ── Page Wrapper (Suspense for useSearchParams) ──────

export default function ResetPasswordPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <ResetPasswordContent />
    </React.Suspense>
  );
}

// ── Inner content ────────────────────────────────────

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isLoading, setIsLoading] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [isSuccess, setIsSuccess] = React.useState(false);
  const [countdown, setCountdown] = React.useState(3);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: searchParams.get('email') ?? '',
      code: searchParams.get('code') ?? '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const watchPassword = watch('newPassword', '');
  const strength = getStrength(watchPassword);
  const strengthInfo = STRENGTH_CONFIG[strength];

  // Countdown redirect after success
  React.useEffect(() => {
    if (!isSuccess) return;
    if (countdown <= 0) { router.push('/login'); return; }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [isSuccess, countdown, router]);

  async function onSubmit(data: FormValues) {
    setIsLoading(true);
    try {
      await authApi.resetPasswordWithCode({
        email: data.email,
        code: data.code,
        newPassword: data.newPassword,
      });
      setIsSuccess(true);
    } catch {
      toast({
        title: 'Reset failed',
        description: 'The code is invalid or has expired. Please request a new one.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }

  // ── Success State ──────────────────────────────────

  if (isSuccess) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="space-y-6 text-center"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.15, type: 'spring', stiffness: 200 }}
          >
            <CheckCircle className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
          </motion.div>
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Password reset!</h1>
          <p className="text-sm text-muted-foreground">
            Redirecting to login in {countdown} second{countdown !== 1 && 's'}…
          </p>
        </div>
        <Link href="/login">
          <Button variant="outline" className="w-full gap-2">
            <ArrowLeft className="h-4 w-4" />
            Go to login now
          </Button>
        </Link>
      </motion.div>
    );
  }

  // ── Form ───────────────────────────────────────────

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Reset your password</h1>
        <p className="text-sm text-muted-foreground">
          Enter the 6-digit code we emailed you, then choose a new password.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Email */}
        <Input
          {...register('email')}
          type="email"
          label="Email address"
          placeholder="you@example.com"
          autoComplete="email"
          error={errors.email?.message}
          leftIcon={<Mail className="h-4 w-4" />}
        />

        {/* Code */}
        <Input
          {...register('code')}
          type="text"
          inputMode="numeric"
          label="6-digit reset code"
          placeholder="123456"
          maxLength={6}
          autoComplete="one-time-code"
          error={errors.code?.message}
          leftIcon={<KeyRound className="h-4 w-4" />}
        />

        {/* New Password */}
        <div className="space-y-2">
          <Input
            {...register('newPassword')}
            type={showPassword ? 'text' : 'password'}
            label="New password"
            placeholder="••••••••"
            autoComplete="new-password"
            error={errors.newPassword?.message}
            leftIcon={<Lock className="h-4 w-4" />}
            rightIcon={
              <button
                type="button"
                className="pointer-events-auto cursor-pointer text-muted-foreground hover:text-foreground transition-colors"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />

          {watchPassword.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="space-y-2"
            >
              <div className="flex items-center gap-2">
                <div className="flex flex-1 gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div
                      key={i}
                      className={cn(
                        'h-1.5 flex-1 rounded-full transition-colors duration-300',
                        i < strength ? strengthInfo.color : 'bg-muted'
                      )}
                    />
                  ))}
                </div>
                <span className={cn('text-xs font-medium transition-colors', strengthInfo.textColor)}>
                  {strengthInfo.label}
                </span>
              </div>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-1">
                {PASSWORD_RULES.map((rule) => {
                  const passed = rule.test(watchPassword);
                  return (
                    <li
                      key={rule.label}
                      className={cn(
                        'flex items-center gap-1.5 text-xs transition-colors',
                        passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'
                      )}
                    >
                      <Check
                        className={cn('h-3 w-3 transition-all', passed ? 'opacity-100 scale-100' : 'opacity-40 scale-75')}
                      />
                      {rule.label}
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          )}
        </div>

        {/* Confirm Password */}
        <Input
          {...register('confirmPassword')}
          type={showConfirm ? 'text' : 'password'}
          label="Confirm new password"
          placeholder="••••••••"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          leftIcon={<Lock className="h-4 w-4" />}
          rightIcon={
            <button
              type="button"
              className="pointer-events-auto cursor-pointer text-muted-foreground hover:text-foreground transition-colors"
              onClick={() => setShowConfirm(!showConfirm)}
              tabIndex={-1}
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        <Button type="submit" className="w-full" isLoading={isLoading}>
          Reset password
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Didn&apos;t receive a code?{' '}
        <Link href="/forgot-password" className="font-medium text-primary hover:underline">
          Request again
        </Link>
        {' · '}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Back to login
        </Link>
      </p>
    </div>
  );
}
