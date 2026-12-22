import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { CategoryItem, TaskItem } from '../types/taskflow';
import { addDaysToDateStr, parseLocalDate, toLocalDateString } from '../utils/taskLogic';

interface CalendarViewProps {
  tasks: TaskItem[];
  categories: CategoryItem[];
  startOfWeek: 'monday' | 'sunday';
  onEditTask: (task: TaskItem) => void;
  onToggleComplete: (id: string) => void;
  onNewTaskForDate: (dateStr: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  tasks,
  categories,
  startOfWeek,
  onEditTask,
  onToggleComplete,
  onNewTaskForDate,
}) => {
  const today = new Date();
  const todayStr = toLocalDateString(today);
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [cursorDate, setCursorDate] = useState<Date>(
    new Date(today.getFullYear(), today.getMonth(), today.getDate())
  );
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const activeTasks = tasks.filter((t) => t.status !== 'archived');

  const tasksByDate = new Map<string, TaskItem[]>();
  for (const t of activeTasks) {
    if (t.dueDate) {
      const list = tasksByDate.get(t.dueDate) || [];
      list.push(t);
      tasksByDate.set(t.dueDate, list);
    }
  }

  const weekdayLabels =
    startOfWeek === 'monday'
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Build calendar cells
  const cells: { dateStr: string; dayNum: number; inMonth: boolean }[] = [];

  if (viewMode === 'month') {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const firstDow = firstOfMonth.getDay(); // 0=Sun..6=Sat
    const offset =
      startOfWeek === 'monday' ? (firstDow === 0 ? 6 : firstDow - 1) : firstDow;
    const gridStart = new Date(year, month, 1 - offset);

    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      cells.push({
        dateStr: toLocalDateString(d),
        dayNum: d.getDate(),
        inMonth: d.getMonth() === month,
      });
    }
  } else {
    const dow = cursorDate.getDay();
    const offset = startOfWeek === 'monday' ? (dow === 0 ? 6 : dow - 1) : dow;
    const weekStart = new Date(
      cursorDate.getFullYear(),
      cursorDate.getMonth(),
      cursorDate.getDate() - offset
    );
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i);
      cells.push({
        dateStr: toLocalDateString(d),
        dayNum: d.getDate(),
        inMonth: true,
      });
    }
  }

  const shiftPeriod = (dir: -1 | 1) => {
    if (viewMode === 'month') {
      setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth() + dir, 1));
    } else {
      const nextStr = addDaysToDateStr(toLocalDateString(cursorDate), dir * 7);
      setCursorDate(parseLocalDate(nextStr));
    }
  };

  const selectedDayTasks = tasksByDate.get(selectedDateStr) || [];

  const headerTitle =
    viewMode === 'month'
      ? cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : `Week of ${toLocalDateString(parseLocalDate(cells[0]?.dateStr || todayStr))}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
            Calendar
          </h1>
          <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">
            Plan deadlines across monthly and weekly timelines.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                viewMode === 'month'
                  ? 'bg-white dark:bg-[#222836] text-neutral-900 dark:text-neutral-50 shadow-xs'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                viewMode === 'week'
                  ? 'bg-white dark:bg-[#222836] text-neutral-900 dark:text-neutral-50 shadow-xs'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              Week
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setCursorDate(today);
              setSelectedDateStr(todayStr);
            }}
            className="h-8 px-3 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            Today
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Calendar Grid */}
        <div className="xl:col-span-8 rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              {headerTitle}
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => shiftPeriod(-1)}
                aria-label="Previous period"
                className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => shiftPeriod(1)}
                aria-label="Next period"
                className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-1">
            {weekdayLabels.map((d) => (
              <div
                key={d}
                className="text-center text-[11px] font-medium text-neutral-400 dark:text-neutral-500 py-1"
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell) => {
              const dayTasks = tasksByDate.get(cell.dateStr) || [];
              const isSelected = cell.dateStr === selectedDateStr;
              const isToday = cell.dateStr === todayStr;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDateStr(cell.dateStr)}
                  className={`flex flex-col items-start justify-between text-left rounded-lg p-1.5 border transition-colors cursor-pointer ${
                    viewMode === 'week' ? 'min-h-[140px]' : 'min-h-[78px]'
                  } ${
                    isSelected
                      ? 'border-[var(--accent-primary)] bg-accent-soft'
                      : 'border-neutral-100 dark:border-neutral-800/80 hover:border-neutral-300 dark:hover:border-neutral-700'
                  } ${!cell.inMonth ? 'opacity-40' : ''}`}
                >
                  <span
                    className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded ${
                      isToday
                        ? 'bg-accent text-white font-semibold'
                        : 'text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {cell.dayNum}
                  </span>

                  <div className="w-full space-y-0.5 mt-1 overflow-hidden">
                    {dayTasks.slice(0, viewMode === 'week' ? 5 : 2).map((t) => {
                      const cat = categoryMap.get(t.categoryId);
                      return (
                        <div
                          key={t.id}
                          className={`text-[11px] truncate flex items-center gap-1 ${
                            t.status === 'completed'
                              ? 'line-through text-neutral-400'
                              : 'text-neutral-700 dark:text-neutral-200'
                          }`}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: cat?.color || 'var(--accent-primary)' }}
                          />
                          <span className="truncate">{t.title}</span>
                        </div>
                      );
                    })}
                    {dayTasks.length > (viewMode === 'week' ? 5 : 2) && (
                      <div className="text-[10px] font-mono text-neutral-400">
                        +{dayTasks.length - (viewMode === 'week' ? 5 : 2)} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Agenda */}
        <div className="xl:col-span-4 rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 p-5 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
            <div>
              <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 font-mono">
                {selectedDateStr}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                {selectedDayTasks.length} scheduled{' '}
                {selectedDayTasks.length === 1 ? 'task' : 'tasks'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNewTaskForDate(selectedDateStr)}
              className="h-8 px-3 rounded-lg bg-accent text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>

          <div className="mt-4 flex-1 space-y-2">
            {selectedDayTasks.length === 0 ? (
              <div className="py-10 text-center text-xs text-neutral-500 dark:text-neutral-400">
                No tasks due on {selectedDateStr}. Click Add to schedule one.
              </div>
            ) : (
              selectedDayTasks.map((task) => {
                const cat = categoryMap.get(task.categoryId);
                return (
                  <div
                    key={task.id}
                    className="p-3 rounded-lg bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 flex items-start gap-2.5"
                  >
                    <input
                      type="checkbox"
                      checked={task.status === 'completed'}
                      onChange={() => onToggleComplete(task.id)}
                      aria-label={`Toggle completion for ${task.title}`}
                      className="mt-0.5 w-4 h-4 accent-[var(--accent-primary)] cursor-pointer"
                    />
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        className={`text-left text-xs font-medium hover:underline cursor-pointer ${
                          task.status === 'completed'
                            ? 'line-through text-neutral-400'
                            : 'text-neutral-900 dark:text-neutral-100'
                        }`}
                      >
                        {task.title}
                      </button>
                      <div className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                        {cat?.name || 'General'}
                        {task.dueTime ? ` · ${task.dueTime}` : ''} · {task.priority}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
