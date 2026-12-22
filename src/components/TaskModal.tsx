import React, { useEffect, useState } from 'react';
import { Bell, Check, Plus, Trash2, X } from 'lucide-react';
import type {
  CategoryItem,
  Priority,
  RecurrenceFrequency,
  Subtask,
  TaskItem,
  TaskStatus,
} from '../types/taskflow';
import { toLocalDateString } from '../utils/taskLogic';

interface TaskModalProps {
  open: boolean;
  initialTask: TaskItem | null;
  defaultDueDate?: string | null;
  categories: CategoryItem[];
  onClose: () => void;
  onSave: (taskData: Omit<TaskItem, 'id' | 'createdAt' | 'updatedAt' | 'order'>, existingId?: string) => void;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  open,
  initialTask,
  defaultDueDate,
  categories,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'work');
  const [important, setImportant] = useState(false);
  const [inMyDay, setInMyDay] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderAt, setReminderAt] = useState('');
  const [recurrenceFreq, setRecurrenceFreq] = useState<RecurrenceFrequency>('none');
  const [recurrenceInterval, setRecurrenceInterval] = useState(1);
  const [customUnit, setCustomUnit] = useState<'days' | 'weeks'>('days');
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);
  const [timeSpentMinutes, setTimeSpentMinutes] = useState(0);
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialTask) {
      setTitle(initialTask.title);
      setDescription(initialTask.description);
      setPriority(initialTask.priority);
      setStatus(initialTask.status);
      setCategoryId(initialTask.categoryId);
      setImportant(initialTask.important);
      setInMyDay(initialTask.inMyDay);
      setStartDate(initialTask.startDate || '');
      setDueDate(initialTask.dueDate || '');
      setDueTime(initialTask.dueTime || '');
      setReminderEnabled(initialTask.reminderEnabled);
      setReminderAt(initialTask.reminderAt ? initialTask.reminderAt.slice(0, 16) : '');
      setRecurrenceFreq(initialTask.recurrence.frequency);
      setRecurrenceInterval(initialTask.recurrence.interval || 1);
      setCustomUnit(initialTask.recurrence.customUnit || 'days');
      setEstimatedMinutes(initialTask.estimatedMinutes || 30);
      setTimeSpentMinutes(initialTask.timeSpentMinutes || 0);
      setSubtasks(initialTask.subtasks);
    } else {
      const today = toLocalDateString(new Date());
      setTitle('');
      setDescription('');
      setPriority('medium');
      setStatus('todo');
      setCategoryId(categories[0]?.id || 'work');
      setImportant(false);
      setInMyDay(true);
      setStartDate('');
      setDueDate(defaultDueDate !== undefined ? defaultDueDate || '' : today);
      setDueTime('');
      setReminderEnabled(false);
      setReminderAt(`${today}T09:00`);
      setRecurrenceFreq('none');
      setRecurrenceInterval(1);
      setCustomUnit('days');
      setEstimatedMinutes(30);
      setTimeSpentMinutes(0);
      setSubtasks([]);
    }
    setNewSubtask('');
  }, [open, initialTask, defaultDueDate, categories]);

  if (!open) return null;

  const handleAddSubtask = () => {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [
      ...prev,
      { id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title: trimmed, completed: false },
    ]);
    setNewSubtask('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }
    if (startDate && dueDate && startDate > dueDate) {
      setError('Start date cannot be later than due date.');
      return;
    }
    if (reminderEnabled && !reminderAt) {
      setError('Please pick a reminder date and time or disable the reminder.');
      return;
    }

    onSave(
      {
        title: title.trim(),
        description: description.trim(),
        priority,
        status,
        categoryId,
        important,
        inMyDay,
        startDate: startDate || null,
        dueDate: dueDate || null,
        dueTime: dueTime || null,
        reminderEnabled,
        reminderAt: reminderEnabled && reminderAt ? reminderAt : null,
        snoozedUntil: initialTask?.snoozedUntil || null,
        recurrence: {
          frequency: recurrenceFreq,
          interval: Math.max(1, recurrenceInterval),
          customUnit: recurrenceFreq === 'custom' ? customUnit : undefined,
        },
        subtasks,
        estimatedMinutes: Math.max(5, estimatedMinutes),
        timeSpentMinutes: Math.max(0, timeSpentMinutes),
        completedAt:
          status === 'completed' ? initialTask?.completedAt || new Date().toISOString() : null,
      },
      initialTask?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <h2
            id="task-modal-title"
            className="text-base font-semibold text-neutral-900 dark:text-neutral-50"
          >
            {initialTask ? 'Edit Task' : 'Create Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task modal"
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-xs font-medium text-red-600 dark:text-red-400"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="task-title" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
              Task Title *
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Ship onboarding redesign"
              autoFocus
              className="w-full h-10 px-3 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div>
            <label htmlFor="task-desc" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
              Description
            </label>
            <textarea
              id="task-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add context, links, or acceptance notes..."
              className="w-full px-3 py-2 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="task-priority" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full h-9 px-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100"
              >
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-category" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Category
              </label>
              <select
                id="task-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-status" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Status
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full h-9 px-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="task-start" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Start Date
              </label>
              <input
                id="task-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 font-mono"
              />
            </div>
            <div>
              <label htmlFor="task-due" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Due Date
              </label>
              <input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 font-mono"
              />
            </div>
            <div>
              <label htmlFor="task-time" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Deadline Time
              </label>
              <input
                id="task-time"
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 font-mono"
              />
            </div>
          </div>

          {/* Recurrence & Time */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="task-recurrence" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Recurrence
              </label>
              <select
                id="task-recurrence"
                value={recurrenceFreq}
                onChange={(e) => setRecurrenceFreq(e.target.value as RecurrenceFrequency)}
                className="w-full h-9 px-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100"
              >
                <option value="none">Does not repeat</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="custom">Custom interval</option>
              </select>
            </div>

            {recurrenceFreq === 'custom' ? (
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label htmlFor="rec-interval" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                    Every
                  </label>
                  <input
                    id="rec-interval"
                    type="number"
                    min={1}
                    max={90}
                    value={recurrenceInterval}
                    onChange={(e) => setRecurrenceInterval(Number(e.target.value) || 1)}
                    className="w-full h-9 px-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 font-mono"
                  />
                </div>
                <select
                  aria-label="Custom recurrence unit"
                  value={customUnit}
                  onChange={(e) => setCustomUnit(e.target.value as 'days' | 'weeks')}
                  className="h-9 px-2 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100"
                >
                  <option value="days">days</option>
                  <option value="weeks">weeks</option>
                </select>
              </div>
            ) : (
              <div>
                <label htmlFor="task-est" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                  Estimated Minutes
                </label>
                <input
                  id="task-est"
                  type="number"
                  min={5}
                  step={5}
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Number(e.target.value) || 15)}
                  className="w-full h-9 px-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 font-mono"
                />
              </div>
            )}

            <div>
              <label htmlFor="task-spent" className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1">
                Time Logged (min)
              </label>
              <input
                id="task-spent"
                type="number"
                min={0}
                value={timeSpentMinutes}
                onChange={(e) => setTimeSpentMinutes(Number(e.target.value) || 0)}
                className="w-full h-9 px-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 font-mono"
              />
            </div>
          </div>

          {/* Reminder */}
          <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="task-reminder-toggle"
                className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-800 dark:text-neutral-200 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5 text-accent" />
                <span>Enable Custom Reminder &amp; Alarm</span>
              </label>
              <input
                id="task-reminder-toggle"
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="w-4 h-4 accent-[var(--accent-primary)] cursor-pointer"
              />
            </div>
            {reminderEnabled && (
              <div>
                <label htmlFor="task-reminder-at" className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1">
                  Reminder Date &amp; Time
                </label>
                <input
                  id="task-reminder-at"
                  type="datetime-local"
                  value={reminderAt}
                  onChange={(e) => setReminderAt(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg text-sm bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 font-mono"
                />
              </div>
            )}
          </div>

          {/* Flags */}
          <div className="flex flex-wrap items-center gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={inMyDay}
                onChange={(e) => setInMyDay(e.target.checked)}
                className="w-4 h-4 accent-[var(--accent-primary)]"
              />
              <span>Pin to My Day</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 cursor-pointer">
              <input
                type="checkbox"
                checked={important}
                onChange={(e) => setImportant(e.target.checked)}
                className="w-4 h-4 accent-[var(--accent-primary)]"
              />
              <span>Mark as Important (Eisenhower Matrix)</span>
            </label>
          </div>

          {/* Subtasks */}
          <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800">
            <div className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
              Subtasks ({subtasks.length})
            </div>
            <div className="space-y-1.5 mb-2.5">
              {subtasks.map((st) => (
                <div key={st.id} className="flex items-center gap-2 text-sm">
                  <button
                    type="button"
                    onClick={() =>
                      setSubtasks((prev) =>
                        prev.map((item) =>
                          item.id === st.id ? { ...item, completed: !item.completed } : item
                        )
                      )
                    }
                    aria-label={`Toggle subtask ${st.title}`}
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      st.completed
                        ? 'bg-accent border-[var(--accent-primary)] text-white'
                        : 'border-neutral-300 dark:border-neutral-600'
                    }`}
                  >
                    {st.completed && <Check className="w-3 h-3" />}
                  </button>
                  <span
                    className={`flex-1 text-xs ${
                      st.completed
                        ? 'line-through text-neutral-400'
                        : 'text-neutral-800 dark:text-neutral-200'
                    }`}
                  >
                    {st.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSubtasks((prev) => prev.filter((item) => item.id !== st.id))}
                    aria-label={`Remove subtask ${st.title}`}
                    className="p-1 text-neutral-400 hover:text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="Add a subtask..."
                aria-label="New subtask title"
                className="flex-1 h-8 px-2.5 rounded-lg text-xs bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100"
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                className="h-8 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg text-sm font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 px-5 rounded-lg bg-accent text-sm font-medium cursor-pointer"
            >
              {initialTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
