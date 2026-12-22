import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  Check,
  Copy,
  Edit3,
  GripVertical,
  Play,
  Repeat,
  Trash2,
} from 'lucide-react';
import type { CategoryItem, TaskDensity, TaskItem } from '../types/taskflow';
import { PRIORITY_LABELS, isTaskOverdue, toLocalDateString } from '../utils/taskLogic';

interface TaskRowProps {
  task: TaskItem;
  category?: CategoryItem;
  density: TaskDensity;
  selected: boolean;
  showSelect?: boolean;
  variant?: 'card' | 'list-item';
  onToggleSelect: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onEdit: (task: TaskItem) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onStartFocus: (task: TaskItem) => void;
  draggableEnabled?: boolean;
  onDragStart?: (id: string) => void;
  onDragOver?: (e: React.DragEvent, id: string) => void;
  onDrop?: (id: string) => void;
  onMoveStep?: (id: string, direction: 'up' | 'down') => void;
}

const PRIORITY_TEXT_CLASS: Record<TaskItem['priority'], string> = {
  urgent: 'text-red-600 dark:text-red-400',
  high: 'text-amber-600 dark:text-amber-400',
  medium: 'text-sky-600 dark:text-sky-400',
  low: 'text-neutral-500 dark:text-neutral-400',
};

export const TaskRow: React.FC<TaskRowProps> = ({
  task,
  category,
  density,
  selected,
  showSelect = true,
  variant = 'card',
  onToggleSelect,
  onToggleComplete,
  onEdit,
  onDuplicate,
  onDelete,
  onStartFocus,
  draggableEnabled = false,
  onDragStart,
  onDragOver,
  onDrop,
  onMoveStep,
}) => {
  const isCompleted = task.status === 'completed';
  const overdue = isTaskOverdue(task);
  const todayStr = toLocalDateString(new Date());
  const doneSubtasks = task.subtasks.filter((s) => s.completed).length;

  const dueLabel = task.dueDate
    ? task.dueDate === todayStr
      ? `Today${task.dueTime ? ` ${task.dueTime}` : ''}`
      : `${task.dueDate}${task.dueTime ? ` ${task.dueTime}` : ''}`
    : null;

  const containerClasses =
    variant === 'list-item'
      ? `group flex items-start gap-3 transition-colors ${
          density === 'compact' ? 'py-2.5 px-1' : 'py-3.5 px-1'
        } hover:bg-neutral-50/80 dark:hover:bg-neutral-800/30 rounded-lg`
      : `group flex items-start gap-3 rounded-xl border transition-colors ${
          density === 'compact' ? 'px-3 py-2' : 'px-4 py-3'
        } ${
          selected
            ? 'bg-accent-soft border-[var(--accent-primary)]'
            : 'bg-white dark:bg-[#13161F] border-neutral-200 dark:border-neutral-800/90 hover:border-neutral-300 dark:hover:border-neutral-700'
        }`;

  return (
    <div
      draggable={draggableEnabled}
      onDragStart={() => onDragStart?.(task.id)}
      onDragOver={(e) => {
        if (draggableEnabled) {
          e.preventDefault();
          onDragOver?.(e, task.id);
        }
      }}
      onDrop={() => onDrop?.(task.id)}
      className={containerClasses}
    >
      {/* Drag handle + bulk select */}
      {(draggableEnabled || showSelect) && (
        <div className="flex items-center gap-1.5 pt-0.5 shrink-0">
          {draggableEnabled && (
            <span
              className="hidden sm:inline-flex text-neutral-300 dark:text-neutral-600 cursor-grab active:cursor-grabbing"
              aria-hidden="true"
            >
              <GripVertical className="w-4 h-4" />
            </span>
          )}
          {showSelect && (
            <button
              type="button"
              role="checkbox"
              aria-checked={selected}
              onClick={() => onToggleSelect(task.id)}
              aria-label={`Select "${task.title}" for bulk actions`}
              className={`w-4 h-4 rounded border flex items-center justify-center transition-colors cursor-pointer ${
                selected
                  ? 'bg-accent border-[var(--accent-primary)] text-white'
                  : 'bg-transparent border-neutral-300 dark:border-neutral-700 hover:border-neutral-400 dark:hover:border-neutral-500'
              }`}
            >
              {selected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
            </button>
          )}
        </div>
      )}

      {/* Completion toggle */}
      <button
        type="button"
        onClick={() => onToggleComplete(task.id)}
        aria-label={isCompleted ? `Mark "${task.title}" pending` : `Complete "${task.title}"`}
        className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
          isCompleted
            ? 'bg-accent border-[var(--accent-primary)] text-white'
            : 'border-neutral-300 dark:border-neutral-600 hover:border-[var(--accent-primary)]'
        }`}
      >
        {isCompleted && <Check className="w-3 h-3 stroke-[2.5]" />}
      </button>

      {/* Main content + responsive actions */}
      <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onEdit(task)}
            className={`text-left text-sm font-medium leading-snug cursor-pointer hover:underline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] rounded ${
              isCompleted
                ? 'line-through text-neutral-400 dark:text-neutral-500'
                : 'text-neutral-900 dark:text-neutral-100'
            }`}
          >
            {task.title}
          </button>

          {density === 'comfortable' && task.description && (
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400 line-clamp-1">
              {task.description}
            </p>
          )}

          {/* Zero-pill inline metadata with typographic separators */}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500 dark:text-neutral-400">
            <span className={`font-medium ${PRIORITY_TEXT_CLASS[task.priority]}`}>
              {PRIORITY_LABELS[task.priority]}
            </span>

            {category && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: category.color }}
                    aria-hidden="true"
                  />
                  <span>{category.name}</span>
                </span>
              </>
            )}

            {dueLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-mono tabular-nums ${
                    overdue ? 'text-red-600 dark:text-red-400 font-medium' : ''
                  }`}
                >
                  {overdue ? `Overdue (${dueLabel})` : `Due ${dueLabel}`}
                </span>
              </>
            )}

            {task.subtasks.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {doneSubtasks}/{task.subtasks.length} subtasks
                </span>
              </>
            )}

            {task.recurrence.frequency !== 'none' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 capitalize">
                  <Repeat className="w-3 h-3" aria-hidden="true" />
                  {task.recurrence.frequency}
                </span>
              </>
            )}

            {task.reminderEnabled && task.reminderAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-accent">
                  <Bell className="w-3 h-3" aria-hidden="true" />
                  {task.reminderAt.replace('T', ' ').slice(0, 16)}
                </span>
              </>
            )}

            {task.timeSpentMinutes > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{task.timeSpentMinutes}m logged</span>
              </>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-0.5 shrink-0 opacity-85 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
          {onMoveStep && (
            <>
              <button
                type="button"
                onClick={() => onMoveStep(task.id, 'up')}
                aria-label={`Move "${task.title}" up`}
                className="p-1.5 rounded-md text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onMoveStep(task.id, 'down')}
                aria-label={`Move "${task.title}" down`}
                className="p-1.5 rounded-md text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          {!isCompleted && (
            <button
              type="button"
              onClick={() => onStartFocus(task)}
              aria-label={`Focus on "${task.title}"`}
              title="Start Pomodoro Focus"
              className="p-1.5 rounded-md text-neutral-400 hover:text-accent hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label={`Edit "${task.title}"`}
            title="Edit task"
            className="p-1.5 rounded-md text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDuplicate(task.id)}
            aria-label={`Duplicate "${task.title}"`}
            title="Duplicate task"
            className="p-1.5 rounded-md text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            aria-label={`Delete "${task.title}"`}
            title="Delete task"
            className="p-1.5 rounded-md text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
