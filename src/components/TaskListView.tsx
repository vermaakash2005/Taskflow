import React, { useState } from 'react';
import { Archive, ArchiveRestore, CheckCircle2, Plus } from 'lucide-react';
import type {
  ActiveView,
  CategoryItem,
  FilterState,
  Priority,
  TaskDensity,
  TaskItem,
} from '../types/taskflow';
import {
  addDaysToDateStr,
  filterAndSortTasks,
  isTaskInMyDay,
  isTaskOverdue,
  toLocalDateString,
} from '../utils/taskLogic';
import { FilterToolbar } from './FilterToolbar';
import { TaskRow } from './TaskRow';

interface TaskListViewProps {
  mode: Extract<ActiveView, 'my_day' | 'upcoming' | 'inbox' | 'completed'>;
  tasks: TaskItem[];
  categories: CategoryItem[];
  density: TaskDensity;
  filter: FilterState;
  onChangeFilter: (next: FilterState) => void;
  onSaveFilter: (name: string) => void;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onClearSelection: () => void;
  onBulkComplete: () => void;
  onBulkArchive: () => void;
  onBulkDelete: () => void;
  onBulkPriority: (priority: Priority) => void;
  onToggleComplete: (id: string) => void;
  onEditTask: (task: TaskItem) => void;
  onDuplicateTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onStartFocus: (task: TaskItem) => void;
  onReorderTasks: (sourceId: string, targetId: string) => void;
  onMoveStep: (id: string, direction: 'up' | 'down') => void;
  onArchiveCompleted: () => void;
  onRestoreArchived: (id: string) => void;
  onNewTask: () => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

const VIEW_META: Record<
  TaskListViewProps['mode'],
  { title: string; subtitle: string; emptyTitle: string; emptySubtitle: string }
> = {
  my_day: {
    title: 'My Day',
    subtitle: 'Tasks scheduled for today, pinned to your daily focus, or overdue.',
    emptyTitle: 'Nothing left in My Day',
    emptySubtitle: 'Plan your day by adding tasks or pulling items from Inbox.',
  },
  upcoming: {
    title: 'Upcoming',
    subtitle: 'Look ahead across tomorrow, this week, and future milestones.',
    emptyTitle: 'No upcoming scheduled tasks',
    emptySubtitle: 'Assign due dates to your tasks to map out your upcoming week.',
  },
  inbox: {
    title: 'Inbox',
    subtitle: 'All active tasks across every category and timeline.',
    emptyTitle: 'Inbox is completely empty',
    emptySubtitle: 'Capture a new task, import existing lists, or review completed history.',
  },
  completed: {
    title: 'Completed & Archive',
    subtitle: 'Review your completion history or restore archived tasks.',
    emptyTitle: 'No completed tasks yet',
    emptySubtitle: 'Tasks you finish will appear here with completion timestamps.',
  },
};

export const TaskListView: React.FC<TaskListViewProps> = ({
  mode,
  tasks,
  categories,
  density,
  filter,
  onChangeFilter,
  onSaveFilter,
  selectedIds,
  onToggleSelect,
  onClearSelection,
  onBulkComplete,
  onBulkArchive,
  onBulkDelete,
  onBulkPriority,
  onToggleComplete,
  onEditTask,
  onDuplicateTask,
  onDeleteTask,
  onStartFocus,
  onReorderTasks,
  onMoveStep,
  onArchiveCompleted,
  onRestoreArchived,
  onNewTask,
  searchInputRef,
}) => {
  const [completedTab, setCompletedTab] = useState<'completed' | 'archived'>('completed');
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const now = new Date();
  const todayStr = toLocalDateString(now);
  const tomorrowStr = addDaysToDateStr(todayStr, 1);
  const weekEndStr = addDaysToDateStr(todayStr, 7);
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  // Scope tasks by current view before applying FilterToolbar
  const scopedTasks = tasks.filter((t) => {
    if (mode === 'my_day') {
      return t.status !== 'archived' && isTaskInMyDay(t, now);
    }
    if (mode === 'upcoming') {
      if (t.status === 'completed' || t.status === 'archived') return false;
      return Boolean(t.dueDate && (t.dueDate > todayStr || isTaskOverdue(t, now)));
    }
    if (mode === 'inbox') {
      return t.status !== 'archived';
    }
    if (mode === 'completed') {
      return completedTab === 'archived'
        ? t.status === 'archived'
        : t.status === 'completed';
    }
    return true;
  });

  const visibleTasks = filterAndSortTasks(scopedTasks, filter, now);
  const canDragReorder = filter.sortBy === 'manual' && mode !== 'completed';
  const meta = VIEW_META[mode];

  // Grouped rendering for Upcoming view
  const renderUpcomingGroups = () => {
    const overdue = visibleTasks.filter((t) => isTaskOverdue(t, now));
    const tomorrow = visibleTasks.filter((t) => !isTaskOverdue(t, now) && t.dueDate === tomorrowStr);
    const thisWeek = visibleTasks.filter(
      (t) =>
        !isTaskOverdue(t, now) &&
        t.dueDate &&
        t.dueDate > tomorrowStr &&
        t.dueDate <= weekEndStr
    );
    const later = visibleTasks.filter(
      (t) => !isTaskOverdue(t, now) && (!t.dueDate || t.dueDate > weekEndStr)
    );

    const groups = [
      { key: 'overdue', title: 'Overdue', items: overdue },
      { key: 'tomorrow', title: `Tomorrow (${tomorrowStr})`, items: tomorrow },
      { key: 'week', title: 'Later This Week', items: thisWeek },
      { key: 'later', title: 'Future & Unscheduled', items: later },
    ].filter((g) => g.items.length > 0);

    return (
      <div className="space-y-6">
        {groups.map((group) => (
          <section key={group.key} aria-label={group.title}>
            <div className="flex items-center justify-between mb-2">
              <h2
                className={`text-xs font-semibold ${
                  group.key === 'overdue'
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                {group.title}
              </h2>
              <span className="text-xs font-mono tabular-nums text-neutral-400">
                {group.items.length}
              </span>
            </div>
            <div className="space-y-2">
              {group.items.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  category={categoryMap.get(task.categoryId)}
                  density={density}
                  selected={selectedIds.has(task.id)}
                  onToggleSelect={onToggleSelect}
                  onToggleComplete={onToggleComplete}
                  onEdit={onEditTask}
                  onDuplicate={onDuplicateTask}
                  onDelete={onDeleteTask}
                  onStartFocus={onStartFocus}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
            {meta.title}
          </h1>
          <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">{meta.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {mode === 'completed' && (
            <>
              <div className="flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setCompletedTab('completed')}
                  className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                    completedTab === 'completed'
                      ? 'bg-white dark:bg-[#222836] text-neutral-900 dark:text-neutral-50 shadow-xs'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  Completed
                </button>
                <button
                  type="button"
                  onClick={() => setCompletedTab('archived')}
                  className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                    completedTab === 'archived'
                      ? 'bg-white dark:bg-[#222836] text-neutral-900 dark:text-neutral-50 shadow-xs'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  Archived
                </button>
              </div>
              {completedTab === 'completed' && visibleTasks.length > 0 && (
                <button
                  type="button"
                  onClick={onArchiveCompleted}
                  className="h-9 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>Archive All</span>
                </button>
              )}
            </>
          )}

          {mode !== 'completed' && (
            <button
              type="button"
              onClick={onNewTask}
              className="h-9 px-4 rounded-lg bg-accent text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Task</span>
            </button>
          )}
        </div>
      </div>

      <FilterToolbar
        filter={filter}
        onChangeFilter={onChangeFilter}
        categories={categories}
        onSaveFilter={onSaveFilter}
        selectedCount={selectedIds.size}
        onBulkComplete={onBulkComplete}
        onBulkArchive={onBulkArchive}
        onBulkDelete={onBulkDelete}
        onBulkPriority={onBulkPriority}
        onClearSelection={onClearSelection}
        searchInputRef={searchInputRef}
      />

      {visibleTasks.length === 0 ? (
        <div className="py-14 px-6 text-center rounded-2xl bg-white dark:bg-[#13161F] border border-dashed border-neutral-200 dark:border-neutral-800">
          <CheckCircle2 className="w-9 h-9 text-neutral-300 dark:text-neutral-600 mx-auto mb-3" />
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            {mode === 'completed' && completedTab === 'archived'
              ? 'No archived tasks'
              : meta.emptyTitle}
          </h2>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 max-w-sm mx-auto">
            {meta.emptySubtitle}
          </p>
          {mode !== 'completed' && (
            <button
              type="button"
              onClick={onNewTask}
              className="mt-4 h-9 px-4 rounded-lg bg-accent text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create First Task</span>
            </button>
          )}
        </div>
      ) : mode === 'upcoming' ? (
        renderUpcomingGroups()
      ) : mode === 'completed' && completedTab === 'archived' ? (
        <div className="space-y-2">
          {visibleTasks.map((task) => (
            <div
              key={task.id}
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-neutral-700 dark:text-neutral-300 truncate">
                  {task.title}
                </div>
                <div className="text-xs text-neutral-400 mt-0.5">
                  Archived · {categoryMap.get(task.categoryId)?.name || 'General'}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onRestoreArchived(task.id)}
                  className="h-8 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArchiveRestore className="w-3.5 h-3.5" />
                  <span>Restore</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {visibleTasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              category={categoryMap.get(task.categoryId)}
              density={density}
              selected={selectedIds.has(task.id)}
              onToggleSelect={onToggleSelect}
              onToggleComplete={onToggleComplete}
              onEdit={onEditTask}
              onDuplicate={onDuplicateTask}
              onDelete={onDeleteTask}
              onStartFocus={onStartFocus}
              draggableEnabled={canDragReorder}
              onDragStart={(id) => setDraggedId(id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(targetId) => {
                if (draggedId && draggedId !== targetId) {
                  onReorderTasks(draggedId, targetId);
                }
                setDraggedId(null);
              }}
              onMoveStep={canDragReorder ? onMoveStep : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
};
