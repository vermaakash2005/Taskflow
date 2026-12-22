import type {
  NotificationItem,
  NotificationPreferences,
  TaskItem,
} from '../types/taskflow';
import { isTaskOverdue, toLocalDateString } from './taskLogic';

export interface ReminderEvaluationResult {
  triggered: NotificationItem[];
  newFiredKeys: string[];
  shouldPlayAlarm: boolean;
}

function parseHmToday(hm: string, now: Date): Date {
  const [hh, mm] = hm.split(':').map(Number);
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hh || 0,
    mm || 0,
    0,
    0
  );
}

/**
 * Evaluates all tasks and schedule preferences against `now`.
 * Strictly deduplicates using `firedKeys` so alarms never fire twice for the same reminder event.
 */
export function evaluateDueReminders(
  tasks: TaskItem[],
  prefs: NotificationPreferences,
  firedKeys: Set<string>,
  now: Date = new Date(),
  generateId: () => string = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
): ReminderEvaluationResult {
  if (!prefs.enabled) {
    return { triggered: [], newFiredKeys: [], shouldPlayAlarm: false };
  }

  const triggered: NotificationItem[] = [];
  const newFiredKeys: string[] = [];
  let shouldPlayAlarm = false;
  const nowMs = now.getTime();
  const todayStr = toLocalDateString(now);

  const activeTasks = tasks.filter(
    (t) => t.status !== 'completed' && t.status !== 'archived'
  );

  for (const task of activeTasks) {
    // 1. Snoozed reminder check
    if (task.reminderEnabled && task.snoozedUntil) {
      const snoozeMs = new Date(task.snoozedUntil).getTime();
      const key = `snooze:${task.id}:${task.snoozedUntil}`;
      if (!Number.isNaN(snoozeMs) && nowMs >= snoozeMs && !firedKeys.has(key)) {
        newFiredKeys.push(key);
        shouldPlayAlarm = true;
        triggered.push({
          id: generateId(),
          key,
          kind: 'task_reminder',
          title: `Snoozed Reminder: ${task.title}`,
          message: task.dueDate
            ? `Due ${task.dueDate}${task.dueTime ? ` at ${task.dueTime}` : ''}`
            : 'Scheduled task reminder',
          taskId: task.id,
          createdAt: now.toISOString(),
          read: false,
        });
      }
      continue;
    }

    // 2. Custom task reminder date/time
    if (task.reminderEnabled && task.reminderAt) {
      const reminderMs = new Date(task.reminderAt).getTime();
      // Only trigger if within last 24 hours so stale imported tasks from weeks ago don't spam
      const ageMs = nowMs - reminderMs;
      const key = `reminder:${task.id}:${task.reminderAt}`;
      if (
        !Number.isNaN(reminderMs) &&
        ageMs >= 0 &&
        ageMs <= 24 * 60 * 60 * 1000 &&
        !firedKeys.has(key)
      ) {
        newFiredKeys.push(key);
        shouldPlayAlarm = true;
        triggered.push({
          id: generateId(),
          key,
          kind: 'task_reminder',
          title: `Reminder: ${task.title}`,
          message: task.description
            ? task.description.slice(0, 90)
            : task.dueDate
            ? `Due ${task.dueDate}${task.dueTime ? ` at ${task.dueTime}` : ''}`
            : 'Time to work on this task.',
          taskId: task.id,
          createdAt: now.toISOString(),
          read: false,
        });
      }
    }

    // 3. Reminder before deadline
    if (
      prefs.upcomingDeadlineAlertsEnabled &&
      prefs.deadlineLeadMinutes > 0 &&
      task.dueDate
    ) {
      const dueTimeStr = task.dueTime || '17:00';
      const deadlineDate = new Date(`${task.dueDate}T${dueTimeStr}`);
      const leadMs = prefs.deadlineLeadMinutes * 60 * 1000;
      const triggerAtMs = deadlineDate.getTime() - leadMs;
      const key = `upcoming:${task.id}:${task.dueDate}:${dueTimeStr}:${prefs.deadlineLeadMinutes}`;

      if (
        !Number.isNaN(triggerAtMs) &&
        nowMs >= triggerAtMs &&
        nowMs < deadlineDate.getTime() &&
        !firedKeys.has(key)
      ) {
        newFiredKeys.push(key);
        shouldPlayAlarm = true;
        triggered.push({
          id: generateId(),
          key,
          kind: 'deadline_upcoming',
          title: `Upcoming Deadline: ${task.title}`,
          message: `Due in ${
            prefs.deadlineLeadMinutes >= 60
              ? `${Math.round(prefs.deadlineLeadMinutes / 60)}h`
              : `${prefs.deadlineLeadMinutes}m`
          } (${dueTimeStr})`,
          taskId: task.id,
          createdAt: now.toISOString(),
          read: false,
        });
      }
    }

    // 4. Overdue task alert (fires at most once per task per day)
    if (prefs.overdueAlertsEnabled && isTaskOverdue(task, now)) {
      const key = `overdue:${task.id}:${todayStr}`;
      if (!firedKeys.has(key)) {
        newFiredKeys.push(key);
        triggered.push({
          id: generateId(),
          key,
          kind: 'overdue_alert',
          title: `Overdue Task: ${task.title}`,
          message: `Was due on ${task.dueDate}${task.dueTime ? ` at ${task.dueTime}` : ''}.`,
          taskId: task.id,
          createdAt: now.toISOString(),
          read: false,
        });
      }
    }
  }

  // 5. Daily morning summary
  if (prefs.morningSummaryEnabled && prefs.morningSummaryTime) {
    const morningTime = parseHmToday(prefs.morningSummaryTime, now);
    const key = `morning:${todayStr}`;
    if (nowMs >= morningTime.getTime() && !firedKeys.has(key)) {
      const todayCount = activeTasks.filter((t) => t.dueDate === todayStr).length;
      const overdueCount = activeTasks.filter((t) => isTaskOverdue(t, now)).length;
      newFiredKeys.push(key);
      triggered.push({
        id: generateId(),
        key,
        kind: 'morning_summary',
        title: 'Morning Task Summary',
        message: `You have ${todayCount} ${
          todayCount === 1 ? 'task' : 'tasks'
        } due today and ${overdueCount} overdue.`,
        createdAt: now.toISOString(),
        read: false,
      });
    }
  }

  // 6. Evening productivity reminder
  if (prefs.eveningReminderEnabled && prefs.eveningReminderTime) {
    const eveningTime = parseHmToday(prefs.eveningReminderTime, now);
    const key = `evening:${todayStr}`;
    if (nowMs >= eveningTime.getTime() && !firedKeys.has(key)) {
      const remaining = activeTasks.filter((t) => t.dueDate === todayStr).length;
      const doneToday = tasks.filter(
        (t) =>
          t.status === 'completed' &&
          t.completedAt &&
          toLocalDateString(new Date(t.completedAt)) === todayStr
      ).length;
      newFiredKeys.push(key);
      triggered.push({
        id: generateId(),
        key,
        kind: 'evening_summary',
        title: 'Evening Productivity Check-in',
        message: `${doneToday} tasks completed today. ${remaining} scheduled for today still open.`,
        createdAt: now.toISOString(),
        read: false,
      });
    }
  }

  return {
    triggered,
    newFiredKeys,
    shouldPlayAlarm,
  };
}

export function computeSnoozeUntil(minutes: 5 | 10 | 15 | 30, now: Date = new Date()): string {
  return new Date(now.getTime() + minutes * 60 * 1000).toISOString();
}
