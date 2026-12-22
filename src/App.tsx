import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Command,
  Menu,
  Moon,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  ActiveView,
  AppBackupPayload,
  CategoryItem,
  FilterState,
  FocusSession,
  NotificationItem,
  Priority,
  SavedFilter,
  TaskItem,
  TaskStatus,
  UserPreferences,
} from './types/taskflow';
import {
  DEFAULT_FILTER_STATE,
  createNextRecurringTask,
  isTaskInMyDay,
  toLocalDateString,
  type EisenhowerQuadrant,
} from './utils/taskLogic';
import { computeSnoozeUntil, evaluateDueReminders } from './utils/reminderLogic';
import {
  markUserAudioInteraction,
  playAlarmSound,
  playCompletionTick,
} from './utils/audioAlarms';
import {
  clearAllWorkspaceData,
  loadWorkspaceState,
  persistFiredReminderKeys,
  persistFocusSessions,
  persistNotifications,
  persistSavedFilters,
  persistTasks,
  saveCategoriesToLocalStorage,
  savePreferencesToLocalStorage,
} from './utils/storage';
import { DEFAULT_CATEGORIES, DEFAULT_PREFERENCES } from './utils/seedData';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { ACCENT_PRESETS } from './components/CategoryIcon';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { TaskListView } from './components/TaskListView';
import { CalendarView } from './components/CalendarView';
import { KanbanView } from './components/KanbanView';
import { AnalyticsView } from './components/AnalyticsView';
import { FocusMatrixView } from './components/FocusMatrixView';
import { SettingsView } from './components/SettingsView';
import { TaskModal } from './components/TaskModal';
import { NotificationCenter } from './components/NotificationCenter';
import { CommandPalette } from './components/CommandPalette';

const VIEW_LABELS: Record<ActiveView, string> = {
  dashboard: 'Dashboard',
  my_day: 'My Day',
  upcoming: 'Upcoming',
  inbox: 'Inbox',
  calendar: 'Calendar',
  kanban: 'Kanban Board',
  focus_matrix: 'Focus & Matrix',
  analytics: 'Analytics',
  completed: 'Completed & Archive',
  settings: 'Settings & Data',
};

const VIEW_SHORTCUTS: Record<string, ActiveView> = {
  '1': 'dashboard',
  '2': 'my_day',
  '3': 'upcoming',
  '4': 'inbox',
  '5': 'calendar',
  '6': 'kanban',
  '7': 'focus_matrix',
  '8': 'analytics',
  '9': 'completed',
};

function genId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

async function sendBrowserNotification(title: string, body: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
        });
        return;
      }
    }
    new Notification(title, { body, icon: '/pwa-192x192.png' });
  } catch {
    // Ignore restricted environments
  }
}

export default function App() {
  const isOnline = useOnlineStatus();

  const [hydrated, setHydrated] = useState(false);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);
  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>([]);
  const [firedKeys, setFiredKeys] = useState<string[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [filter, setFilter] = useState<FilterState>(DEFAULT_FILTER_STATE);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [modalDefaultDueDate, setModalDefaultDueDate] = useState<string | null | undefined>(undefined);

  const [notifCenterOpen, setNotifCenterOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [activeFocusTaskId, setActiveFocusTaskId] = useState<string | null>(null);

  const [activeAlarmBanner, setActiveAlarmBanner] = useState<NotificationItem | null>(null);
  const [deletedUndoStack, setDeletedUndoStack] = useState<TaskItem[][]>([]);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Mark user interaction so Web Audio API can play alarms without violating autoplay policies
  useEffect(() => {
    const unlock = () => markUserAudioInteraction();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Hydrate workspace from IndexedDB + LocalStorage
  useEffect(() => {
    let active = true;
    loadWorkspaceState().then((state) => {
      if (!active) return;
      setTasks(state.tasks);
      setCategories(state.categories);
      setNotifications(state.notifications);
      setFocusSessions(state.focusSessions);
      setSavedFilters(state.savedFilters);
      setFiredKeys(state.firedReminderKeys);
      setPreferences(state.preferences);
      setStorageWarning(state.storageWarning);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Apply Theme + Accent CSS Variables
  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark =
        preferences.theme === 'dark' || (preferences.theme === 'system' && prefersDark);
      root.classList.toggle('dark', isDark);
    };
    applyTheme();

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', applyTheme);

    const preset = ACCENT_PRESETS[preferences.accent] || ACCENT_PRESETS.violet;
    root.style.setProperty('--accent-primary', preset.primary);
    root.style.setProperty('--accent-hover', preset.hover);
    root.style.setProperty('--accent-soft', preset.soft);
    root.style.setProperty('--accent-ring', preset.ring);

    return () => mq.removeEventListener('change', applyTheme);
  }, [preferences.theme, preferences.accent]);

  // Update document title and canonical URL per view
  useEffect(() => {
    document.title = `TASKFLOW — ${VIEW_LABELS[activeView]}`;
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = window.location.origin + window.location.pathname;
  }, [activeView]);

  // Persist changes after hydration
  useEffect(() => {
    if (!hydrated) return;
    persistTasks(tasks);
  }, [tasks, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    persistNotifications(notifications);
  }, [notifications, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    persistFocusSessions(focusSessions);
  }, [focusSessions, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    persistSavedFilters(savedFilters);
  }, [savedFilters, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    persistFiredReminderKeys(firedKeys);
  }, [firedKeys, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    savePreferencesToLocalStorage(preferences);
  }, [preferences, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveCategoriesToLocalStorage(categories);
  }, [categories, hydrated]);

  // Persistent Reminder & Alarm Scheduler (runs every 15s, deduplicated via firedKeys)
  const firedSetRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    firedSetRef.current = new Set(firedKeys);
  }, [firedKeys]);

  useEffect(() => {
    if (!hydrated) return;

    const tick = () => {
      const res = evaluateDueReminders(
        tasks,
        preferences.notifications,
        firedSetRef.current,
        new Date(),
        () => genId('notif')
      );
      if (res.triggered.length === 0) return;

      const updatedKeys = [...firedSetRef.current, ...res.newFiredKeys];
      firedSetRef.current = new Set(updatedKeys);
      setFiredKeys(updatedKeys);

      setNotifications((prev) => [...res.triggered, ...prev].slice(0, 100));

      const alarmTarget = res.triggered.find(
        (n) =>
          n.kind === 'task_reminder' ||
          n.kind === 'deadline_upcoming' ||
          n.kind === 'focus_break'
      );
      if (alarmTarget) {
        setActiveAlarmBanner(alarmTarget);
      }

      if (res.shouldPlayAlarm && preferences.notifications.soundEnabled) {
        playAlarmSound(
          preferences.notifications.alarmSound,
          preferences.notifications.alarmVolume,
          false
        );
      }

      if (preferences.notifications.browserPushEnabled) {
        for (const n of res.triggered.slice(0, 2)) {
          sendBrowserNotification(n.title, n.message);
        }
      }
    };

    tick();
    const interval = window.setInterval(tick, 15000);
    return () => window.clearInterval(interval);
  }, [hydrated, tasks, preferences.notifications]);

  // Undo delete helper
  const handleUndoDelete = useCallback(() => {
    setDeletedUndoStack((stack) => {
      if (stack.length === 0) return stack;
      const lastBatch = stack[stack.length - 1];
      setTasks((prev) => {
        const existingIds = new Set(prev.map((t) => t.id));
        const restored = lastBatch.filter((t) => !existingIds.has(t.id));
        return [...restored, ...prev].sort((a, b) => a.order - b.order);
      });
      showToast(`Restored ${lastBatch.length} ${lastBatch.length === 1 ? 'task' : 'tasks'}.`);
      return stack.slice(0, -1);
    });
  }, [showToast]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !isInput) {
        if (deletedUndoStack.length > 0) {
          e.preventDefault();
          handleUndoDelete();
        }
        return;
      }

      if (e.key === 'Escape') {
        setCommandOpen(false);
        setTaskModalOpen(false);
        setNotifCenterOpen(false);
        return;
      }

      if (isInput || commandOpen || taskModalOpen) return;

      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setEditingTask(null);
        setModalDefaultDueDate(undefined);
        setTaskModalOpen(true);
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        if (
          activeView !== 'my_day' &&
          activeView !== 'upcoming' &&
          activeView !== 'inbox' &&
          activeView !== 'completed'
        ) {
          setActiveView('inbox');
          window.setTimeout(() => searchInputRef.current?.focus(), 60);
        } else {
          searchInputRef.current?.focus();
        }
        return;
      }

      if (VIEW_SHORTCUTS[e.key]) {
        setActiveView(VIEW_SHORTCUTS[e.key]);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, commandOpen, taskModalOpen, deletedUndoStack.length, handleUndoDelete]);

  // Task CRUD Handlers
  const handleSaveTask = (
    data: Omit<TaskItem, 'id' | 'createdAt' | 'updatedAt' | 'order'>,
    existingId?: string
  ) => {
    const nowIso = new Date().toISOString();
    if (existingId) {
      setTasks((prev) =>
        prev.map((t) => (t.id === existingId ? { ...t, ...data, updatedAt: nowIso } : t))
      );
      showToast('Task updated.');
    } else {
      const nextOrder = tasks.length > 0 ? Math.max(...tasks.map((t) => t.order)) + 1 : 0;
      const newTask: TaskItem = {
        ...data,
        id: genId('task'),
        order: nextOrder,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setTasks((prev) => [newTask, ...prev]);
      showToast('Task created.');
    }
  };

  const handleChangeTaskStatus = (taskId: string, nextStatus: TaskStatus) => {
    const now = new Date();
    const nowIso = now.toISOString();
    let createdNext: TaskItem | null = null;

    setTasks((prev) => {
      const target = prev.find((t) => t.id === taskId);
      if (!target) return prev;

      if (nextStatus === 'completed' && target.status !== 'completed') {
        playCompletionTick();
        createdNext = createNextRecurringTask(target, () => genId('task'), now);
      }

      const updated = prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: nextStatus,
              completedAt: nextStatus === 'completed' ? nowIso : null,
              updatedAt: nowIso,
            }
          : t
      );

      return createdNext ? [createdNext, ...updated] : updated;
    });

    if (nextStatus === 'completed') {
      showToast('Task completed.');
    }
  };

  const handleToggleComplete = (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    handleChangeTaskStatus(taskId, task.status === 'completed' ? 'todo' : 'completed');
  };

  const handleDuplicateTask = (taskId: string) => {
    const orig = tasks.find((t) => t.id === taskId);
    if (!orig) return;
    const nowIso = new Date().toISOString();
    const copy: TaskItem = {
      ...orig,
      id: genId('task'),
      title: `${orig.title} (Copy)`,
      status: 'todo',
      completedAt: null,
      snoozedUntil: null,
      subtasks: orig.subtasks.map((s) => ({ ...s, id: genId('sub'), completed: false })),
      order: orig.order + 0.5,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setTasks((prev) => [copy, ...prev]);
    showToast('Task duplicated.');
  };

  const handleDeleteTask = (taskId: string) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;
    setDeletedUndoStack((prev) => [...prev, [target]]);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(taskId);
      return next;
    });
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkComplete = () => {
    const nowIso = new Date().toISOString();
    setTasks((prev) =>
      prev.map((t) =>
        selectedIds.has(t.id)
          ? { ...t, status: 'completed', completedAt: t.completedAt || nowIso, updatedAt: nowIso }
          : t
      )
    );
    showToast(`Completed ${selectedIds.size} tasks.`);
    setSelectedIds(new Set());
  };

  const handleBulkArchive = () => {
    const nowIso = new Date().toISOString();
    setTasks((prev) =>
      prev.map((t) =>
        selectedIds.has(t.id) ? { ...t, status: 'archived', updatedAt: nowIso } : t
      )
    );
    showToast(`Archived ${selectedIds.size} tasks.`);
    setSelectedIds(new Set());
  };

  const handleBulkDelete = () => {
    const targets = tasks.filter((t) => selectedIds.has(t.id));
    if (targets.length === 0) return;
    setDeletedUndoStack((prev) => [...prev, targets]);
    setTasks((prev) => prev.filter((t) => !selectedIds.has(t.id)));
    setSelectedIds(new Set());
  };

  const handleBulkPriority = (priority: Priority) => {
    const nowIso = new Date().toISOString();
    setTasks((prev) =>
      prev.map((t) => (selectedIds.has(t.id) ? { ...t, priority, updatedAt: nowIso } : t))
    );
    showToast(`Updated priority for ${selectedIds.size} tasks.`);
  };

  const handleReorderTasks = (sourceId: string, targetId: string) => {
    setTasks((prev) => {
      const sorted = [...prev].sort((a, b) => a.order - b.order);
      const fromIdx = sorted.findIndex((t) => t.id === sourceId);
      const toIdx = sorted.findIndex((t) => t.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [moved] = sorted.splice(fromIdx, 1);
      sorted.splice(toIdx, 0, moved);
      return sorted.map((t, idx) => ({ ...t, order: idx }));
    });
  };

  const handleMoveStep = (id: string, direction: 'up' | 'down') => {
    setTasks((prev) => {
      const sorted = [...prev].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((t) => t.id === id);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= sorted.length) return prev;
      const temp = sorted[idx];
      sorted[idx] = sorted[targetIdx];
      sorted[targetIdx] = temp;
      return sorted.map((t, i) => ({ ...t, order: i }));
    });
  };

  const handleSnoozeTask = (taskId: string, minutes: 5 | 10 | 15 | 30) => {
    const snoozeIso = computeSnoozeUntil(minutes, new Date());
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, reminderEnabled: true, snoozedUntil: snoozeIso } : t
      )
    );
    setActiveAlarmBanner(null);
    showToast(`Reminder snoozed for ${minutes} minutes.`);
  };

  const handleRequestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifPermission('unsupported');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      setPreferences((prev) => ({
        ...prev,
        notifications: { ...prev.notifications, browserPushEnabled: true },
      }));
      showToast('Browser notifications enabled.');
    } else {
      showToast('Notification permission was not granted.', 'error');
    }
  };

  const handleSendTestNotification = () => {
    const item: NotificationItem = {
      id: genId('notif'),
      key: `test:${Date.now()}`,
      kind: 'task_reminder',
      title: 'TASKFLOW Test Alarm',
      message: 'Smart reminders and Web Audio chime are configured properly.',
      createdAt: new Date().toISOString(),
      read: false,
    };
    setNotifications((prev) => [item, ...prev]);
    setActiveAlarmBanner(item);
    if (preferences.notifications.soundEnabled) {
      playAlarmSound(
        preferences.notifications.alarmSound,
        preferences.notifications.alarmVolume,
        true
      );
    }
    if (preferences.notifications.browserPushEnabled) {
      sendBrowserNotification(item.title, item.message);
    }
  };

  // Sidebar live counts
  const sidebarCounts = useMemo(() => {
    const now = new Date();
    const todayStr = toLocalDateString(now);
    return {
      myDay: tasks.filter((t) => t.status !== 'completed' && t.status !== 'archived' && isTaskInMyDay(t, now)).length,
      upcoming: tasks.filter(
        (t) => t.status !== 'completed' && t.status !== 'archived' && t.dueDate && t.dueDate > todayStr
      ).length,
      inbox: tasks.filter((t) => t.status !== 'completed' && t.status !== 'archived').length,
      completed: tasks.filter((t) => t.status === 'completed').length,
    };
  }, [tasks]);

  const unreadNotifications = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen flex bg-[#F8F9FB] text-[#111827] dark:bg-[#0B0D12] dark:text-[#F3F4F6]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        collapsed={preferences.sidebarCollapsed}
        onToggleCollapse={() =>
          setPreferences((prev) => ({ ...prev, sidebarCollapsed: !prev.sidebarCollapsed }))
        }
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        counts={sidebarCounts}
        savedFilters={savedFilters}
        onApplySavedFilter={(sf) => {
          setFilter(sf.filter);
          setActiveView('inbox');
        }}
        onDeleteSavedFilter={(id) =>
          setSavedFilters((prev) => prev.filter((f) => f.id !== id))
        }
        onNewTask={() => {
          setEditingTask(null);
          setModalDefaultDueDate(undefined);
          setTaskModalOpen(true);
        }}
        preferences={preferences}
      />

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 bg-white/85 dark:bg-[#0B0D12]/85 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="font-medium text-neutral-400 dark:text-neutral-500 hidden sm:inline">
                Workspace
              </span>
              <span className="text-neutral-300 dark:text-neutral-700 hidden sm:inline">/</span>
              <span className="font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                {VIEW_LABELS[activeView]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Open Command Palette"
              className="h-8 px-2.5 sm:px-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#13161F] text-xs text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Command className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Command</span>
              <kbd className="hidden md:inline font-mono text-[10px] px-1 py-0.5 rounded bg-white dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-700">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() =>
                setPreferences((prev) => ({
                  ...prev,
                  theme: prev.theme === 'dark' ? 'light' : 'dark',
                }))
              }
              aria-label="Toggle color theme"
              className="w-8 h-8 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13161F] text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100 inline-flex items-center justify-center cursor-pointer"
            >
              {preferences.theme === 'light' ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setNotifCenterOpen(true)}
              aria-label={`Open Notification Center (${unreadNotifications} unread)`}
              className="relative w-8 h-8 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#13161F] text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100 inline-flex items-center justify-center cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-accent text-[10px] font-mono font-semibold text-white flex items-center justify-center tabular-nums">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Storage fallback warning */}
        {storageWarning && (
          <div className="mx-4 sm:mx-6 mt-4 px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-300 flex items-center justify-between gap-2">
            <span>{storageWarning}</span>
            <button
              type="button"
              onClick={() => setStorageWarning(null)}
              aria-label="Dismiss storage warning"
              className="p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Active Reminder Alarm Banner */}
        {activeAlarmBanner && (
          <div
            role="alert"
            className="mx-4 sm:mx-6 mt-4 p-4 rounded-xl bg-white dark:bg-[#161A23] border border-[var(--accent-primary)] shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
                  {activeAlarmBanner.title}
                </div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {activeAlarmBanner.message}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {activeAlarmBanner.taskId && (
                <>
                  {([5, 10, 15, 30] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleSnoozeTask(activeAlarmBanner.taskId!, m)}
                      className="h-7 px-2 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-mono text-neutral-700 dark:text-neutral-200 hover:border-[var(--accent-primary)] cursor-pointer"
                    >
                      Snooze {m}m
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      handleChangeTaskStatus(activeAlarmBanner.taskId!, 'completed');
                      setActiveAlarmBanner(null);
                    }}
                    className="h-7 px-2.5 rounded-md bg-accent text-xs font-medium cursor-pointer"
                  >
                    Complete
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setActiveAlarmBanner(null)}
                className="h-7 px-2.5 rounded-md text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          {activeView === 'dashboard' && (
            <DashboardView
              tasks={tasks}
              categories={categories}
              focusSessions={focusSessions}
              preferences={preferences}
              loading={!hydrated}
              selectedIds={selectedIds}
              onToggleSelect={handleToggleSelect}
              onToggleComplete={handleToggleComplete}
              onEditTask={(t) => {
                setEditingTask(t);
                setTaskModalOpen(true);
              }}
              onDuplicateTask={handleDuplicateTask}
              onDeleteTask={handleDeleteTask}
              onStartFocus={(t) => {
                setActiveFocusTaskId(t.id);
                setActiveView('focus_matrix');
              }}
              onQuickAdd={() => {
                setEditingTask(null);
                setModalDefaultDueDate(undefined);
                setTaskModalOpen(true);
              }}
              onNavigate={setActiveView}
              onChangeLayout={(layout) =>
                setPreferences((prev) => ({ ...prev, dashboardLayout: layout }))
              }
            />
          )}

          {(activeView === 'my_day' ||
            activeView === 'upcoming' ||
            activeView === 'inbox' ||
            activeView === 'completed') && (
            <TaskListView
              mode={activeView}
              tasks={tasks}
              categories={categories}
              density={preferences.density}
              filter={filter}
              onChangeFilter={setFilter}
              onSaveFilter={(name) => {
                const sf: SavedFilter = {
                  id: genId('sf'),
                  name,
                  filter: { ...filter },
                  createdAt: new Date().toISOString(),
                };
                setSavedFilters((prev) => [...prev, sf]);
                showToast(`Filter "${name}" saved to sidebar.`);
              }}
              selectedIds={selectedIds}
              onToggleSelect={handleToggleSelect}
              onClearSelection={() => setSelectedIds(new Set())}
              onBulkComplete={handleBulkComplete}
              onBulkArchive={handleBulkArchive}
              onBulkDelete={handleBulkDelete}
              onBulkPriority={handleBulkPriority}
              onToggleComplete={handleToggleComplete}
              onEditTask={(t) => {
                setEditingTask(t);
                setTaskModalOpen(true);
              }}
              onDuplicateTask={handleDuplicateTask}
              onDeleteTask={handleDeleteTask}
              onStartFocus={(t) => {
                setActiveFocusTaskId(t.id);
                setActiveView('focus_matrix');
              }}
              onReorderTasks={handleReorderTasks}
              onMoveStep={handleMoveStep}
              onArchiveCompleted={() => {
                const nowIso = new Date().toISOString();
                setTasks((prev) =>
                  prev.map((t) =>
                    t.status === 'completed'
                      ? { ...t, status: 'archived', updatedAt: nowIso }
                      : t
                  )
                );
                showToast('All completed tasks archived.');
              }}
              onRestoreArchived={(id) => {
                const nowIso = new Date().toISOString();
                setTasks((prev) =>
                  prev.map((t) =>
                    t.id === id ? { ...t, status: 'completed', updatedAt: nowIso } : t
                  )
                );
                showToast('Task restored from archive.');
              }}
              onNewTask={() => {
                setEditingTask(null);
                setModalDefaultDueDate(activeView === 'my_day' ? toLocalDateString(new Date()) : null);
                setTaskModalOpen(true);
              }}
              searchInputRef={searchInputRef}
            />
          )}

          {activeView === 'calendar' && (
            <CalendarView
              tasks={tasks}
              categories={categories}
              startOfWeek={preferences.startOfWeek}
              onEditTask={(t) => {
                setEditingTask(t);
                setTaskModalOpen(true);
              }}
              onToggleComplete={handleToggleComplete}
              onNewTaskForDate={(dateStr) => {
                setEditingTask(null);
                setModalDefaultDueDate(dateStr);
                setTaskModalOpen(true);
              }}
            />
          )}

          {activeView === 'kanban' && (
            <KanbanView
              tasks={tasks}
              categories={categories}
              onChangeStatus={handleChangeTaskStatus}
              onEditTask={(t) => {
                setEditingTask(t);
                setTaskModalOpen(true);
              }}
              onNewTask={() => {
                setEditingTask(null);
                setModalDefaultDueDate(undefined);
                setTaskModalOpen(true);
              }}
            />
          )}

          {activeView === 'focus_matrix' && (
            <FocusMatrixView
              tasks={tasks}
              categories={categories}
              focusSessions={focusSessions}
              activeTaskId={activeFocusTaskId}
              onSelectActiveTask={setActiveFocusTaskId}
              focusMinutes={preferences.pomodoroFocusMinutes}
              shortBreakMinutes={preferences.pomodoroShortBreakMinutes}
              longBreakMinutes={preferences.pomodoroLongBreakMinutes}
              onUpdatePomodoroDurations={(f, s, l) =>
                setPreferences((prev) => ({
                  ...prev,
                  pomodoroFocusMinutes: f,
                  pomodoroShortBreakMinutes: s,
                  pomodoroLongBreakMinutes: l,
                }))
              }
              onCompleteFocusBlock={(mode, minutes, taskId) => {
                const linkedTask = tasks.find((t) => t.id === taskId) || null;
                const session: FocusSession = {
                  id: genId('fs'),
                  taskId,
                  taskTitle: linkedTask?.title || null,
                  mode,
                  durationMinutes: minutes,
                  completedAt: new Date().toISOString(),
                };
                setFocusSessions((prev) => [session, ...prev]);

                if (mode === 'focus' && taskId) {
                  setTasks((prev) =>
                    prev.map((t) =>
                      t.id === taskId
                        ? { ...t, timeSpentMinutes: (t.timeSpentMinutes || 0) + minutes }
                        : t
                    )
                  );
                }

                const notif: NotificationItem = {
                  id: genId('notif'),
                  key: `focus:${Date.now()}`,
                  kind: 'focus_break',
                  title:
                    mode === 'focus'
                      ? 'Focus Block Complete — Time for a Break'
                      : 'Break Finished — Ready for Next Focus Block',
                  message:
                    mode === 'focus'
                      ? `Logged ${minutes} minutes${linkedTask ? ` on "${linkedTask.title}"` : ''}.`
                      : 'Start your next deep work block when ready.',
                  createdAt: new Date().toISOString(),
                  read: false,
                };
                setNotifications((prev) => [notif, ...prev]);
                setActiveAlarmBanner(notif);

                if (preferences.notifications.soundEnabled) {
                  playAlarmSound(
                    preferences.notifications.alarmSound,
                    preferences.notifications.alarmVolume,
                    false
                  );
                }
              }}
              onToggleCompleteTask={handleToggleComplete}
              onAssignEisenhower={(taskId, quadrant: EisenhowerQuadrant) => {
                const patch: Partial<TaskItem> =
                  quadrant === 'do_first'
                    ? { priority: 'urgent', important: true }
                    : quadrant === 'schedule'
                    ? { priority: 'medium', important: true }
                    : quadrant === 'delegate'
                    ? { priority: 'high', important: false }
                    : { priority: 'low', important: false };
                setTasks((prev) =>
                  prev.map((t) =>
                    t.id === taskId ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t
                  )
                );
              }}
              onEditTask={(t) => {
                setEditingTask(t);
                setTaskModalOpen(true);
              }}
            />
          )}

          {activeView === 'analytics' && (
            <AnalyticsView
              tasks={tasks}
              categories={categories}
              focusSessions={focusSessions}
              dailyGoal={preferences.dailyGoal}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              preferences={preferences}
              onUpdatePreferences={setPreferences}
              categories={categories}
              onAddCategory={(cat) => setCategories((prev) => [...prev, cat])}
              onDeleteCategory={(id) => {
                setCategories((prev) => prev.filter((c) => c.id !== id));
              }}
              tasks={tasks}
              savedFilters={savedFilters}
              focusSessions={focusSessions}
              onImportTasks={(imported, mode) => {
                if (mode === 'replace') {
                  setTasks(imported);
                } else {
                  setTasks((prev) => {
                    const existingIds = new Set(prev.map((t) => t.id));
                    const fresh = imported.map((t) =>
                      existingIds.has(t.id) ? { ...t, id: genId('imp') } : t
                    );
                    return [...fresh, ...prev];
                  });
                }
              }}
              onRestoreBackup={(payload: AppBackupPayload) => {
                setTasks(payload.tasks);
                if (Array.isArray(payload.categories) && payload.categories.length > 0) {
                  setCategories(payload.categories);
                }
                if (Array.isArray(payload.savedFilters)) {
                  setSavedFilters(payload.savedFilters);
                }
                if (Array.isArray(payload.focusSessions)) {
                  setFocusSessions(payload.focusSessions);
                }
                if (payload.preferences) {
                  setPreferences({ ...DEFAULT_PREFERENCES, ...payload.preferences });
                }
              }}
              onClearAllData={async () => {
                await clearAllWorkspaceData();
                setTasks([]);
                setNotifications([]);
                setFocusSessions([]);
                setSavedFilters([]);
                setFiredKeys([]);
                showToast('Workspace cleared.');
              }}
              notificationPermission={notifPermission}
              onRequestNotificationPermission={handleRequestNotificationPermission}
              onSendTestNotification={handleSendTestNotification}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Modals & Overlays */}
      <TaskModal
        open={taskModalOpen}
        initialTask={editingTask}
        defaultDueDate={modalDefaultDueDate}
        categories={categories}
        onClose={() => setTaskModalOpen(false)}
        onSave={handleSaveTask}
      />

      <NotificationCenter
        open={notifCenterOpen}
        notifications={notifications}
        onClose={() => setNotifCenterOpen(false)}
        onMarkRead={(id) =>
          setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
        }
        onMarkAllRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
        }
        onClearAll={() => setNotifications([])}
        onSnoozeTask={handleSnoozeTask}
        onOpenSettings={() => setActiveView('settings')}
      />

      <CommandPalette
        open={commandOpen}
        tasks={tasks}
        onClose={() => setCommandOpen(false)}
        onNavigate={setActiveView}
        onNewTask={() => {
          setEditingTask(null);
          setModalDefaultDueDate(undefined);
          setTaskModalOpen(true);
        }}
        onEditTask={(t) => {
          setEditingTask(t);
          setTaskModalOpen(true);
        }}
        onSetTheme={(theme) => setPreferences((prev) => ({ ...prev, theme }))}
      />

      {/* Offline Indicator */}
      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white shadow-lg">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline Mode — Local storage active</span>
        </div>
      )}

      {/* Undo Delete & Feedback Toasts */}
      <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2">
        {deletedUndoStack.length > 0 && (
          <div
            role="status"
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-medium shadow-xl"
          >
            <span>
              Deleted {deletedUndoStack[deletedUndoStack.length - 1].length}{' '}
              {deletedUndoStack[deletedUndoStack.length - 1].length === 1 ? 'task' : 'tasks'}
            </span>
            <button
              type="button"
              onClick={handleUndoDelete}
              className="font-semibold underline underline-offset-2 text-[var(--accent-primary)] dark:text-violet-700 cursor-pointer"
            >
              Undo
            </button>
            <button
              type="button"
              onClick={() => setDeletedUndoStack([])}
              aria-label="Dismiss undo prompt"
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {toast && (
          <div
            role="status"
            className={`px-4 py-2.5 rounded-xl text-xs font-medium shadow-lg border ${
              toast.tone === 'error'
                ? 'bg-red-600 text-white border-red-700'
                : 'bg-white dark:bg-[#161A23] text-neutral-900 dark:text-neutral-100 border-neutral-200 dark:border-neutral-700'
            }`}
          >
            {toast.message}
          </div>
        )}
      </div>
    </div>
  );
}
