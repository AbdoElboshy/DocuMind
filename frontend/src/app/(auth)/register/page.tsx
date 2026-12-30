'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, User, Check, CheckCircle, PartyPopper } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

// ── Schema ───────────────────────────────────────────

const registerSchema = z
  .object({
    firstName: z
      .string()
      .min(1, 'First name is required')
      .max(50, 'First name must be 50 characters or less'),
    lastName: z
      .string()
      .min(1, 'Last name is required')
      .max(50, 'Last name must be 50 characters or less'),
    email: z.string().email('Please enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Must contain an uppercase letter')
      .regex(/[a-z]/, 'Must contain a lowercase letter')
      .regex(/[0-9]/, 'Must contain a number')
      .regex(/[^A-Za-z0-9]/, 'Must contain a special character'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    agreeToTerms: z.literal(true, {
      errorMap: () => ({ message: 'You must agree to the Terms of Service' }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

// ── Password rules ───────────────────────────────────

const PASSWORD_RULES = [
  { label: '8+ characters', test: (v: string) => v.length >= 8 },
  { label: 'Uppercase letter', test: (v: string) => /[A-Z]/.test(v) },
  { label: 'Lowercase letter', test: (v: string) => /[a-z]/.test(v) },
  { label: 'Number', test: (v: string) => /[0-9]/.test(v) },
  { label: 'Special character', test: (v: string) => /[^A-Za-z0-9]/.test(v) },
] as const;

function getPasswordStrength(password: string): number {
  if (!password) return 0;
  return PASSWORD_RULES.filter((r) => r.test(password)).length;
}

const STRENGTH_CONFIG = [
  { label: '', color: 'bg-muted', textColor: 'text-muted-foreground' },
  { label: 'Very weak', color: 'bg-red-500', textColor: 'text-red-500' },
  { label: 'Weak', color: 'bg-orange-500', textColor: 'text-orange-500' },
  { label: 'Fair', color: 'bg-amber-500', textColor: 'text-amber-500' },
  { label: 'Good', color: 'bg-lime-500', textColor: 'text-lime-500' },
  { label: 'Strong', color: 'bg-emerald-500', textColor: 'text-emerald-500' },
] as const;

// ── Page ─────────────────────────────────────────────

export default function RegisterPage() {
  const router = useRouter();
  const registerUser = useAuthStore((s) => s.register);
  const isLoading = useAuthStore((s) => s.isLoading);

  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [success, setSuccess] = React.useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
      agreeToTerms: undefined as unknown as true,
    },
  });

  const watchPassword = watch('password', '');
  const strength = getPasswordStrength(watchPassword);
  const strengthInfo = STRENGTH_CONFIG[strength];

  async function onSubmit(data: RegisterFormValues) {
    try {
      await registerUser({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        password: data.password,
      });
      setSuccess(true);
    } catch {
      toast({
        title: 'Registration failed',
        description: 'Could not create your account. Please try again.',
        variant: 'destructive',
      });
    }
  }

  // ── Success State ──────────────────────────────────

  if (success) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="space-y-6 text-center"
      >
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          >
            <CheckCircle className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
          </motion.div>
        </div>

        <div className="space-y-2">
          <h1 className="flex items-center justify-center gap-2 text-2xl font-bold tracking-tight">
            Account created!
            <PartyPopper className="h-6 w-6 text-amber-500" />
          </h1>
          <p className="text-sm text-muted-foreground">
            Check your email to verify your account, then you&apos;re all set.
          </p>
        </div>

        <Button className="w-full" onClick={() => router.push('/login')}>
          Go to Login
        </Button>
      </motion.div>
    );
  }

  // ── Register Form ──────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Heading */}
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-bold tracking-tight">
          Create your account
        </h1>
        <p className="text-sm text-muted-foreground">
          Get started with DocuMind AI for free
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Name row */}
        <div className="grid grid-cols-2 gap-3">
          <Input
            {...register('firstName')}
            label="First name"
            placeholder="John"
            autoComplete="given-name"
            error={errors.firstName?.message}
            leftIcon={<User className="h-4 w-4" />}
          />
          <Input
            {...register('lastName')}
            label="Last name"
            placeholder="Doe"
            autoComplete="family-name"
            error={errors.lastName?.message}
          />
        </div>

        {/* Email */}
        <Input
          {...register('email')}
          type="email"
          label="Email"
          placeholder="you@example.com"
          autoComplete="email"
          error={errors.email?.message}
          leftIcon={<Mail className="h-4 w-4" />}
        />

        {/* Password */}
        <div className="space-y-2">
          <Input
            {...register('password')}
            type={showPassword ? 'text' : 'password'}
            label="Password"
            placeholder="••••••••"
            autoComplete="new-password"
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

          {/* Strength meter */}
          {watchPassword.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="space-y-2"
            >
              {/* Bar */}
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
                <span
                  className={cn(
                    'text-xs font-medium transition-colors',
                    strengthInfo.textColor
                  )}
                >
                  {strengthInfo.label}
                </span>
              </div>

              {/* Requirements checklist */}
              <ul className="grid grid-cols-2 gap-x-4 gap-y-1">
                {PASSWORD_RULES.map((rule) => {
                  const passed = rule.test(watchPassword);
                  return (
                    <li
                      key={rule.label}
                      className={cn(
                        'flex items-center gap-1.5 text-xs transition-colors',
                        passed
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-muted-foreground'
                      )}
                    >
                      <Check
                        className={cn(
                          'h-3 w-3 transition-all',
                          passed ? 'opacity-100 scale-100' : 'opacity-40 scale-75'
                        )}
                      />
                      {rule.label}
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          )}
        </div>

        {/* Confirm password */}
        <Input
          {...register('confirmPassword')}
          type={showConfirm ? 'text' : 'password'}
          label="Confirm password"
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
              {showConfirm ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          }
        />

        {/* Terms checkbox */}
        <div className="space-y-1">
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              {...register('agreeToTerms')}
              className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
            />
            <span className="text-muted-foreground">
              I agree to the{' '}
              <Link
                href="/terms"
                className="font-medium text-primary hover:underline"
                target="_blank"
              >
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link
                href="/privacy"
                className="font-medium text-primary hover:underline"
                target="_blank"
              >
                Privacy Policy
              </Link>
            </span>
          </label>
          {errors.agreeToTerms && (
            <p className="text-[0.8rem] font-medium text-destructive">
              {errors.agreeToTerms.message}
            </p>
          )}
        </div>

        {/* Submit */}
        <Button type="submit" className="w-full" isLoading={isLoading}>
          Create account
        </Button>
      </form>

      {/* Login link */}
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link
          href="/login"
          className="font-medium text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
