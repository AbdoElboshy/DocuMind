'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, Lock, Eye, EyeOff, Github } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SimpleTooltip } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

// ── Schema ───────────────────────────────────────────

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

// ── Page ─────────────────────────────────────────────

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const verify2FALogin = useAuthStore((s) => s.verify2FALogin);
  const isLoading = useAuthStore((s) => s.isLoading);
  const requiresTwoFactor = useAuthStore((s) => s.requiresTwoFactor);

  const [showPassword, setShowPassword] = React.useState(false);
  const [twoFactorCode, setTwoFactorCode] = React.useState('');
  const twoFactorInputRef = React.useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  // Auto-focus 2FA input when shown
  React.useEffect(() => {
    if (requiresTwoFactor && twoFactorInputRef.current) {
      twoFactorInputRef.current.focus();
    }
  }, [requiresTwoFactor]);

  // Auto-submit 2FA when 6 digits entered
  React.useEffect(() => {
    if (twoFactorCode.length === 6) {
      handle2FASubmit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [twoFactorCode]);

  async function onSubmit(data: LoginFormValues) {
    try {
      const result = await login(data);
      if (result && !result.requiresTwoFactor) {
        toast({
          title: 'Welcome back!',
          description: 'You have been signed in successfully.',
          variant: 'success',
        });
        router.push('/documents');
      }
    } catch {
      toast({
        title: 'Login failed',
        description: 'Invalid email or password. Please try again.',
        variant: 'destructive',
      });
    }
  }

  async function handle2FASubmit() {
    try {
      await verify2FALogin(twoFactorCode);
      toast({
        title: 'Welcome back!',
        description: 'Two-factor authentication verified.',
        variant: 'success',
      });
      router.push('/documents');
    } catch {
      toast({
        title: 'Verification failed',
        description: 'Invalid code. Please try again.',
        variant: 'destructive',
      });
      setTwoFactorCode('');
    }
  }

  // ── 2FA Code Entry ─────────────────────────────────

  if (requiresTwoFactor) {
    return (
      <div className="space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold tracking-tight">
            Two-Factor Authentication
          </h1>
          <p className="text-sm text-muted-foreground">
            Enter the 6-digit code from your authenticator app
          </p>
        </div>

        <div className="space-y-4">
          <Input
            ref={twoFactorInputRef}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            maxLength={6}
            value={twoFactorCode}
            onChange={(e) => {
              const value = e.target.value.replace(/\D/g, '');
              setTwoFactorCode(value);
            }}
            className="text-center text-2xl tracking-[0.5em] font-mono"
          />

          <Button
            className="w-full"
            onClick={handle2FASubmit}
            isLoading={isLoading}
            disabled={twoFactorCode.length !== 6}
          >
            Verify Code
          </Button>

          <Button
            variant="ghost"
            className="w-full"
            onClick={() => {
              useAuthStore.setState({
                requiresTwoFactor: false,
                tempToken: null,
              });
              setTwoFactorCode('');
            }}
          >
            ← Back to login
          </Button>
        </div>
      </div>
    );
  }

  // ── Login Form ─────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Heading */}
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
        <p className="text-sm text-muted-foreground">
          Sign in to your account to continue
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          {...register('email')}
          type="email"
          label="Email"
          placeholder="you@example.com"
          autoComplete="email"
          error={errors.email?.message}
          leftIcon={<Mail className="h-4 w-4" />}
        />

        <div className="space-y-1.5">
          <Input
            {...register('password')}
            type={showPassword ? 'text' : 'password'}
            label="Password"
            placeholder="••••••••"
            autoComplete="current-password"
            error={errors.password?.message}
            leftIcon={<Lock className="h-4 w-4" />}
            rightIcon={
              <button
                type="button"
                className="pointer-events-auto cursor-pointer text-muted-foreground hover:text-foreground transition-colors"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            }
          />
        </div>

        {/* Remember me + Forgot password */}
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-input accent-primary"
            />
            Remember me
          </label>
          <Link
            href="/forgot-password"
            className="text-sm text-primary hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" className="w-full" isLoading={isLoading}>
          Sign in
        </Button>
      </form>

      {/* Divider */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">
            Or continue with
          </span>
        </div>
      </div>

      {/* Social buttons */}
      <div className="grid grid-cols-2 gap-3">
        <SimpleTooltip content="Coming soon">
          <Button variant="outline" className="w-full" disabled>
            <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            Google
          </Button>
        </SimpleTooltip>
        <SimpleTooltip content="Coming soon">
          <Button variant="outline" className="w-full" disabled>
            <Github className="mr-2 h-4 w-4" />
            GitHub
          </Button>
        </SimpleTooltip>
      </div>

      {/* Register link */}
      <p className="text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{' '}
        <Link
          href="/register"
          className="font-medium text-primary hover:underline"
        >
          Create one
        </Link>
      </p>
    </div>
  );
}
