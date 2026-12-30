'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Camera, Loader2, Save } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { usersApi } from '@/lib/api';
import { toast } from '@/hooks/use-toast';
import { PageWrapper } from '@/components/layout/page-wrapper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Avatar,
  AvatarImage,
  AvatarFallback,
  getInitials,
} from '@/components/ui/avatar';

// ═══════════════════════════════════════════════════════
//  Profile Settings Page
//  Avatar section + profile form
// ═══════════════════════════════════════════════════════

const MAX_AVATAR_SIZE = 2 * 1024 * 1024; // 2MB

const profileSchema = z.object({
  firstName: z
    .string()
    .min(1, 'First name is required')
    .max(50, 'Max 50 characters'),
  lastName: z
    .string()
    .min(1, 'Last name is required')
    .max(50, 'Max 50 characters'),
  email: z.string().email(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function ProfileSettingsPage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      email: user?.email ?? '',
    },
  });

  // Reset form when user data loads
  React.useEffect(() => {
    if (user) {
      reset({
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
      });
    }
  }, [user, reset]);

  // ── Avatar handling ────────────────────────────────

  const handleAvatarChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        toast({
          title: 'Invalid file type',
          description: 'Please select an image file.',
          variant: 'destructive',
        });
        return;
      }

      if (file.size > MAX_AVATAR_SIZE) {
        toast({
          title: 'File too large',
          description: 'Avatar image must be under 2MB.',
          variant: 'destructive',
        });
        return;
      }

      const reader = new FileReader();
      reader.onload = (ev) => {
        setAvatarPreview(ev.target?.result as string);
      };
      reader.readAsDataURL(file);
    },
    [],
  );

  // ── Submit handler ─────────────────────────────────

  const onSubmit = React.useCallback(
    async (data: ProfileFormValues) => {
      setIsSaving(true);
      try {
        const res = await usersApi.updateProfile({
          firstName: data.firstName,
          lastName: data.lastName,
        });
        setUser(res.data);
        reset({
          firstName: res.data.firstName,
          lastName: res.data.lastName,
          email: res.data.email,
        });
        setAvatarPreview(null);
        toast({
          title: 'Profile updated',
          description: 'Your profile information has been saved.',
        });
      } catch {
        toast({
          title: 'Update failed',
          description: 'Could not update your profile. Please try again.',
          variant: 'destructive',
        });
      } finally {
        setIsSaving(false);
      }
    },
    [reset, setUser],
  );

  const displayName = user
    ? `${user.firstName} ${user.lastName}`
    : '';

  const currentAvatar = avatarPreview ?? user?.avatarUrl ?? null;

  const isFormDirty = isDirty || !!avatarPreview;

  return (
    <PageWrapper
      title="Profile"
      description="Manage your personal information"
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Settings', href: '/settings/profile' },
        { label: 'Profile' },
      ]}
    >
      <div className="max-w-2xl space-y-6">
        {/* ── Avatar Section ────────────────────── */}
        <Card>
          <CardHeader>
            <CardTitle>Avatar</CardTitle>
            <CardDescription>
              Your profile picture visible across the platform
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6">
              <div className="relative">
                <Avatar size="xl">
                  {currentAvatar ? (
                    <AvatarImage src={currentAvatar} alt={displayName} />
                  ) : null}
                  <AvatarFallback>
                    {displayName ? getInitials(displayName) : '?'}
                  </AvatarFallback>
                </Avatar>
                {/* Camera overlay */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
                >
                  <Camera className="h-4 w-4" />
                </button>
              </div>
              <div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Change Avatar
                </Button>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  JPG, PNG or WebP. Max 2MB.
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </div>
          </CardContent>
        </Card>

        {/* ── Profile Form ──────────────────────── */}
        <Card>
          <CardHeader>
            <CardTitle>Profile Information</CardTitle>
            <CardDescription>
              Update your name and personal details
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="First Name"
                  placeholder="John"
                  error={errors.firstName?.message}
                  {...register('firstName')}
                />
                <Input
                  label="Last Name"
                  placeholder="Doe"
                  error={errors.lastName?.message}
                  {...register('lastName')}
                />
              </div>

              <Input
                label="Email Address"
                type="email"
                disabled
                className="bg-muted"
                helperText="Contact support to change your email address"
                {...register('email')}
              />

              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  disabled={!isFormDirty || isSaving}
                  isLoading={isSaving}
                  leftIcon={<Save className="h-4 w-4" />}
                >
                  Save Changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </PageWrapper>
  );
}
