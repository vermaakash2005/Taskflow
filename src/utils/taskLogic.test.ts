import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FILTER_STATE,
  classifyEisenhower,
  computeCompletionStreak,
  computeNextOccurrenceDate,
  computeOverviewMetrics,
  computeProductivityReport,
  createNextRecurringTask,
  exportTasksToCsv,
  filterAndSortTasks,
  isTaskOverdue,
  validateAndNormalizeImportedTasks,
} from './taskLogic';
import { computeSnoozeUntil, evaluateDueReminders } from './reminderLogic';
import type { CategoryItem, NotificationPreferences, TaskItem } from '../types/taskflow';

const sampleCategories: CategoryItem[] = [
  { id: 'work', name: 'Work', color: '#7C3AED', icon: 'Briefcase' },
  { id: 'personal', name: 'Personal', color: '#0891B2', icon: 'User' },
];

function makeTask(overrides: Partial<TaskItem> = {}): TaskItem {
  return {
    id: 't1',
    title: 'Sample Task',
    description: '',
    status: 'todo',
    priority: 'medium',
    categoryId: 'work',
    important: false,
    startDate: null,
    dueDate: '2026-12-15',
    dueTime: null,
    reminderEnabled: false,
    reminderAt: null,
    snoozedUntil: null,
    recurrence: { frequency: 'none', interval: 1 },
    subtasks: [],
    timeSpentMinutes: 0,
    estimatedMinutes: 30,
    order: 0,
    inMyDay: false,
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
    completedAt: null,
    ...overrides,
  };
}

test('computeNextOccurrenceDate handles daily, weekly, monthly, and custom rules', () => {
  assert.equal(
    computeNextOccurrenceDate('2026-12-15', { frequency: 'daily', interval: 1 }),
    '2026-12-16'
  );
  assert.equal(
    computeNextOccurrenceDate('2026-12-15', { frequency: 'weekly', interval: 1 }),
    '2026-12-22'
  );
  assert.equal(
    computeNextOccurrenceDate('2026-01-31', { frequency: 'monthly', interval: 1 }),
    '2026-02-28'
  );
  assert.equal(
    computeNextOccurrenceDate('2026-12-15', {
      frequency: 'custom',
      interval: 3,
      customUnit: 'days',
    }),
    '2026-12-18'
  );
});

test('createNextRecurringTask resets status, subtasks, and advances dueDate & reminderAt', () => {
  let seq = 1;
  const completed = makeTask({
    status: 'completed',
    dueDate: '2026-12-15',
    reminderEnabled: true,
    reminderAt: '2026-12-15T09:00',
    recurrence: { frequency: 'weekly', interval: 1 },
    subtasks: [{ id: 's1', title: 'Step 1', completed: true }],
  });
  const next = createNextRecurringTask(completed, () => `gen-${seq++}`);
  assert.ok(next);
  assert.equal(next.status, 'todo');
  assert.equal(next.dueDate, '2026-12-22');
  assert.equal(next.reminderAt, '2026-12-22T09:00');
  assert.equal(next.subtasks[0].completed, false);
});

test('isTaskOverdue detects past dates and past time on today', () => {
  const now = new Date(2026, 11, 15, 14, 0, 0); // Dec 15, 2026 14:00
  assert.equal(isTaskOverdue(makeTask({ dueDate: '2026-12-14' }), now), true);
  assert.equal(isTaskOverdue(makeTask({ dueDate: '2026-12-15', dueTime: '13:30' }), now), true);
  assert.equal(isTaskOverdue(makeTask({ dueDate: '2026-12-15', dueTime: '16:00' }), now), false);
  assert.equal(
    isTaskOverdue(makeTask({ dueDate: '2026-12-14', status: 'completed' }), now),
    false
  );
});

test('filterAndSortTasks filters by search, priority, overdue, and sorts by priority', () => {
  const now = new Date(2026, 11, 15, 12, 0, 0);
  const tasks = [
    makeTask({ id: '1', title: 'Low task', priority: 'low', dueDate: '2026-12-16', order: 0 }),
    makeTask({
      id: '2',
      title: 'Urgent roadmap review',
      priority: 'urgent',
      dueDate: '2026-12-14',
      order: 1,
    }),
    makeTask({
      id: '3',
      title: 'Medium roadmap draft',
      priority: 'medium',
      dueDate: '2026-12-15',
      order: 2,
    }),
  ];

  const searched = filterAndSortTasks(
    tasks,
    { ...DEFAULT_FILTER_STATE, search: 'roadmap', sortBy: 'priority' },
    now
  );
  assert.deepEqual(
    searched.map((t) => t.id),
    ['2', '3']
  );

  const overdueOnly = filterAndSortTasks(
    tasks,
    { ...DEFAULT_FILTER_STATE, overdueOnly: true },
    now
  );
  assert.deepEqual(
    overdueOnly.map((t) => t.id),
    ['2']
  );
});

test('analytics computes overview counts, streak, Eisenhower quadrant, and score', () => {
  const now = new Date(2026, 11, 15, 12, 0, 0);
  const tasks = [
    makeTask({
      id: '1',
      status: 'completed',
      dueDate: '2026-12-15',
      completedAt: '2026-12-15T09:00:00',
    }),
    makeTask({
      id: '2',
      status: 'completed',
      dueDate: '2026-12-14',
      completedAt: '2026-12-14T11:00:00',
    }),
    makeTask({ id: '3', status: 'todo', priority: 'urgent', important: true, dueDate: '2026-12-15' }),
    makeTask({ id: '4', status: 'todo', priority: 'low', important: true, dueDate: '2026-12-14' }),
  ];

  const overview = computeOverviewMetrics(tasks, 5, now);
  assert.equal(overview.total, 4);
  assert.equal(overview.completed, 2);
  assert.equal(overview.pending, 2);
  assert.equal(overview.overdue, 1);
  assert.equal(overview.completedToday, 1);
  assert.equal(overview.dailyProgressPercent, 20);

  assert.equal(computeCompletionStreak(tasks, now), 2);
  assert.equal(classifyEisenhower(tasks[2]), 'do_first');
  assert.equal(classifyEisenhower(tasks[3]), 'schedule');

  const report = computeProductivityReport(tasks, [], 5, now);
  assert.ok(report.score >= 0 && report.score <= 100);
});

test('CSV export & import round-trips and rejects invalid payloads', () => {
  const tasks = [
    makeTask({
      id: 'a1',
      title: 'Write "Q4" report, final',
      priority: 'high',
      categoryId: 'work',
    }),
  ];
  const csv = exportTasksToCsv(tasks, sampleCategories);
  const imported = validateAndNormalizeImportedTasks(csv, sampleCategories, () => 'new-1');
  assert.equal(imported.valid, true);
  assert.equal(imported.tasks[0].title, 'Write "Q4" report, final');
  assert.equal(imported.tasks[0].priority, 'high');

  const invalid = validateAndNormalizeImportedTasks('{"bad": true}', sampleCategories, () => 'x');
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.length > 0);
});

test('evaluateDueReminders fires once per key and supports snooze', () => {
  const now = new Date(2026, 11, 15, 9, 5, 0);
  const prefs: NotificationPreferences = {
    enabled: true,
    soundEnabled: true,
    alarmSound: 'chime',
    alarmVolume: 0.7,
    deadlineLeadMinutes: 30,
    overdueAlertsEnabled: true,
    upcomingDeadlineAlertsEnabled: true,
    morningSummaryEnabled: true,
    morningSummaryTime: '08:30',
    eveningReminderEnabled: false,
    eveningReminderTime: '19:30',
    browserPushEnabled: false,
  };

  const task = makeTask({
    id: 'r1',
    title: 'Standup meeting',
    dueDate: '2026-12-15',
    dueTime: '09:30',
    reminderEnabled: true,
    reminderAt: '2026-12-15T09:00',
  });

  const fired = new Set<string>();
  const firstRun = evaluateDueReminders([task], prefs, fired, now);
  // Expect task reminder + upcoming deadline (09:05 is within 30m of 09:30) + morning summary
  assert.equal(firstRun.triggered.length, 3);
  assert.equal(firstRun.shouldPlayAlarm, true);

  for (const k of firstRun.newFiredKeys) fired.add(k);
  const secondRun = evaluateDueReminders([task], prefs, fired, now);
  assert.equal(secondRun.triggered.length, 0);

  const snoozedIso = computeSnoozeUntil(10, now);
  const snoozedTask = { ...task, snoozedUntil: snoozedIso };
  const beforeSnooze = evaluateDueReminders(
    [snoozedTask],
    prefs,
    fired,
    new Date(now.getTime() + 5 * 60 * 1000)
  );
  assert.equal(beforeSnooze.triggered.length, 0);

  const atSnooze = evaluateDueReminders(
    [snoozedTask],
    prefs,
    fired,
    new Date(now.getTime() + 10 * 60 * 1000)
  );
  assert.equal(atSnooze.triggered.length, 1);
  assert.match(atSnooze.triggered[0].title, /Snoozed Reminder/);
});
