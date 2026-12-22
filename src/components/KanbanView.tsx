import React, { useState } from 'react';
import { ArrowRight, Check, Plus } from 'lucide-react';
import type { CategoryItem, TaskItem, TaskStatus } from '../types/taskflow';
import { PRIORITY_LABELS, isTaskOverdue } from '../utils/taskLogic';

interface KanbanViewProps {
  tasks: TaskItem[];
  categories: CategoryItem[];
  onChangeStatus: (taskId: string, status: TaskStatus) => void;
  onEditTask: (task: TaskItem) => void;
  onNewTask: () => void;
}

const COLUMNS: { id: Extract<TaskStatus, 'todo' | 'in_progress' | 'completed'>; title: string }[] = [
  { id: 'todo', title: 'To Do' },
  { id: 'in_progress', title: 'In Progress' },
  { id: 'completed', title: 'Completed' },
];

export const KanbanView: React.FC<KanbanViewProps> = ({
  tasks,
  categories,
  onChangeStatus,
  onEditTask,
  onNewTask,
}) => {
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [hoverCol, setHoverCol] = useState<TaskStatus | null>(null);
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
            Kanban Board
          </h1>
          <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">
            Drag and drop tasks across workflow stages, or use quick stage controls.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewTask}
          className="h-9 px-4 rounded-lg bg-accent text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Task</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.id);
          const isDropTarget = hoverCol === col.id;

          return (
            <section
              key={col.id}
              aria-label={`${col.title} column`}
              onDragOver={(e) => {
                e.preventDefault();
                setHoverCol(col.id);
              }}
              onDragLeave={() => setHoverCol(null)}
              onDrop={(e) => {
                e.preventDefault();
                if (dragTaskId) {
                  onChangeStatus(dragTaskId, col.id);
                }
                setDragTaskId(null);
                setHoverCol(null);
              }}
              className={`rounded-xl border p-3.5 min-h-[420px] transition-colors ${
                isDropTarget
                  ? 'bg-accent-soft border-[var(--accent-primary)]'
                  : 'bg-neutral-50/70 dark:bg-[#11141C] border-neutral-200 dark:border-neutral-800'
              }`}
            >
              <div className="flex items-center justify-between mb-3 px-1">
                <h2 className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                  {col.title}
                </h2>
                <span className="text-xs font-mono tabular-nums text-neutral-400">
                  {colTasks.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {colTasks.length === 0 ? (
                  <div className="py-10 text-center rounded-lg border border-dashed border-neutral-200 dark:border-neutral-800 text-xs text-neutral-400">
                    Drop tasks here
                  </div>
                ) : (
                  colTasks.map((task) => {
                    const cat = categoryMap.get(task.categoryId);
                    const overdue = isTaskOverdue(task);
                    const nextStage: TaskStatus =
                      col.id === 'todo'
                        ? 'in_progress'
                        : col.id === 'in_progress'
                        ? 'completed'
                        : 'todo';

                    return (
                      <article
                        key={task.id}
                        draggable
                        onDragStart={() => setDragTaskId(task.id)}
                        onDragEnd={() => {
                          setDragTaskId(null);
                          setHoverCol(null);
                        }}
                        className="rounded-xl bg-white dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-800 p-3.5 cursor-grab active:cursor-grabbing hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          className={`text-left text-sm font-medium leading-snug hover:underline cursor-pointer ${
                            task.status === 'completed'
                              ? 'line-through text-neutral-400'
                              : 'text-neutral-900 dark:text-neutral-100'
                          }`}
                        >
                          {task.title}
                        </button>

                        {task.description && (
                          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2">
                            {task.description}
                          </p>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                          <span
                            className={
                              task.priority === 'urgent'
                                ? 'text-red-500 font-medium'
                                : task.priority === 'high'
                                ? 'text-amber-500 font-medium'
                                : ''
                            }
                          >
                            {PRIORITY_LABELS[task.priority]}
                          </span>
                          {cat && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <span
                                  className="w-1.5 h-1.5 rounded-full"
                                  style={{ backgroundColor: cat.color }}
                                />
                                {cat.name}
                              </span>
                            </>
                          )}
                          {task.dueDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className={`font-mono tabular-nums ${overdue ? 'text-red-500' : ''}`}>
                                {task.dueDate}
                              </span>
                            </>
                          )}
                        </div>

                        <div className="mt-3 pt-2 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-end gap-1.5">
                          {col.id !== 'completed' ? (
                            <button
                              type="button"
                              onClick={() => onChangeStatus(task.id, nextStage)}
                              aria-label={`Move "${task.title}" to ${
                                nextStage === 'in_progress' ? 'In Progress' : 'Completed'
                              }`}
                              className="text-[11px] font-medium text-accent hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              {nextStage === 'completed' ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  <span>Complete</span>
                                </>
                              ) : (
                                <>
                                  <span>Start Progress</span>
                                  <ArrowRight className="w-3 h-3" />
                                </>
                              )}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onChangeStatus(task.id, 'todo')}
                              aria-label={`Reopen "${task.title}"`}
                              className="text-[11px] font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
                            >
                              Reopen
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
