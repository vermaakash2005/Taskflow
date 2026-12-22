export type Priority = 'urgent' | 'high' | 'medium' | 'low';

export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'archived';

export type RecurrenceFrequency = 'none' | 'daily' | 'weekly' | 'monthly' | 'custom';

export interface RecurrenceRule {
  frequency: RecurrenceFrequency;
  interval: number; // e.g., every N days/weeks/months
  customUnit?: 'days' | 'weeks';
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  categoryId: string;
  important: boolean; // Used with urgent/high priority for Eisenhower Matrix
  startDate: string | null; // YYYY-MM-DD
  dueDate: string | null; // YYYY-MM-DD
  dueTime: string | null; // HH:mm
  reminderEnabled: boolean;
  reminderAt: string | null; // ISO timestamp or YYYY-MM-DDTHH:mm
  snoozedUntil: string | null; // ISO timestamp
  recurrence: RecurrenceRule;
  subtasks: Subtask[];
  timeSpentMinutes: number;
  estimatedMinutes: number;
  order: number;
  inMyDay: boolean;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface CategoryItem {
  id: string;
  name: string;
  color: string; // Hex color
  icon: string; // Lucide icon key
}

export type SortOption = 'manual' | 'newest' | 'oldest' | 'priority' | 'deadline';

export type DueDateFilter = 'all' | 'today' | 'week' | 'no_date';

export interface FilterState {
  search: string;
  priority: Priority | 'all';
  categoryId: string | 'all';
  status: 'all' | 'active' | 'completed';
  dueDate: DueDateFilter;
  overdueOnly: boolean;
  sortBy: SortOption;
}

export interface SavedFilter {
  id: string;
  name: string;
  filter: FilterState;
  createdAt: string;
}

export type AlarmSoundId = 'chime' | 'crystal' | 'pulse' | 'gong' | 'digital';

export interface NotificationPreferences {
  enabled: boolean;
  soundEnabled: boolean;
  alarmSound: AlarmSoundId;
  alarmVolume: number; // 0 to 1
  deadlineLeadMinutes: number; // 0 = off, 15, 30, 60, 1440
  overdueAlertsEnabled: boolean;
  upcomingDeadlineAlertsEnabled: boolean;
  morningSummaryEnabled: boolean;
  morningSummaryTime: string; // HH:mm
  eveningReminderEnabled: boolean;
  eveningReminderTime: string; // HH:mm
  browserPushEnabled: boolean;
}

export type NotificationKind =
  | 'task_reminder'
  | 'deadline_upcoming'
  | 'overdue_alert'
  | 'morning_summary'
  | 'evening_summary'
  | 'focus_break';

export interface NotificationItem {
  id: string;
  key: string; // Deduplication key
  kind: NotificationKind;
  title: string;
  message: string;
  taskId?: string;
  createdAt: string;
  read: boolean;
  snoozedUntil?: string | null;
}

export interface FocusSession {
  id: string;
  taskId: string | null;
  taskTitle: string | null;
  mode: 'focus' | 'short_break' | 'long_break';
  durationMinutes: number;
  completedAt: string;
}

export type ActiveView =
  | 'dashboard'
  | 'my_day'
  | 'upcoming'
  | 'inbox'
  | 'calendar'
  | 'kanban'
  | 'completed'
  | 'analytics'
  | 'focus_matrix'
  | 'settings';

export type ThemeMode = 'dark' | 'light' | 'system';

export type AccentPreset = 'violet' | 'cyan' | 'indigo' | 'emerald' | 'amber';

export type DashboardLayout = 'balanced' | 'focus' | 'compact';

export type TaskDensity = 'comfortable' | 'compact';

export interface UserPreferences {
  userName: string;
  userRole: string;
  theme: ThemeMode;
  accent: AccentPreset;
  dashboardLayout: DashboardLayout;
  density: TaskDensity;
  dailyGoal: number;
  sidebarCollapsed: boolean;
  pomodoroFocusMinutes: number;
  pomodoroShortBreakMinutes: number;
  pomodoroLongBreakMinutes: number;
  startOfWeek: 'monday' | 'sunday';
  notifications: NotificationPreferences;
}

export interface AppBackupPayload {
  version: number;
  exportedAt: string;
  tasks: TaskItem[];
  categories: CategoryItem[];
  savedFilters: SavedFilter[];
  focusSessions: FocusSession[];
  preferences: UserPreferences;
}
