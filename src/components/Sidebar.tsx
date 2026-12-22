import React from 'react';
import {
  BarChart3,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  Inbox,
  LayoutDashboard,
  Plus,
  Settings,
  SlidersHorizontal,
  Sun,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import type { ActiveView, SavedFilter, UserPreferences } from '../types/taskflow';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  counts: {
    myDay: number;
    upcoming: number;
    inbox: number;
    completed: number;
  };
  savedFilters: SavedFilter[];
  onApplySavedFilter: (filter: SavedFilter) => void;
  onDeleteSavedFilter: (id: string) => void;
  onNewTask: () => void;
  preferences: UserPreferences;
}

const AVATAR_SRC = '/src/assets/images/avatar_taskflow_user_1797335683665.jpg';

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  counts,
  savedFilters,
  onApplySavedFilter,
  onDeleteSavedFilter,
  onNewTask,
  preferences,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = React.useState(false);
  const [imgError, setImgError] = React.useState(false);

  const navItems: {
    id: ActiveView;
    label: string;
    icon: React.ReactNode;
    count?: number;
    shortcut: string;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4 shrink-0" />, shortcut: '1' },
    { id: 'my_day', label: 'My Day', icon: <Sun className="w-4 h-4 shrink-0" />, count: counts.myDay, shortcut: '2' },
    { id: 'upcoming', label: 'Upcoming', icon: <CalendarClock className="w-4 h-4 shrink-0" />, count: counts.upcoming, shortcut: '3' },
    { id: 'inbox', label: 'Inbox', icon: <Inbox className="w-4 h-4 shrink-0" />, count: counts.inbox, shortcut: '4' },
    { id: 'calendar', label: 'Calendar', icon: <Calendar className="w-4 h-4 shrink-0" />, shortcut: '5' },
    { id: 'kanban', label: 'Kanban', icon: <Columns3 className="w-4 h-4 shrink-0" />, shortcut: '6' },
    { id: 'focus_matrix', label: 'Focus & Matrix', icon: <Timer className="w-4 h-4 shrink-0" />, shortcut: '7' },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4 shrink-0" />, shortcut: '8' },
    { id: 'completed', label: 'Completed', icon: <CheckCircle2 className="w-4 h-4 shrink-0" />, count: counts.completed, shortcut: '9' },
  ];

  const handleNav = (id: ActiveView) => {
    onSelectView(id);
    onCloseMobile();
  };

  const initials = (preferences.userName || 'User')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const content = (
    <div className="flex flex-col h-full bg-white dark:bg-[#11141C] border-r border-neutral-200 dark:border-neutral-800/80 select-none">
      {/* Brand header */}
      <div className="flex items-center justify-between h-14 px-4 border-b border-neutral-200 dark:border-neutral-800/80">
        {!collapsed && (
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="font-display font-bold tracking-tight text-base text-neutral-900 dark:text-neutral-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] rounded"
          >
            TASKFLOW
          </button>
        )}
        <div className="flex items-center gap-1 ml-auto">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800/70 transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Add CTA */}
      <div className="p-3">
        <button
          type="button"
          onClick={() => {
            onNewTask();
            onCloseMobile();
          }}
          aria-label="Create new task"
          className={`w-full inline-flex items-center justify-center gap-2 rounded-lg bg-accent font-medium text-sm transition-colors cursor-pointer whitespace-nowrap ${
            collapsed ? 'h-9 px-0' : 'h-9 px-3'
          }`}
        >
          <Plus className="w-4 h-4 shrink-0" />
          {!collapsed && <span>New Task</span>}
        </button>
      </div>

      {/* Primary navigation */}
      <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-2.5 space-y-0.5">
        {navItems.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              title={collapsed ? `${item.label} (${item.shortcut})` : undefined}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-accent-soft text-accent'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/60 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                {item.icon}
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && typeof item.count === 'number' && item.count > 0 && (
                <span className="text-xs font-mono tabular-nums text-neutral-400 dark:text-neutral-500">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}

        {/* Saved Filters */}
        {!collapsed && savedFilters.length > 0 && (
          <div className="pt-5 pb-2">
            <div className="px-2.5 pb-1.5 text-xs font-medium text-neutral-400 dark:text-neutral-500">
              Saved Filters
            </div>
            <div className="space-y-0.5">
              {savedFilters.map((sf) => (
                <div
                  key={sf.id}
                  className="group flex items-center justify-between rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800/60 pr-1"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onApplySavedFilter(sf);
                      onCloseMobile();
                    }}
                    className="flex-1 flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 text-left truncate cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 shrink-0 text-neutral-400" />
                    <span className="truncate">{sf.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSavedFilter(sf.id)}
                    aria-label={`Delete saved filter ${sf.name}`}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded text-neutral-400 hover:text-red-500 transition-opacity"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* Bottom utilities */}
      <div className="p-2.5 border-t border-neutral-200 dark:border-neutral-800/80 space-y-1">
        {!isInstalled && isInstallable && (
          <button
            type="button"
            onClick={install}
            className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-accent bg-accent-soft hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">Install App</span>}
          </button>
        )}

        {!isInstalled && !isInstallable && isIOS && (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800/60 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">Install on iOS</span>}
          </button>
        )}

        <button
          type="button"
          onClick={() => handleNav('settings')}
          aria-current={activeView === 'settings' ? 'page' : undefined}
          className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
            activeView === 'settings'
              ? 'bg-accent-soft text-accent'
              : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/60 hover:text-neutral-900 dark:hover:text-neutral-100'
          }`}
        >
          <Settings className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="truncate">Settings &amp; Data</span>}
        </button>

        {/* User profile */}
        <button
          type="button"
          onClick={() => handleNav('settings')}
          className="w-full flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800/60 transition-colors text-left cursor-pointer"
        >
          {!imgError ? (
            <img
              src={AVATAR_SRC}
              alt={`${preferences.userName} profile avatar`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-8 h-8 rounded-full object-cover shrink-0 border border-neutral-200 dark:border-neutral-700"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-accent-soft text-accent flex items-center justify-center text-xs font-semibold shrink-0">
              {initials}
            </div>
          )}
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                {preferences.userName}
              </div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                {preferences.userRole}
              </div>
            </div>
          )}
        </button>
      </div>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-800 p-6 shadow-xl">
            <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              Install TASKFLOW on iOS
            </h3>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              1. Tap the <strong>Share</strong> icon in Safari.<br />
              2. Scroll down and select <strong>Add to Home Screen</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full rounded-lg bg-accent py-2 text-sm font-medium"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:block lg:sticky lg:top-0 lg:h-screen shrink-0 transition-[width] duration-200 ${
          collapsed ? 'w-[68px]' : 'w-[252px]'
        }`}
      >
        {content}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-[264px] max-w-[85vw] h-full z-10">{content}</div>
        </div>
      )}
    </>
  );
};
