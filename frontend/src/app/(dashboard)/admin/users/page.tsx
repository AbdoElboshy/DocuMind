'use client';

import * as React from 'react';
import { adminApi } from '@/lib/api';
import type { AdminUser, GetUsersParams } from '@/types/admin.types';
import { useAuthStore } from '@/stores/auth.store';
import { toast } from '@/hooks/use-toast';
import {
  Search,
  Loader2,
  UserX,
  UserCheck,
  Trash2,
  RefreshCw,
  MoreHorizontal,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

// ── Helpers ──────────────────────────────────────────

function formatDate(v: string | null): string {
  if (!v) return '—';
  return new Date(v).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function RoleBadge({ role }: { role: string }) {
  return (
    <Badge variant={role === 'ADMIN' ? 'default' : 'secondary'}>
      {role === 'ADMIN' && <ShieldCheck className="mr-1 h-3 w-3" />}
      {role}
    </Badge>
  );
}

function StatusBadge({ user }: { user: AdminUser }) {
  if (user.isSuspended) return <Badge variant="error">Suspended</Badge>;
  if (!user.isVerified) return <Badge variant="outline">Unverified</Badge>;
  if (!user.isActive) return <Badge variant="secondary">Inactive</Badge>;
  return <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">Active</Badge>;
}

// ── Confirm Dialog ───────────────────────────────────

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  isLoading?: boolean;
  variant?: 'default' | 'destructive';
  extra?: React.ReactNode;
}

function ConfirmDialog({
  open, onClose, onConfirm, title, description, isLoading, variant = 'default', extra,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {extra}
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button variant={variant} onClick={onConfirm} disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Page ─────────────────────────────────────────────

export default function AdminUsersPage() {
  const { user: me } = useAuthStore();

  const [users, setUsers] = React.useState<AdminUser[]>([]);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(true);

  const [params, setParams] = React.useState<GetUsersParams>({ page: 1, limit: 15 });
  const [searchInput, setSearchInput] = React.useState('');

  // Dialog state
  const [suspendTarget, setSuspendTarget] = React.useState<AdminUser | null>(null);
  const [suspendReason, setSuspendReason] = React.useState('');
  const [unsuspendTarget, setUnsuspendTarget] = React.useState<AdminUser | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<AdminUser | null>(null);
  const [resetTarget, setResetTarget] = React.useState<AdminUser | null>(null);
  const [newPassword, setNewPassword] = React.useState('');
  const [actionLoading, setActionLoading] = React.useState(false);

  // ── Data fetch ─────────────────────────────────
  const fetchUsers = React.useCallback(async (p: GetUsersParams) => {
    setIsLoading(true);
    try {
      const res = await adminApi.getUsers(p);
      if (res.data) {
        setUsers(res.data.users);
        setTotal(res.data.total);
        setTotalPages(res.data.totalPages);
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to load users', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchUsers(params);
  }, [fetchUsers, params]);

  // Search with debounce
  React.useEffect(() => {
    const t = setTimeout(() => {
      setParams((p) => ({ ...p, page: 1, search: searchInput || undefined }));
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  // ── Actions ────────────────────────────────────

  async function handleSuspend() {
    if (!suspendTarget) return;
    setActionLoading(true);
    try {
      await adminApi.suspendUser(suspendTarget.id, { reason: suspendReason });
      toast({ title: 'User suspended' });
      setSuspendTarget(null);
      setSuspendReason('');
      fetchUsers(params);
    } catch {
      toast({ title: 'Failed to suspend user', variant: 'destructive' });
    } finally {
      setActionLoading(false);
    }
  }

  async function handleUnsuspend() {
    if (!unsuspendTarget) return;
    setActionLoading(true);
    try {
      await adminApi.unsuspendUser(unsuspendTarget.id);
      toast({ title: 'User unsuspended' });
      setUnsuspendTarget(null);
      fetchUsers(params);
    } catch {
      toast({ title: 'Failed to unsuspend user', variant: 'destructive' });
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setActionLoading(true);
    try {
      await adminApi.deleteUser(deleteTarget.id);
      toast({ title: 'User deleted' });
      setDeleteTarget(null);
      fetchUsers(params);
    } catch {
      toast({ title: 'Failed to delete user', variant: 'destructive' });
    } finally {
      setActionLoading(false);
    }
  }

  async function handleResetPassword() {
    if (!resetTarget || !newPassword) return;
    setActionLoading(true);
    try {
      await adminApi.resetUserPassword(resetTarget.id, { newPassword });
      toast({ title: 'Password reset successfully' });
      setResetTarget(null);
      setNewPassword('');
    } catch {
      toast({ title: 'Failed to reset password', variant: 'destructive' });
    } finally {
      setActionLoading(false);
    }
  }

  // ── Render ─────────────────────────────────────

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">User Management</h1>
          <p className="text-sm text-muted-foreground">{total} total users</p>
        </div>
      </div>

      {/* Search */}
      <div className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            placeholder="Search by name or email…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <Button variant="outline" size="icon" onClick={() => fetchUsers(params)}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-md border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40">
            <tr>
              <th className="px-4 py-3 text-left font-medium">User</th>
              <th className="px-4 py-3 text-left font-medium">Role</th>
              <th className="px-4 py-3 text-left font-medium">Status</th>
              <th className="px-4 py-3 text-left font-medium">Last Login</th>
              <th className="px-4 py-3 text-left font-medium">Joined</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                  <Loader2 className="inline h-5 w-5 animate-spin" />
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                  No users found
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className={cn('border-b last:border-0', u.isSuspended && 'bg-red-50/50 dark:bg-red-950/10')}>
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium">{u.firstName} {u.lastName}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3"><RoleBadge role={u.role} /></td>
                  <td className="px-4 py-3"><StatusBadge user={u} /></td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(u.lastLoginAt)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    {u.id !== me?.id && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => { setResetTarget(u); setNewPassword(''); }}>
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Reset password
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {u.isSuspended ? (
                            <DropdownMenuItem onClick={() => setUnsuspendTarget(u)}>
                              <UserCheck className="mr-2 h-4 w-4" />
                              Unsuspend
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem onClick={() => { setSuspendTarget(u); setSuspendReason(''); }}>
                              <UserX className="mr-2 h-4 w-4" />
                              Suspend
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => setDeleteTarget(u)}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {params.page ?? 1} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={(params.page ?? 1) <= 1}
              onClick={() => setParams((p) => ({ ...p, page: (p.page ?? 1) - 1 }))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={(params.page ?? 1) >= totalPages}
              onClick={() => setParams((p) => ({ ...p, page: (p.page ?? 1) + 1 }))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ── Dialogs ────────────────────────── */}

      {/* Suspend */}
      <ConfirmDialog
        open={!!suspendTarget}
        onClose={() => setSuspendTarget(null)}
        onConfirm={handleSuspend}
        title="Suspend user"
        description={`Are you sure you want to suspend ${suspendTarget?.firstName} ${suspendTarget?.lastName}?`}
        isLoading={actionLoading}
        variant="destructive"
        extra={
          <Input
            label="Reason"
            placeholder="Enter reason for suspension"
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
          />
        }
      />

      {/* Unsuspend */}
      <ConfirmDialog
        open={!!unsuspendTarget}
        onClose={() => setUnsuspendTarget(null)}
        onConfirm={handleUnsuspend}
        title="Unsuspend user"
        description={`Restore access for ${unsuspendTarget?.firstName} ${unsuspendTarget?.lastName}?`}
        isLoading={actionLoading}
      />

      {/* Delete */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete user"
        description={`This will permanently delete ${deleteTarget?.firstName} ${deleteTarget?.lastName} and all their data. This action cannot be undone.`}
        isLoading={actionLoading}
        variant="destructive"
      />

      {/* Reset password */}
      <Dialog open={!!resetTarget} onOpenChange={() => setResetTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset password</DialogTitle>
            <DialogDescription>
              Set a new password for {resetTarget?.firstName} {resetTarget?.lastName}.
            </DialogDescription>
          </DialogHeader>
          <Input
            type="password"
            label="New password"
            placeholder="Enter new password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetTarget(null)} disabled={actionLoading}>
              Cancel
            </Button>
            <Button
              onClick={handleResetPassword}
              disabled={!newPassword || actionLoading}
            >
              {actionLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Reset password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
