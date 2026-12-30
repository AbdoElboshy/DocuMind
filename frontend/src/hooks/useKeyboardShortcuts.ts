'use client';

// ═══════════════════════════════════════════════════════
//  useKeyboardShortcuts — Global keyboard shortcut hook
//  Registers keydown listeners on mount, cleans up on
//  unmount.  Handles both Mac (⌘) and Windows (Ctrl).
// ═══════════════════════════════════════════════════════

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

// ── Shortcut definitions ─────────────────────────────

export interface Shortcut {
  /** Unique key for React lists */
  id: string;
  /** Display-friendly key combo — filled in at runtime per OS */
  keys: string;
  /** Human-readable description */
  description: string;
}

/** Whether the current platform is macOS (or iOS) */
function isMacPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

const MOD_LABEL = isMacPlatform() ? '⌘' : 'Ctrl';

export const SHORTCUTS: Shortcut[] = [
  { id: 'search',    keys: `${MOD_LABEL} + K`, description: 'Toggle global search / command palette' },
  { id: 'upload',    keys: `${MOD_LABEL} + U`, description: 'Open upload — go to Documents' },
  { id: 'summary',   keys: `${MOD_LABEL} + N`, description: 'New summary — go to Summaries' },
  { id: 'escape',    keys: 'Esc',              description: 'Close any open dialog / modal' },
  { id: 'help',      keys: '?',                description: 'Show keyboard shortcuts help' },
];

// ── Hook ─────────────────────────────────────────────

export interface UseKeyboardShortcutsOptions {
  /** Callback fired when Ctrl/⌘ + K is pressed (toggle search) */
  onToggleSearch?: () => void;
}

export function useKeyboardShortcuts(
  options: UseKeyboardShortcutsOptions = {},
) {
  const { onToggleSearch } = options;
  const router = useRouter();
  const [helpOpen, setHelpOpen] = useState(false);

  const isMac = isMacPlatform();

  // ── Handler ──────────────────────────────────────

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      const mod = isMac ? e.metaKey : e.ctrlKey;
      const target = e.target as HTMLElement | null;
      const tagName = target?.tagName.toLowerCase() ?? '';
      const isInput =
        tagName === 'input' ||
        tagName === 'textarea' ||
        tagName === 'select' ||
        target?.isContentEditable === true;

      // ── Ctrl/⌘ + K — toggle global search ───────
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onToggleSearch?.();
        return;
      }

      // ── Ctrl/⌘ + U — go to documents (upload) ───
      if (mod && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        router.push('/documents');
        return;
      }

      // ── Ctrl/⌘ + N — new summary ────────────────
      if (mod && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        router.push('/summaries');
        return;
      }

      // ── Escape — close dialogs ───────────────────
      if (e.key === 'Escape') {
        // Close help dialog if open
        if (helpOpen) {
          setHelpOpen(false);
          return;
        }
        // Dispatch a custom event so any open dialog/modal can listen
        window.dispatchEvent(new CustomEvent('documind:close-dialogs'));
        return;
      }

      // ── ? — show shortcuts help (only outside inputs)
      if (e.key === '?' && !isInput) {
        e.preventDefault();
        setHelpOpen((prev) => !prev);
        return;
      }
    },
    [isMac, onToggleSearch, router, helpOpen],
  );

  // ── Lifecycle ────────────────────────────────────

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return {
    /** Whether the shortcuts help dialog should be visible */
    helpOpen,
    /** Toggle or set the help dialog visibility */
    setHelpOpen,
    /** The list of available shortcuts (for rendering the help table) */
    shortcuts: SHORTCUTS,
  };
}
