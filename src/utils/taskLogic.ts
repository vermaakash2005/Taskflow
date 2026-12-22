import type {
  CategoryItem,
  FilterState,
  FocusSession,
  Priority,
  RecurrenceRule,
  TaskItem,
} from '../types/taskflow';

export const PRIORITY_WEIGHT: Record<Priority, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  urgent: 'Urgent',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export const DEFAULT_FILTER_STATE: FilterState = {
  search: '',
  priority: 'all',
  categoryId: 'all',
  status: 'all',
  dueDate: 'all',
  overdueOnly: false,
  sortBy: 'manual',
};

export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const dt = parseLocalDate(dateStr);
  dt.setDate(dt.getDate() + days);
  return toLocalDateString(dt);
}

export function addMonthsToDateStr(dateStr: string, months: number): string {
  const dt = parseLocalDate(dateStr);
  const targetMonth = dt.getMonth() + months;
  const origDay = dt.getDate();
  dt.setDate(1);
  dt.setMonth(targetMonth);
  const maxDay = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
  dt.setDate(Math.min(origDay, maxDay));
  return toLocalDateString(dt);
}

export function isTaskOverdue(task: TaskItem, now: Date = new Date()): boolean {
  if (task.status === 'completed' || task.status === 'archived') return false;
  if (!task.dueDate) return false;
  const todayStr = toLocalDateString(now);
  if (task.dueDate < todayStr) return true;
  if (task.dueDate === todayStr && task.dueTime) {
    const [hh, mm] = task.dueTime.split(':').map(Number);
    const deadline = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hh || 0,
      mm || 0,
      0,
      0
    );
    return now.getTime() > deadline.getTime();
  }
  return false;
}

export function isTaskDueToday(task: TaskItem, now: Date = new Date()): boolean {
  if (!task.dueDate) return false;
  return task.dueDate === toLocalDateString(now);
}

export function isTaskInMyDay(task: TaskItem, now: Date = new Date()): boolean {
  if (task.status === 'archived') return false;
  const todayStr = toLocalDateString(now);
  return (
    task.inMyDay ||
    task.dueDate === todayStr ||
    task.startDate === todayStr ||
    isTaskOverdue(task, now)
  );
}

export function computeNextOccurrenceDate(
  currentDueDate: string,
  recurrence: RecurrenceRule
): string | null {
  if (recurrence.frequency === 'none') return null;
  const interval = Math.max(1, recurrence.interval || 1);
  switch (recurrence.frequency) {
    case 'daily':
      return addDaysToDateStr(currentDueDate, interval);
    case 'weekly':
      return addDaysToDateStr(currentDueDate, interval * 7);
    case 'monthly':
      return addMonthsToDateStr(currentDueDate, interval);
    case 'custom':
      return addDaysToDateStr(
        currentDueDate,
        recurrence.customUnit === 'weeks' ? interval * 7 : interval
      );
    default:
      return null;
  }
}

export function createNextRecurringTask(
  completedTask: TaskItem,
  generateId: () => string,
  now: Date = new Date()
): TaskItem | null {
  if (completedTask.recurrence.frequency === 'none') return null;
  const baseDate = completedTask.dueDate || toLocalDateString(now);
  const nextDue = computeNextOccurrenceDate(baseDate, completedTask.recurrence);
  if (!nextDue) return null;

  const nextStart = completedTask.startDate
    ? computeNextOccurrenceDate(completedTask.startDate, completedTask.recurrence)
    : null;

  let nextReminderAt: string | null = null;
  if (completedTask.reminderAt && completedTask.reminderEnabled) {
    const timePart = completedTask.reminderAt.includes('T')
      ? completedTask.reminderAt.split('T')[1].slice(0, 5)
      : '09:00';
    nextReminderAt = `${nextDue}T${timePart}`;
  }

  const nowIso = now.toISOString();
  return {
    ...completedTask,
    id: generateId(),
    status: 'todo',
    startDate: nextStart,
    dueDate: nextDue,
    reminderAt: nextReminderAt,
    snoozedUntil: null,
    subtasks: completedTask.subtasks.map((st) => ({
      ...st,
      id: generateId(),
      completed: false,
    })),
    timeSpentMinutes: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
    completedAt: null,
  };
}

export function filterAndSortTasks(
  tasks: TaskItem[],
  filter: FilterState,
  now: Date = new Date()
): TaskItem[] {
  const query = filter.search.trim().toLowerCase();
  const todayStr = toLocalDateString(now);
  const weekEndStr = addDaysToDateStr(todayStr, 7);

  const filtered = tasks.filter((task) => {
    if (query) {
      const hay = `${task.title} ${task.description}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }

    if (filter.priority !== 'all' && task.priority !== filter.priority) {
      return false;
    }

    if (filter.categoryId !== 'all' && task.categoryId !== filter.categoryId) {
      return false;
    }

    if (filter.status === 'active') {
      if (task.status === 'completed' || task.status === 'archived') return false;
    } else if (filter.status === 'completed') {
      if (task.status !== 'completed') return false;
    }

    if (filter.overdueOnly && !isTaskOverdue(task, now)) {
      return false;
    }

    if (filter.dueDate === 'today') {
      if (task.dueDate !== todayStr) return false;
    } else if (filter.dueDate === 'week') {
      if (!task.dueDate || task.dueDate < todayStr || task.dueDate > weekEndStr) {
        return false;
      }
    } else if (filter.dueDate === 'no_date') {
      if (task.dueDate !== null) return false;
    }

    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (filter.sortBy) {
      case 'newest':
        return b.createdAt.localeCompare(a.createdAt);
      case 'oldest':
        return a.createdAt.localeCompare(b.createdAt);
      case 'priority': {
        const diff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
        if (diff !== 0) return diff;
        return a.order - b.order;
      }
      case 'deadline': {
        if (!a.dueDate && !b.dueDate) return a.order - b.order;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        const cmp = a.dueDate.localeCompare(b.dueDate);
        if (cmp !== 0) return cmp;
        return (a.dueTime || '23:59').localeCompare(b.dueTime || '23:59');
      }
      case 'manual':
      default:
        return a.order - b.order;
    }
  });

  return sorted;
}

export interface OverviewMetrics {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  completedToday: number;
  todayTotal: number;
  dailyProgressPercent: number;
}

export function computeOverviewMetrics(
  tasks: TaskItem[],
  dailyGoal: number,
  now: Date = new Date()
): OverviewMetrics {
  const nonArchived = tasks.filter((t) => t.status !== 'archived');
  const total = nonArchived.length;
  const completed = nonArchived.filter((t) => t.status === 'completed').length;
  const pending = nonArchived.filter(
    (t) => t.status === 'todo' || t.status === 'in_progress'
  ).length;
  const overdue = nonArchived.filter((t) => isTaskOverdue(t, now)).length;

  const todayStr = toLocalDateString(now);
  const completedToday = tasks.filter(
    (t) =>
      t.status === 'completed' &&
      t.completedAt &&
      toLocalDateString(new Date(t.completedAt)) === todayStr
  ).length;

  const todayTasks = nonArchived.filter((t) => isTaskInMyDay(t, now));
  const todayTotal = todayTasks.length;

  const target = Math.max(1, dailyGoal);
  const dailyProgressPercent = Math.min(100, Math.round((completedToday / target) * 100));

  return {
    total,
    completed,
    pending,
    overdue,
    completedToday,
    todayTotal,
    dailyProgressPercent,
  };
}

export function computeCompletionStreak(tasks: TaskItem[], now: Date = new Date()): number {
  const completedDates = new Set<string>();
  for (const t of tasks) {
    if (t.completedAt) {
      completedDates.add(toLocalDateString(new Date(t.completedAt)));
    }
  }
  if (completedDates.size === 0) return 0;

  const todayStr = toLocalDateString(now);
  let cursor = completedDates.has(todayStr) ? todayStr : addDaysToDateStr(todayStr, -1);

  let streak = 0;
  while (completedDates.has(cursor)) {
    streak += 1;
    cursor = addDaysToDateStr(cursor, -1);
  }
  return streak;
}

export interface ProductivityReport {
  score: number;
  streak: number;
  onTimeRate: number;
  goalAdherence: number;
  totalFocusMinutes: number;
  totalTaskMinutes: number;
  insight: string;
}

export function computeProductivityReport(
  tasks: TaskItem[],
  focusSessions: FocusSession[],
  dailyGoal: number,
  now: Date = new Date()
): ProductivityReport {
  const nonArchived = tasks.filter((t) => t.status !== 'archived');
  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const overdueCount = nonArchived.filter((t) => isTaskOverdue(t, now)).length;
  const activeCount = nonArchived.filter((t) => t.status !== 'completed').length;

  const metrics = computeOverviewMetrics(tasks, dailyGoal, now);
  const streak = computeCompletionStreak(tasks, now);

  // On-time ratio among completed tasks with due dates (or 100% if none)
  const completedWithDue = completedTasks.filter((t) => t.dueDate && t.completedAt);
  let onTimeCount = 0;
  for (const t of completedWithDue) {
    const doneDate = toLocalDateString(new Date(t.completedAt!));
    if (doneDate <= t.dueDate!) onTimeCount += 1;
  }
  const onTimeRate =
    completedWithDue.length > 0
      ? Math.round((onTimeCount / completedWithDue.length) * 100)
      : nonArchived.length > 0
      ? 100
      : 0;

  const goalAdherence = metrics.dailyProgressPercent;

  const totalFocusMinutes = focusSessions
    .filter((s) => s.mode === 'focus')
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const totalTaskMinutes = tasks.reduce((sum, t) => sum + (t.timeSpentMinutes || 0), 0);

  // Transparent composite score:
  // 40% daily goal adherence + 35% on-time rate + 25% active health (low overdue ratio)
  const overduePenalty = activeCount > 0 ? Math.min(1, overdueCount / activeCount) : 0;
  const healthScore = Math.round((1 - overduePenalty) * 100);
  const rawScore =
    nonArchived.length === 0
      ? 0
      : Math.round(goalAdherence * 0.4 + onTimeRate * 0.35 + healthScore * 0.25);
  const score = Math.max(0, Math.min(100, rawScore));

  let insight = 'Add a few tasks for today to start tracking your daily momentum.';
  if (overdueCount > 0) {
    insight = `Clear ${overdueCount} overdue ${
      overdueCount === 1 ? 'task' : 'tasks'
    } first to raise your on-time execution rate.`;
  } else if (metrics.completedToday >= dailyGoal) {
    insight = `Daily target reached (${metrics.completedToday}/${dailyGoal} completed). Consider scheduling tomorrow's top priority.`;
  } else if (streak >= 3) {
    insight = `${streak}-day completion streak active. Steady small completions compound over the week.`;
  } else if (totalFocusMinutes >= 25) {
    insight = `You have logged ${totalFocusMinutes} focus minutes. Batch similar tasks in a 25-minute block next.`;
  } else if (activeCount > 0) {
    insight = `Start a 25-minute Pomodoro session on your highest-priority task to build early momentum.`;
  }

  return {
    score,
    streak,
    onTimeRate,
    goalAdherence,
    totalFocusMinutes,
    totalTaskMinutes,
    insight,
  };
}

export interface ChartDayPoint {
  date: string;
  label: string;
  completed: number;
  created: number;
}

export function buildProductivitySeries(
  tasks: TaskItem[],
  days: number,
  now: Date = new Date()
): ChartDayPoint[] {
  const todayStr = toLocalDateString(now);
  const points: ChartDayPoint[] = [];

  const completedMap = new Map<string, number>();
  const createdMap = new Map<string, number>();

  for (const t of tasks) {
    const createdDate = toLocalDateString(new Date(t.createdAt));
    createdMap.set(createdDate, (createdMap.get(createdDate) || 0) + 1);
    if (t.completedAt) {
      const doneDate = toLocalDateString(new Date(t.completedAt));
      completedMap.set(doneDate, (completedMap.get(doneDate) || 0) + 1);
    }
  }

  for (let i = days - 1; i >= 0; i--) {
    const dStr = addDaysToDateStr(todayStr, -i);
    const dt = parseLocalDate(dStr);
    const label =
      days <= 7
        ? dt.toLocaleDateString('en-US', { weekday: 'short' })
        : dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    points.push({
      date: dStr,
      label,
      completed: completedMap.get(dStr) || 0,
      created: createdMap.get(dStr) || 0,
    });
  }

  return points;
}

export type EisenhowerQuadrant = 'do_first' | 'schedule' | 'delegate' | 'eliminate';

export function classifyEisenhower(task: TaskItem): EisenhowerQuadrant {
  const isUrgent = task.priority === 'urgent' || task.priority === 'high';
  const isImportant = task.important;
  if (isUrgent && isImportant) return 'do_first';
  if (!isUrgent && isImportant) return 'schedule';
  if (isUrgent && !isImportant) return 'delegate';
  return 'eliminate';
}

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTasksToCsv(tasks: TaskItem[], categories: CategoryItem[]): string {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const headers = [
    'id',
    'title',
    'description',
    'status',
    'priority',
    'category',
    'important',
    'startDate',
    'dueDate',
    'dueTime',
    'recurrence',
    'timeSpentMinutes',
    'createdAt',
    'completedAt',
  ];

  const rows = tasks.map((t) =>
    [
      t.id,
      t.title,
      t.description,
      t.status,
      t.priority,
      catMap.get(t.categoryId) || t.categoryId,
      t.important,
      t.startDate || '',
      t.dueDate || '',
      t.dueTime || '',
      t.recurrence.frequency,
      t.timeSpentMinutes,
      t.createdAt,
      t.completedAt || '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [headers.join(','), ...rows].join('\r\n');
}

export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim().length > 0));
}

export interface ImportValidationResult {
  valid: boolean;
  tasks: TaskItem[];
  errors: string[];
}

export function validateAndNormalizeImportedTasks(
  rawText: string,
  categories: CategoryItem[],
  generateId: () => string
): ImportValidationResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { valid: false, tasks: [], errors: ['The imported file or input is empty.'] };
  }

  const nowIso = new Date().toISOString();
  const defaultCatId = categories[0]?.id || 'work';
  const catByName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));
  const catById = new Set(categories.map((c) => c.id));

  // Try JSON first
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      const rawArray = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.tasks)
        ? parsed.tasks
        : null;

      if (!rawArray) {
        return {
          valid: false,
          tasks: [],
          errors: ['JSON must be an array of tasks or a backup object containing a "tasks" array.'],
        };
      }

      const normalized: TaskItem[] = [];
      const errors: string[] = [];

      rawArray.forEach((item: Record<string, unknown>, idx: number) => {
        if (!item || typeof item !== 'object' || typeof item.title !== 'string' || !item.title.trim()) {
          errors.push(`Row ${idx + 1}: Missing valid "title".`);
          return;
        }
        const priority = ['urgent', 'high', 'medium', 'low'].includes(String(item.priority))
          ? (String(item.priority) as Priority)
          : 'medium';
        const status = ['todo', 'in_progress', 'completed', 'archived'].includes(String(item.status))
          ? (String(item.status) as TaskItem['status'])
          : 'todo';
        const rawCat = typeof item.categoryId === 'string' ? item.categoryId : defaultCatId;
        const categoryId = catById.has(rawCat)
          ? rawCat
          : catByName.get(rawCat.toLowerCase()) || defaultCatId;

        normalized.push({
          id: typeof item.id === 'string' && item.id.trim() ? item.id : generateId(),
          title: item.title.trim(),
          description: typeof item.description === 'string' ? item.description : '',
          status,
          priority,
          categoryId,
          important: Boolean(item.important ?? (priority === 'urgent' || priority === 'high')),
          startDate: typeof item.startDate === 'string' && item.startDate ? item.startDate : null,
          dueDate: typeof item.dueDate === 'string' && item.dueDate ? item.dueDate : null,
          dueTime: typeof item.dueTime === 'string' && item.dueTime ? item.dueTime : null,
          reminderEnabled: Boolean(item.reminderEnabled),
          reminderAt: typeof item.reminderAt === 'string' && item.reminderAt ? item.reminderAt : null,
          snoozedUntil: null,
          recurrence:
            item.recurrence && typeof item.recurrence === 'object'
              ? {
                  frequency: ['none', 'daily', 'weekly', 'monthly', 'custom'].includes(
                    String((item.recurrence as Record<string, unknown>).frequency)
                  )
                    ? ((item.recurrence as Record<string, unknown>).frequency as RecurrenceRule['frequency'])
                    : 'none',
                  interval: Number((item.recurrence as Record<string, unknown>).interval) || 1,
                }
              : { frequency: 'none', interval: 1 },
          subtasks: Array.isArray(item.subtasks)
            ? item.subtasks
                .filter((s: unknown) => s && typeof (s as Record<string, unknown>).title === 'string')
                .map((s: Record<string, unknown>) => ({
                  id: typeof s.id === 'string' ? s.id : generateId(),
                  title: String(s.title),
                  completed: Boolean(s.completed),
                }))
            : [],
          timeSpentMinutes: Number(item.timeSpentMinutes) || 0,
          estimatedMinutes: Number(item.estimatedMinutes) || 30,
          order: typeof item.order === 'number' ? item.order : idx,
          inMyDay: Boolean(item.inMyDay),
          createdAt: typeof item.createdAt === 'string' ? item.createdAt : nowIso,
          updatedAt: nowIso,
          completedAt:
            status === 'completed'
              ? typeof item.completedAt === 'string'
                ? item.completedAt
                : nowIso
              : null,
        });
      });

      if (normalized.length === 0) {
        return {
          valid: false,
          tasks: [],
          errors: errors.length > 0 ? errors : ['No valid tasks found in JSON payload.'],
        };
      }

      return { valid: true, tasks: normalized, errors };
    } catch {
      return { valid: false, tasks: [], errors: ['Invalid JSON syntax.'] };
    }
  }

  // Otherwise try CSV
  const rows = parseCsvRows(trimmed);
  if (rows.length < 2) {
    return {
      valid: false,
      tasks: [],
      errors: ['CSV must contain a header row and at least one task row.'],
    };
  }

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const titleIdx = header.indexOf('title');
  if (titleIdx === -1) {
    return {
      valid: false,
      tasks: [],
      errors: ['CSV header must include a "title" column.'],
    };
  }

  const idxOf = (name: string) => header.indexOf(name.toLowerCase());
  const tasks: TaskItem[] = [];
  const errors: string[] = [];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const title = (r[titleIdx] || '').trim();
    if (!title) {
      errors.push(`CSV row ${i + 1}: Empty title skipped.`);
      continue;
    }

    const rawPri = (r[idxOf('priority')] || 'medium').trim().toLowerCase();
    const priority: Priority = ['urgent', 'high', 'medium', 'low'].includes(rawPri)
      ? (rawPri as Priority)
      : 'medium';

    const rawStatus = (r[idxOf('status')] || 'todo').trim().toLowerCase();
    const status: TaskItem['status'] = ['todo', 'in_progress', 'completed', 'archived'].includes(
      rawStatus
    )
      ? (rawStatus as TaskItem['status'])
      : 'todo';

    const rawCat = (r[idxOf('category')] || '').trim().toLowerCase();
    const categoryId = catByName.get(rawCat) || (catById.has(rawCat) ? rawCat : defaultCatId);

    const rawRec = (r[idxOf('recurrence')] || 'none').trim().toLowerCase();
    const frequency: RecurrenceRule['frequency'] = [
      'none',
      'daily',
      'weekly',
      'monthly',
      'custom',
    ].includes(rawRec)
      ? (rawRec as RecurrenceRule['frequency'])
      : 'none';

    const dueDate = (r[idxOf('dueDate')] || '').trim() || null;
    const dueTime = (r[idxOf('dueTime')] || '').trim() || null;
    const startDate = (r[idxOf('startDate')] || '').trim() || null;

    tasks.push({
      id: generateId(),
      title,
      description: (r[idxOf('description')] || '').trim(),
      status,
      priority,
      categoryId,
      important:
        (r[idxOf('important')] || '').trim().toLowerCase() === 'true' ||
        priority === 'urgent' ||
        priority === 'high',
      startDate,
      dueDate,
      dueTime,
      reminderEnabled: false,
      reminderAt: null,
      snoozedUntil: null,
      recurrence: { frequency, interval: 1 },
      subtasks: [],
      timeSpentMinutes: Number(r[idxOf('timeSpentMinutes')]) || 0,
      estimatedMinutes: 30,
      order: i,
      inMyDay: false,
      createdAt: (r[idxOf('createdAt')] || '').trim() || nowIso,
      updatedAt: nowIso,
      completedAt:
        status === 'completed' ? (r[idxOf('completedAt')] || '').trim() || nowIso : null,
    });
  }

  return {
    valid: tasks.length > 0,
    tasks,
    errors,
  };
}
