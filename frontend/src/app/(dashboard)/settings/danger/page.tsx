'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Download,
  Trash2,
  Loader2,
} from 'lucide-react';
import { usersApi } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { toast } from '@/hooks/use-toast';
import { PageWrapper } from '@/components/layout/page-wrapper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

// ═══════════════════════════════════════════════════════
//  Danger Zone Settings Page
//  Export data + permanently delete account
// ═══════════════════════════════════════════════════════

export default function DangerSettingsPage() {
  return (
    <PageWrapper
      title="Danger Zone"
      description="Irreversible actions — proceed with caution"
      breadcrumbs={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Settings', href: '/settings/profile' },
        { label: 'Danger Zone' },
      ]}
    >
      <div className="max-w-2xl space-y-6">
        <ExportDataCard />
        <DeleteAccountCard />
      </div>
    </PageWrapper>
  );
}

// ══════════════════════════════════════════════════════
//  Export Data Card
// ══════════════════════════════════════════════════════

function ExportDataCard() {
  const [isExporting, setIsExporting] = React.useState(false);

  const handleExport = React.useCallback(async () => {
    setIsExporting(true);
    try {
      const res = await usersApi.deleteAccount();
      // Build downloadable JSON from the response
      const blob = new Blob([JSON.stringify(res, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `documind-data-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: 'Data exported',
        description: 'Your data has been downloaded as a JSON file.',
      });
    } catch {
      toast({
        title: 'Export failed',
        description: 'Could not export your data. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  }, []);

  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Download className="h-5 w-5" />
          Export Your Data
        </CardTitle>
        <CardDescription>
          Download all your data including documents, summaries, and quiz results
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          variant="outline"
          onClick={handleExport}
          isLoading={isExporting}
          leftIcon={<Download className="h-4 w-4" />}
        >
          Export Data
        </Button>
      </CardContent>
    </Card>
  );
}

// ══════════════════════════════════════════════════════
//  Delete Account Card
// ══════════════════════════════════════════════════════

function DeleteAccountCard() {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);

  const [confirmText, setConfirmText] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [agreed, setAgreed] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const canDelete =
    confirmText === 'DELETE' && password.length > 0 && agreed;

  const handleDelete = React.useCallback(async () => {
    setIsDeleting(true);
    try {
      await usersApi.deleteAccount();

      toast({
        title: 'Account deleted',
        description: 'Your account and all data have been permanently deleted.',
      });

      // Clear auth state and redirect
      await logout();
      router.push('/');
    } catch {
      toast({
        title: 'Deletion failed',
        description: 'Could not delete your account. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
      setConfirmOpen(false);
    }
  }, [logout, router]);

  return (
    <Card className="border-destructive/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-destructive">
          <Trash2 className="h-5 w-5" />
          Delete Account
        </CardTitle>
        <CardDescription>
          Permanently delete your account and all associated data
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Warning alert */}
        <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
          <div className="text-sm text-destructive">
            <p className="font-semibold">This action is permanent and cannot be undone.</p>
            <p className="mt-1">
              All your data will be deleted, including documents, summaries, quiz
              results, and AI model configurations.
            </p>
          </div>
        </div>

        {/* Confirm text */}
        <Input
          label='Type "DELETE" to confirm'
          placeholder="DELETE"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          className={
            confirmText.length > 0 && confirmText !== 'DELETE'
              ? 'border-destructive'
              : ''
          }
        />

        {/* Password */}
        <Input
          label="Password"
          type="password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {/* Checkbox */}
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 rounded border-gray-300 text-destructive focus:ring-destructive"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
          />
          <span className="text-sm text-muted-foreground">
            I understand that this action is irreversible and all my data will be
            permanently deleted
          </span>
        </label>

        {/* Delete button */}
        <Button
          variant="destructive"
          disabled={!canDelete || isDeleting}
          onClick={() => setConfirmOpen(true)}
          leftIcon={
            isDeleting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )
          }
        >
          Delete Account
        </Button>

        {/* Final confirmation dialog */}
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title="Final Confirmation"
          message="This is your last chance. Once you confirm, your account and all data will be permanently deleted. This action cannot be undone."
          confirmLabel="Delete My Account"
          variant="destructive"
          isLoading={isDeleting}
          onConfirm={handleDelete}
        />
      </CardContent>
    </Card>
  );
}
