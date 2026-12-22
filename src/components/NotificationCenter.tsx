import React, { useState } from 'react';
import { Bell, BellOff, Check, CheckCheck, Clock, Info, Trash2, X } from 'lucide-react';
import type { NotificationItem } from '../types/taskflow';

interface NotificationCenterProps {
  open: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onSnoozeTask: (taskId: string, minutes: 5 | 10 | 15 | 30) => void;
  onOpenSettings: () => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  open,
  notifications,
  onClose,
  onMarkRead,
  onMarkAllRead,
  onClearAll,
  onSnoozeTask,
  onOpenSettings,
}) => {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  if (!open) return null;

  const visible =
    filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Notification Center"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 w-full max-w-md h-full bg-white dark:bg-[#11141C] border-l border-neutral-200 dark:border-neutral-800 flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-accent" />
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-50">
              Notification Center
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Notification Center"
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-2.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-neutral-100 dark:bg-[#161A23]">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                filter === 'all'
                  ? 'bg-white dark:bg-[#222836] text-neutral-900 dark:text-neutral-100'
                  : 'text-neutral-500'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                filter === 'unread'
                  ? 'bg-white dark:bg-[#222836] text-neutral-900 dark:text-neutral-100'
                  : 'text-neutral-500'
              }`}
            >
              Unread ({notifications.filter((n) => !n.read).length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs font-medium text-accent hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Mark all read</span>
            </button>
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                aria-label="Clear all notifications"
                className="p-1 text-neutral-400 hover:text-red-500 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {visible.length === 0 ? (
            <div className="py-16 text-center">
              <BellOff className="w-8 h-8 text-neutral-300 dark:text-neutral-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                No notifications
              </p>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                Task reminders, deadline alerts, and daily summaries appear here.
              </p>
            </div>
          ) : (
            visible.map((item) => (
              <div
                key={item.id}
                className={`p-3.5 rounded-xl border transition-colors ${
                  item.read
                    ? 'bg-neutral-50/70 dark:bg-[#0B0D12] border-neutral-200/70 dark:border-neutral-800/70 opacity-80'
                    : 'bg-white dark:bg-[#161A23] border-neutral-200 dark:border-neutral-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                    {item.title}
                  </div>
                  {!item.read && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(item.id)}
                      aria-label={`Mark "${item.title}" read`}
                      className="text-[11px] font-medium text-accent hover:underline inline-flex items-center gap-0.5 shrink-0 cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      Read
                    </button>
                  )}
                </div>
                <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-300">
                  {item.message}
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px] text-neutral-400 font-mono">
                  <span>{new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  {item.taskId && (
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {([5, 10, 15, 30] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            onSnoozeTask(item.taskId!, m);
                            onMarkRead(item.id);
                          }}
                          className="px-1.5 py-0.5 rounded border border-neutral-200 dark:border-neutral-700 hover:border-[var(--accent-primary)] text-neutral-600 dark:text-neutral-300 cursor-pointer"
                        >
                          +{m}m
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0B0D12] space-y-2.5">
          <div className="flex items-start gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              Browser timers run while TASKFLOW is open or installed as a PWA. Closed browser tabs
              cannot guarantee OS-level background alarms.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="w-full h-8 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-white dark:hover:bg-[#161A23] cursor-pointer"
          >
            Notification &amp; Alarm Preferences
          </button>
        </div>
      </aside>
    </div>
  );
};
