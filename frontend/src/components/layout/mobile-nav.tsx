'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FileText,
  BookOpen,
  Brain,
  Clock,
  Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ── Nav items ────────────────────────────────────────

const MOBILE_NAV_ITEMS = [
  { href: '/documents', label: 'Docs', icon: FileText },
  { href: '/summaries', label: 'Summary', icon: BookOpen },
  { href: '/quizzes', label: 'Quizzes', icon: Brain },
  { href: '/history', label: 'History', icon: Clock },
  { href: '/settings', label: 'Settings', icon: Settings },
] as const;

// ── Mobile Bottom Nav ────────────────────────────────

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 lg:hidden">
      <div className="flex h-16 items-center justify-around px-2">
        {MOBILE_NAV_ITEMS.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                isActive
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <item.icon
                className={cn('h-5 w-5', isActive && 'fill-primary/20')}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
