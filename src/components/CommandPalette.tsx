import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Columns3,
  Inbox,
  LayoutDashboard,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import type { ActiveView, TaskItem, ThemeMode } from '../types/taskflow';

interface CommandPaletteProps {
  open: boolean;
  tasks: TaskItem[];
  onClose: () => void;
  onNavigate: (view: ActiveView) => void;
  onNewTask: () => void;
  onEditTask: (task: TaskItem) => void;
  onSetTheme: (theme: ThemeMode) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  tasks,
  onClose,
  onNavigate,
  onNewTask,
  onEditTask,
  onSetTheme,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  if (!open) return null;

  const q = query.trim().toLowerCase();

  const actions = [
    {
      id: 'new-task',
      label: 'Create New Task',
      hint: 'N',
      icon: <Plus className="w-4 h-4" />,
      run: () => {
        onClose();
        onNewTask();
      },
    },
    {
      id: 'nav-dashboard',
      label: 'Go to Dashboard',
      hint: '1',
      icon: <LayoutDashboard className="w-4 h-4" />,
      run: () => {
        onNavigate('dashboard');
        onClose();
      },
    },
    {
      id: 'nav-myday',
      label: 'Go to My Day',
      hint: '2',
      icon: <Sun className="w-4 h-4" />,
      run: () => {
        onNavigate('my_day');
        onClose();
      },
    },
    {
      id: 'nav-inbox',
      label: 'Go to Inbox',
      hint: '4',
      icon: <Inbox className="w-4 h-4" />,
      run: () => {
        onNavigate('inbox');
        onClose();
      },
    },
    {
      id: 'nav-calendar',
      label: 'Go to Calendar',
      hint: '5',
      icon: <Calendar className="w-4 h-4" />,
      run: () => {
        onNavigate('calendar');
        onClose();
      },
    },
    {
      id: 'nav-kanban',
      label: 'Go to Kanban Board',
      hint: '6',
      icon: <Columns3 className="w-4 h-4" />,
      run: () => {
        onNavigate('kanban');
        onClose();
      },
    },
    {
      id: 'nav-focus',
      label: 'Go to Focus & Eisenhower Matrix',
      hint: '7',
      icon: <Timer className="w-4 h-4" />,
      run: () => {
        onNavigate('focus_matrix');
        onClose();
      },
    },
    {
      id: 'nav-analytics',
      label: 'Go to Analytics',
      hint: '8',
      icon: <BarChart3 className="w-4 h-4" />,
      run: () => {
        onNavigate('analytics');
        onClose();
      },
    },
    {
      id: 'nav-completed',
      label: 'Go to Completed & Archive',
      hint: '9',
      icon: <CheckCircle2 className="w-4 h-4" />,
      run: () => {
        onNavigate('completed');
        onClose();
      },
    },
    {
      id: 'nav-settings',
      label: 'Open Settings & Data Management',
      hint: ',',
      icon: <Settings className="w-4 h-4" />,
      run: () => {
        onNavigate('settings');
        onClose();
      },
    },
    {
      id: 'theme-dark',
      label: 'Switch Theme: Deep Charcoal (Dark)',
      hint: '',
      icon: <Moon className="w-4 h-4" />,
      run: () => {
        onSetTheme('dark');
        onClose();
      },
    },
    {
      id: 'theme-light',
      label: 'Switch Theme: Soft Off-White (Light)',
      hint: '',
      icon: <Sun className="w-4 h-4" />,
      run: () => {
        onSetTheme('light');
        onClose();
      },
    },
  ].filter((a) => !q || a.label.toLowerCase().includes(q));

  const matchingTasks = q
    ? tasks
        .filter((t) => t.status !== 'archived' && t.title.toLowerCase().includes(q))
        .slice(0, 6)
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-black/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
          <Search className="w-4 h-4 text-neutral-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command, view, or task title..."
            aria-label="Command palette search"
            autoFocus
            className="flex-1 text-sm bg-transparent text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2 space-y-3">
          {actions.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[11px] font-medium text-neutral-400">
                Actions &amp; Views
              </div>
              {actions.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  onClick={action.run}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800/70 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="text-neutral-400">{action.icon}</span>
                    <span>{action.label}</span>
                  </span>
                  {action.hint && (
                    <kbd className="text-[11px] font-mono text-neutral-400 border border-neutral-200 dark:border-neutral-700 rounded px-1.5 py-0.5">
                      {action.hint}
                    </kbd>
                  )}
                </button>
              ))}
            </div>
          )}

          {matchingTasks.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[11px] font-medium text-neutral-400">
                Matching Tasks
              </div>
              {matchingTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => {
                    onEditTask(task);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800/70 cursor-pointer text-left"
                >
                  <span className="truncate">{task.title}</span>
                  <span className="text-xs font-mono text-neutral-400 shrink-0">
                    {task.dueDate || 'No date'}
                  </span>
                </button>
              ))}
            </div>
          )}

          {actions.length === 0 && matchingTasks.length === 0 && (
            <div className="py-8 text-center text-xs text-neutral-400">
              No matching commands or tasks found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
