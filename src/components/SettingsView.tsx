import React, { useState } from 'react';
import {
  Bell,
  Download,
  Info,
  Keyboard,
  Palette,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import type {
  AccentPreset,
  AlarmSoundId,
  AppBackupPayload,
  CategoryItem,
  DashboardLayout,
  FocusSession,
  SavedFilter,
  TaskDensity,
  TaskItem,
  ThemeMode,
  UserPreferences,
} from '../types/taskflow';
import { ALARM_SOUND_OPTIONS, playAlarmSound } from '../utils/audioAlarms';
import { exportTasksToCsv, validateAndNormalizeImportedTasks } from '../utils/taskLogic';
import { ACCENT_PRESETS, CATEGORY_ICON_OPTIONS, CategoryIcon } from './CategoryIcon';

interface SettingsViewProps {
  preferences: UserPreferences;
  onUpdatePreferences: (next: UserPreferences) => void;
  categories: CategoryItem[];
  onAddCategory: (cat: CategoryItem) => void;
  onDeleteCategory: (id: string) => void;
  tasks: TaskItem[];
  savedFilters: SavedFilter[];
  focusSessions: FocusSession[];
  onImportTasks: (tasks: TaskItem[], mode: 'merge' | 'replace') => void;
  onRestoreBackup: (payload: AppBackupPayload) => void;
  onClearAllData: () => void;
  notificationPermission: NotificationPermission | 'unsupported';
  onRequestNotificationPermission: () => Promise<void>;
  onSendTestNotification: () => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

const COLOR_SWATCHES = ['#7C3AED', '#0891B2', '#4F46E5', '#059669', '#D97706', '#DC2626'];

export const SettingsView: React.FC<SettingsViewProps> = ({
  preferences,
  onUpdatePreferences,
  categories,
  onAddCategory,
  onDeleteCategory,
  tasks,
  savedFilters,
  focusSessions,
  onImportTasks,
  onRestoreBackup,
  onClearAllData,
  notificationPermission,
  onRequestNotificationPermission,
  onSendTestNotification,
  onToast,
}) => {
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(COLOR_SWATCHES[0]);
  const [newCatIcon, setNewCatIcon] = useState('Briefcase');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);

  const updateNotif = (patch: Partial<UserPreferences['notifications']>) => {
    onUpdatePreferences({
      ...preferences,
      notifications: {
        ...preferences.notifications,
        ...patch,
      },
    });
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    downloadFile(
      JSON.stringify(tasks, null, 2),
      `taskflow-tasks-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
    onToast('Tasks exported as JSON.');
  };

  const handleExportCsv = () => {
    const csv = exportTasksToCsv(tasks, categories);
    downloadFile(
      csv,
      `taskflow-tasks-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8;'
    );
    onToast('Tasks exported as CSV.');
  };

  const handleDownloadFullBackup = () => {
    const backup: AppBackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      tasks,
      categories,
      savedFilters,
      focusSessions,
      preferences,
    };
    downloadFile(
      JSON.stringify(backup, null, 2),
      `taskflow-full-backup-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
    onToast('Full workspace backup downloaded.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportErrors([]);

    try {
      const text = await file.text();
      // Check if full backup payload
      if (text.trim().startsWith('{')) {
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object' && parsed.version && parsed.preferences && Array.isArray(parsed.tasks)) {
          onRestoreBackup(parsed as AppBackupPayload);
          onToast(`Restored backup with ${parsed.tasks.length} tasks.`);
          return;
        }
      }

      const result = validateAndNormalizeImportedTasks(
        text,
        categories,
        () => `imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      );
      if (!result.valid) {
        setImportErrors(result.errors);
        onToast('Import validation failed. Check errors below.', 'error');
        return;
      }
      onImportTasks(result.tasks, importMode);
      if (result.errors.length > 0) setImportErrors(result.errors);
      onToast(`Imported ${result.tasks.length} tasks (${importMode}).`);
    } catch {
      setImportErrors(['Could not read the selected file.']);
      onToast('Import failed.', 'error');
    }
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    onAddCategory({
      id: `cat-${Date.now()}`,
      name: newCatName.trim(),
      color: newCatColor,
      icon: newCatIcon,
    });
    setNewCatName('');
    onToast('Category added.');
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
          Settings, Personalization &amp; Data
        </h1>
        <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">
          All preferences, alarms, and backups stay strictly on your device.
        </p>
      </div>

      {/* Profile & Daily Goals */}
      <section className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
        <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
          Profile &amp; Goals
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="pref-name" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
              Display Name
            </label>
            <input
              id="pref-name"
              type="text"
              value={preferences.userName}
              onChange={(e) => onUpdatePreferences({ ...preferences, userName: e.target.value })}
              className="w-full h-9 px-3 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100"
            />
          </div>
          <div>
            <label htmlFor="pref-role" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
              Role / Focus Label
            </label>
            <input
              id="pref-role"
              type="text"
              value={preferences.userRole}
              onChange={(e) => onUpdatePreferences({ ...preferences, userRole: e.target.value })}
              className="w-full h-9 px-3 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100"
            />
          </div>
          <div>
            <label htmlFor="pref-goal" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
              Daily Task Goal
            </label>
            <input
              id="pref-goal"
              type="number"
              min={1}
              max={50}
              value={preferences.dailyGoal}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  dailyGoal: Math.max(1, Number(e.target.value) || 5),
                })
              }
              className="w-full h-9 px-3 rounded-lg text-sm font-mono bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100"
            />
          </div>
          <div>
            <label htmlFor="pref-week" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
              Start of Week
            </label>
            <select
              id="pref-week"
              value={preferences.startOfWeek}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  startOfWeek: e.target.value as 'monday' | 'sunday',
                })
              }
              className="w-full h-9 px-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100"
            >
              <option value="monday">Monday</option>
              <option value="sunday">Sunday</option>
            </select>
          </div>
        </div>
      </section>

      {/* Appearance & Layout */}
      <section className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 p-5 space-y-5">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-accent" />
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            Appearance &amp; Workspace Layout
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <div className="text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-2">
              Theme Mode
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800">
              {(['dark', 'light', 'system'] as ThemeMode[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onUpdatePreferences({ ...preferences, theme: t })}
                  className={`flex-1 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
                    preferences.theme === t
                      ? 'bg-white dark:bg-[#222836] text-neutral-900 dark:text-neutral-50 shadow-xs'
                      : 'text-neutral-500'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-2">
              Task Density
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800">
              {(['comfortable', 'compact'] as TaskDensity[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onUpdatePreferences({ ...preferences, density: d })}
                  className={`flex-1 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
                    preferences.density === d
                      ? 'bg-white dark:bg-[#222836] text-neutral-900 dark:text-neutral-50 shadow-xs'
                      : 'text-neutral-500'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-2">
              Dashboard Layout
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800">
              {(['balanced', 'focus', 'compact'] as DashboardLayout[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => onUpdatePreferences({ ...preferences, dashboardLayout: l })}
                  className={`flex-1 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
                    preferences.dashboardLayout === l
                      ? 'bg-white dark:bg-[#222836] text-neutral-900 dark:text-neutral-50 shadow-xs'
                      : 'text-neutral-500'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-2">
            Accent Color
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {(Object.keys(ACCENT_PRESETS) as AccentPreset[]).map((key) => {
              const preset = ACCENT_PRESETS[key];
              const active = preferences.accent === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onUpdatePreferences({ ...preferences, accent: key })}
                  className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-2 cursor-pointer ${
                    active
                      ? 'border-[var(--accent-primary)] bg-accent-soft text-neutral-900 dark:text-neutral-50'
                      : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: preset.primary }}
                  />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Smart Notifications & Alarm System */}
      <section className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-accent" />
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              Smart Notifications &amp; Alarms
            </h2>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 cursor-pointer">
            <input
              type="checkbox"
              checked={preferences.notifications.enabled}
              onChange={(e) => updateNotif({ enabled: e.target.checked })}
              className="w-4 h-4 accent-[var(--accent-primary)]"
            />
            <span>Enable Global Reminders</span>
          </label>
        </div>

        {/* Browser permission & service worker status */}
        <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#0B0D12] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
              Browser Push Notifications:{' '}
              <span className="font-mono capitalize">{notificationPermission}</span>
            </div>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
              Grant permission so TASKFLOW can show native desktop/mobile notifications via the
              Service Worker.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
              <button
                type="button"
                onClick={onRequestNotificationPermission}
                className="h-8 px-3.5 rounded-lg bg-accent text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                Enable Browser Alerts
              </button>
            )}
            <button
              type="button"
              onClick={onSendTestNotification}
              className="h-8 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-white dark:hover:bg-[#161A23] cursor-pointer whitespace-nowrap"
            >
              Test Alert
            </button>
          </div>
        </div>

        {/* Alarm Sound & Volume */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="alarm-sound" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
              Alarm Tone (Web Audio API)
            </label>
            <select
              id="alarm-sound"
              value={preferences.notifications.alarmSound}
              onChange={(e) => updateNotif({ alarmSound: e.target.value as AlarmSoundId })}
              className="w-full h-9 px-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100"
            >
              {ALARM_SOUND_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="alarm-vol" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
              Alarm Volume ({Math.round(preferences.notifications.alarmVolume * 100)}%)
            </label>
            <input
              id="alarm-vol"
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={preferences.notifications.alarmVolume}
              onChange={(e) => updateNotif({ alarmVolume: Number(e.target.value) })}
              className="w-full accent-[var(--accent-primary)]"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                playAlarmSound(
                  preferences.notifications.alarmSound,
                  preferences.notifications.alarmVolume,
                  true
                )
              }
              className="h-9 px-3.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-3.5 h-3.5 text-accent" />
              <span>Preview Sound</span>
            </button>

            <label className="inline-flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.notifications.soundEnabled}
                onChange={(e) => updateNotif({ soundEnabled: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent-primary)]"
              />
              <span>Audio On</span>
            </label>
          </div>
        </div>

        {/* Deadlines, Overdue, Morning & Evening Summaries */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-neutral-100 dark:border-neutral-800">
          <div className="space-y-3">
            <div>
              <label htmlFor="deadline-lead" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Remind Before Deadline
              </label>
              <select
                id="deadline-lead"
                value={preferences.notifications.deadlineLeadMinutes}
                onChange={(e) => updateNotif({ deadlineLeadMinutes: Number(e.target.value) })}
                className="w-full h-9 px-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100"
              >
                <option value={0}>Off</option>
                <option value={15}>15 minutes before</option>
                <option value={30}>30 minutes before</option>
                <option value={60}>1 hour before</option>
                <option value={1440}>1 day before</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.notifications.overdueAlertsEnabled}
                onChange={(e) => updateNotif({ overdueAlertsEnabled: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent-primary)]"
              />
              <span>Daily overdue task alerts</span>
            </label>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.notifications.morningSummaryEnabled}
                  onChange={(e) => updateNotif({ morningSummaryEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[var(--accent-primary)]"
                />
                <span>Daily Morning Summary</span>
              </label>
              <input
                type="time"
                aria-label="Morning summary time"
                value={preferences.notifications.morningSummaryTime}
                onChange={(e) => updateNotif({ morningSummaryTime: e.target.value })}
                className="h-8 px-2 rounded-md text-xs font-mono bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.notifications.eveningReminderEnabled}
                  onChange={(e) => updateNotif({ eveningReminderEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[var(--accent-primary)]"
                />
                <span>Evening Productivity Check-in</span>
              </label>
              <input
                type="time"
                aria-label="Evening reminder time"
                value={preferences.notifications.eveningReminderTime}
                onChange={(e) => updateNotif({ eveningReminderTime: e.target.value })}
                className="h-8 px-2 rounded-md text-xs font-mono bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800"
              />
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2 text-xs text-neutral-500 dark:text-neutral-400 pt-2 border-t border-neutral-100 dark:border-neutral-800">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-neutral-400" />
          <p>
            <strong>Background Reliability Note:</strong> Standard browser timers only execute
            while the tab or installed PWA is active. TASKFLOW uses persistent deduplication keys
            so pending reminders catch up immediately on reopen without duplicate alarms, and uses
            Service Worker notifications where supported. Audio never autoplays before your first
            click.
          </p>
        </div>
      </section>

      {/* Custom Categories */}
      <section className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
        <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
          Categories &amp; Color Labels
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between px-3 py-2 rounded-lg bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800"
            >
              <span className="inline-flex items-center gap-2.5 text-sm text-neutral-800 dark:text-neutral-200">
                <CategoryIcon name={cat.icon} color={cat.color} className="w-4 h-4" />
                <span>{cat.name}</span>
              </span>
              {categories.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteCategory(cat.id)}
                  aria-label={`Delete category ${cat.name}`}
                  className="p-1 text-neutral-400 hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={handleCreateCategory} className="flex flex-wrap items-center gap-2 pt-2">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="New category name..."
            aria-label="New category name"
            className="flex-1 min-w-[160px] h-9 px-3 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800"
          />
          <select
            aria-label="Category icon"
            value={newCatIcon}
            onChange={(e) => setNewCatIcon(e.target.value)}
            className="h-9 px-2.5 rounded-lg text-xs bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800"
          >
            {CATEGORY_ICON_OPTIONS.map((i) => (
              <option key={i.id} value={i.id}>
                {i.label}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-1">
            {COLOR_SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setNewCatColor(c)}
                aria-label={`Pick color ${c}`}
                className={`w-6 h-6 rounded-full cursor-pointer ${
                  newCatColor === c ? 'ring-2 ring-offset-2 ring-neutral-500' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <button
            type="submit"
            className="h-9 px-3.5 rounded-lg bg-accent text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Category</span>
          </button>
        </form>
      </section>

      {/* Data Management & Backup */}
      <section className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
        <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
          Data Management, Export &amp; Backup
        </h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Tasks, notifications, and focus sessions are stored locally in IndexedDB; UI preferences
          are saved in LocalStorage. Zero data leaves your browser.
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="h-9 px-3.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-9 px-3.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadFullBackup}
            className="h-9 px-3.5 rounded-lg bg-accent text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Full Backup</span>
          </button>
        </div>

        <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex flex-wrap items-center gap-3">
          <select
            aria-label="Import merge behavior"
            value={importMode}
            onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
            className="h-9 px-2.5 rounded-lg text-xs bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800"
          >
            <option value="merge">Merge with existing tasks</option>
            <option value="replace">Replace existing tasks</option>
          </select>

          <label className="h-9 px-3.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON / CSV / Backup</span>
            <input
              type="file"
              accept=".json,.csv,application/json,text/csv"
              onChange={handleImportFile}
              className="sr-only"
            />
          </label>
        </div>

        {importErrors.length > 0 && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-400 space-y-1">
            {importErrors.map((err, idx) => (
              <div key={idx}>{err}</div>
            ))}
          </div>
        )}

        <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            Clear all stored tasks, sessions, and notifications
          </span>
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="h-8 px-3 rounded-lg border border-red-500/40 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Workspace</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClear(false);
                }}
                className="h-8 px-3 rounded-lg bg-red-600 text-white text-xs font-medium cursor-pointer"
              >
                Confirm Clear All
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="h-8 px-2.5 text-xs text-neutral-500 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Keyboard Shortcuts */}
      <section className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 p-5">
        <div className="flex items-center gap-2 mb-3">
          <Keyboard className="w-4 h-4 text-accent" />
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            Keyboard Shortcuts
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          {[
            ['Ctrl / Cmd + K', 'Open Command Palette'],
            ['N', 'Create New Task'],
            ['/', 'Focus Task Search'],
            ['1 – 9', 'Switch Productivity Views'],
            ['Ctrl / Cmd + Z', 'Undo Last Deleted Task'],
            ['Esc', 'Close Modals & Drawers'],
          ].map(([keys, desc]) => (
            <div
              key={keys}
              className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200/70 dark:border-neutral-800/70"
            >
              <span className="text-neutral-600 dark:text-neutral-300">{desc}</span>
              <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-white dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200">
                {keys}
              </kbd>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
