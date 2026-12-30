'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  User,
  Cpu,
  Sliders,
  Shield,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ═══════════════════════════════════════════════════════
//  Settings Layout
//  Desktop: sidebar (w-64) + content area
//  Mobile: horizontal scrollable tab bar at top
// ═══════════════════════════════════════════════════════

const NAV_ITEMS = [
  {
    label: 'Profile',
    href: '/settings/profile',
    icon: User,
    danger: false,
  },
  {
    label: 'AI Models',
    href: '/settings/models',
    icon: Cpu,
    danger: false,
  },
  {
    label: 'Preferences',
    href: '/settings/preferences',
    icon: Sliders,
    danger: false,
  },
  {
    label: 'Security',
    href: '/settings/security',
    icon: Shield,
    danger: false,
  },
  {
    label: 'Danger Zone',
    href: '/settings/danger',
    icon: AlertTriangle,
    danger: true,
  },
];

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="flex flex-col lg:flex-row lg:gap-8">
      {/* ── Mobile Tab Bar ──────────────────────────── */}
      <div className="mb-6 overflow-x-auto border-b lg:hidden">
        <nav className="flex min-w-max gap-1 px-1 pb-2">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-muted text-foreground'
                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                  item.danger && !isActive && 'text-red-500 hover:text-red-600',
                  item.danger && isActive && 'text-red-600',
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* ── Desktop Sidebar ─────────────────────────── */}
      <aside className="hidden w-64 flex-shrink-0 lg:block">
        <div className="sticky top-24">
          <h2 className="mb-4 text-lg font-semibold">Settings</h2>
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
                    isActive
                      ? 'bg-muted font-medium text-foreground'
                      : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                    item.danger && !isActive && 'text-red-500 hover:text-red-600',
                    item.danger && isActive && 'font-medium text-red-600',
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* ── Content Area ────────────────────────────── */}
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
