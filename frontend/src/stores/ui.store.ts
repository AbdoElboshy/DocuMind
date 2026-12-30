// ═══════════════════════════════════════════════════════
//  UI Store (Zustand + Devtools)
//  Sidebar, theme, and toast-style notifications with
//  auto-dismiss support.
// ═══════════════════════════════════════════════════════

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

// ── Types ────────────────────────────────────────────

export type Theme = 'system' | 'light' | 'dark';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  duration?: number; // ms — default 5000, 0 = sticky
}

// ── State shape ──────────────────────────────────────

interface UIState {
  sidebarOpen: boolean;
  theme: Theme;
  notifications: Notification[];
}

interface UIActions {
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setTheme: (theme: Theme) => void;
  addNotification: (notif: Omit<Notification, 'id'>) => string;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;
}

// ── Helpers ──────────────────────────────────────────

let notifCounter = 0;
function nextNotifId(): string {
  return `notif-${Date.now()}-${++notifCounter}`;
}

// ── Store ────────────────────────────────────────────

export const useUIStore = create<UIState & UIActions>()(
  devtools(
    (set) => ({
      // — initial state
      sidebarOpen: true,
      theme: 'system',
      notifications: [],

      // — actions

      toggleSidebar: () => {
        set(
          (s) => ({ sidebarOpen: !s.sidebarOpen }),
          false,
          'ui/toggleSidebar',
        );
      },

      setSidebarOpen: (open) => {
        set({ sidebarOpen: open }, false, 'ui/setSidebarOpen');
      },

      setTheme: (theme) => {
        set({ theme }, false, 'ui/setTheme');
      },

      addNotification: (notif) => {
        const id = nextNotifId();
        const duration = notif.duration ?? 5000;

        set(
          (s) => ({
            notifications: [...s.notifications, { ...notif, id, duration }],
          }),
          false,
          'ui/addNotification',
        );

        // Auto-dismiss after duration (0 = sticky, stays until removed)
        if (duration > 0) {
          setTimeout(() => {
            set(
              (s) => ({
                notifications: s.notifications.filter((n) => n.id !== id),
              }),
              false,
              'ui/autoRemoveNotification',
            );
          }, duration);
        }

        return id;
      },

      removeNotification: (id) => {
        set(
          (s) => ({
            notifications: s.notifications.filter((n) => n.id !== id),
          }),
          false,
          'ui/removeNotification',
        );
      },

      clearNotifications: () => {
        set({ notifications: [] }, false, 'ui/clearNotifications');
      },
    }),
    { name: 'UIStore' },
  ),
);
