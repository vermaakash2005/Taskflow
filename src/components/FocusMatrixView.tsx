import React, { useEffect, useState } from 'react';
import {
  Check,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from 'lucide-react';
import type { CategoryItem, FocusSession, TaskItem } from '../types/taskflow';
import {
  classifyEisenhower,
  type EisenhowerQuadrant,
} from '../utils/taskLogic';

interface FocusMatrixViewProps {
  tasks: TaskItem[];
  categories: CategoryItem[];
  focusSessions: FocusSession[];
  activeTaskId: string | null;
  onSelectActiveTask: (taskId: string | null) => void;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  onUpdatePomodoroDurations: (focus: number, shortBreak: number, longBreak: number) => void;
  onCompleteFocusBlock: (mode: 'focus' | 'short_break' | 'long_break', minutes: number, taskId: string | null) => void;
  onToggleCompleteTask: (id: string) => void;
  onAssignEisenhower: (taskId: string, quadrant: EisenhowerQuadrant) => void;
  onEditTask: (task: TaskItem) => void;
}

const QUADRANTS: {
  id: EisenhowerQuadrant;
  title: string;
  subtitle: string;
}[] = [
  { id: 'do_first', title: 'Do First', subtitle: 'Urgent & Important' },
  { id: 'schedule', title: 'Schedule', subtitle: 'Important, Not Urgent' },
  { id: 'delegate', title: 'Delegate', subtitle: 'Urgent, Not Important' },
  { id: 'eliminate', title: 'Defer / Eliminate', subtitle: 'Neither Urgent nor Important' },
];

export const FocusMatrixView: React.FC<FocusMatrixViewProps> = ({
  tasks,
  categories,
  focusSessions,
  activeTaskId,
  onSelectActiveTask,
  focusMinutes,
  shortBreakMinutes,
  longBreakMinutes,
  onUpdatePomodoroDurations,
  onCompleteFocusBlock,
  onToggleCompleteTask,
  onAssignEisenhower,
  onEditTask,
}) => {
  const [mode, setMode] = useState<'focus' | 'short_break' | 'long_break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(focusMinutes * 60);
  const [running, setRunning] = useState(false);
  const [immersiveFocus, setImmersiveFocus] = useState(false);

  const activeTasks = tasks.filter(
    (t) => t.status !== 'completed' && t.status !== 'archived'
  );
  const selectedTask = activeTasks.find((t) => t.id === activeTaskId) || null;
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const durationForMode = (m: typeof mode) =>
    m === 'focus'
      ? focusMinutes
      : m === 'short_break'
      ? shortBreakMinutes
      : longBreakMinutes;

  useEffect(() => {
    if (!running) {
      setSecondsLeft(durationForMode(mode) * 60);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusMinutes, shortBreakMinutes, longBreakMinutes, mode]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          const mins = durationForMode(mode);
          onCompleteFocusBlock(mode, mins, mode === 'focus' ? activeTaskId : null);
          const nextMode = mode === 'focus' ? 'short_break' : 'focus';
          setMode(nextMode);
          return durationForMode(nextMode) * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode, activeTaskId]);

  const minsStr = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsStr = String(secondsLeft % 60).padStart(2, '0');
  const totalSecs = Math.max(60, durationForMode(mode) * 60);
  const progressPct = Math.round(((totalSecs - secondsLeft) / totalSecs) * 100);

  const switchMode = (nextMode: typeof mode) => {
    setRunning(false);
    setMode(nextMode);
    setSecondsLeft(durationForMode(nextMode) * 60);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
            Focus Timer &amp; Eisenhower Matrix
          </h1>
          <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">
            Run distraction-free Pomodoro blocks and prioritize tasks by urgency and importance.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setImmersiveFocus(true)}
          className="h-9 px-4 rounded-lg bg-accent text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
          <span>Distraction-Free Focus</span>
        </button>
      </div>

      {/* Pomodoro Card */}
      <section className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 p-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 flex flex-col items-center text-center">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 mb-4">
              <button
                type="button"
                onClick={() => switchMode('focus')}
                className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                  mode === 'focus'
                    ? 'bg-white dark:bg-[#222836] text-neutral-900 dark:text-neutral-50 shadow-xs'
                    : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                Focus ({focusMinutes}m)
              </button>
              <button
                type="button"
                onClick={() => switchMode('short_break')}
                className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                  mode === 'short_break'
                    ? 'bg-white dark:bg-[#222836] text-neutral-900 dark:text-neutral-50 shadow-xs'
                    : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                Short Break ({shortBreakMinutes}m)
              </button>
              <button
                type="button"
                onClick={() => switchMode('long_break')}
                className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                  mode === 'long_break'
                    ? 'bg-white dark:bg-[#222836] text-neutral-900 dark:text-neutral-50 shadow-xs'
                    : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                Long Break ({longBreakMinutes}m)
              </button>
            </div>

            <div className="text-5xl font-semibold font-mono tabular-nums tracking-tight text-neutral-900 dark:text-neutral-50">
              {minsStr}:{secsStr}
            </div>

            <div className="w-full max-w-xs h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 mt-4 overflow-hidden">
              <div
                className="h-full bg-accent transition-[width] duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="h-10 px-6 rounded-lg bg-accent text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{running ? 'Pause' : 'Start Session'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(durationForMode(mode) * 60);
                }}
                aria-label="Reset Pomodoro timer"
                className="h-10 w-10 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 inline-flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div>
              <label
                htmlFor="focus-task-select"
                className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1"
              >
                Linked Task (logs completed focus minutes automatically)
              </label>
              <select
                id="focus-task-select"
                value={activeTaskId || ''}
                onChange={(e) => onSelectActiveTask(e.target.value || null)}
                className="w-full h-9 px-3 rounded-lg text-sm bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100"
              >
                <option value="">No specific task (general deep work)</option>
                {activeTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.timeSpentMinutes}m logged)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="pomo-focus-len" className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1">
                  Focus (min)
                </label>
                <input
                  id="pomo-focus-len"
                  type="number"
                  min={5}
                  max={120}
                  value={focusMinutes}
                  onChange={(e) =>
                    onUpdatePomodoroDurations(
                      Math.max(5, Number(e.target.value) || 25),
                      shortBreakMinutes,
                      longBreakMinutes
                    )
                  }
                  className="w-full h-9 px-2.5 rounded-lg text-sm font-mono bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100"
                />
              </div>
              <div>
                <label htmlFor="pomo-short-len" className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1">
                  Short Break
                </label>
                <input
                  id="pomo-short-len"
                  type="number"
                  min={1}
                  max={30}
                  value={shortBreakMinutes}
                  onChange={(e) =>
                    onUpdatePomodoroDurations(
                      focusMinutes,
                      Math.max(1, Number(e.target.value) || 5),
                      longBreakMinutes
                    )
                  }
                  className="w-full h-9 px-2.5 rounded-lg text-sm font-mono bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100"
                />
              </div>
              <div>
                <label htmlFor="pomo-long-len" className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1">
                  Long Break
                </label>
                <input
                  id="pomo-long-len"
                  type="number"
                  min={5}
                  max={60}
                  value={longBreakMinutes}
                  onChange={(e) =>
                    onUpdatePomodoroDurations(
                      focusMinutes,
                      shortBreakMinutes,
                      Math.max(5, Number(e.target.value) || 15)
                    )
                  }
                  className="w-full h-9 px-2.5 rounded-lg text-sm font-mono bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1.5">
                <Timer className="w-3.5 h-3.5" />
                Completed focus sessions:
              </span>
              <span className="font-mono font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                {focusSessions.filter((s) => s.mode === 'focus').length} blocks (
                {focusSessions
                  .filter((s) => s.mode === 'focus')
                  .reduce((sum, s) => sum + s.durationMinutes, 0)}
                m)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Eisenhower Matrix */}
      <section aria-label="Eisenhower Matrix">
        <div className="mb-3">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-50">
            Eisenhower Decision Matrix
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Reassign any active task between quadrants to balance urgency and long-term importance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {QUADRANTS.map((q) => {
            const qTasks = activeTasks.filter((t) => classifyEisenhower(t) === q.id);

            return (
              <div
                key={q.id}
                className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 p-4 flex flex-col min-h-[220px]"
              >
                <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-neutral-100 dark:border-neutral-800">
                  <div>
                    <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      {q.title}
                    </h3>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">{q.subtitle}</p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-neutral-400">
                    {qTasks.length}
                  </span>
                </div>

                {qTasks.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-xs text-neutral-400 py-6">
                    No tasks in this quadrant
                  </div>
                ) : (
                  <div className="space-y-2">
                    {qTasks.map((task) => {
                      const cat = categoryMap.get(task.categoryId);
                      return (
                        <div
                          key={task.id}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200/80 dark:border-neutral-800/80"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <button
                              type="button"
                              onClick={() => onToggleCompleteTask(task.id)}
                              aria-label={`Complete ${task.title}`}
                              className="w-4 h-4 rounded-full border border-neutral-300 dark:border-neutral-600 hover:border-[var(--accent-primary)] shrink-0 cursor-pointer"
                            />
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => onEditTask(task)}
                                className="text-xs font-medium text-neutral-900 dark:text-neutral-100 hover:underline truncate block text-left cursor-pointer"
                              >
                                {task.title}
                              </button>
                              <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                                {cat?.name || 'General'}
                                {task.dueDate ? ` · ${task.dueDate}` : ''}
                              </div>
                            </div>
                          </div>

                          <select
                            aria-label={`Move "${task.title}" to quadrant`}
                            value={q.id}
                            onChange={(e) =>
                              onAssignEisenhower(task.id, e.target.value as EisenhowerQuadrant)
                            }
                            className="h-7 px-1.5 rounded text-[11px] bg-white dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 shrink-0"
                          >
                            <option value="do_first">Do First</option>
                            <option value="schedule">Schedule</option>
                            <option value="delegate">Delegate</option>
                            <option value="eliminate">Defer</option>
                          </select>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Distraction-free Focus Mode Overlay */}
      {immersiveFocus && (
        <div
          className="fixed inset-0 z-50 bg-[#0B0D12] text-neutral-100 flex flex-col items-center justify-center p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Distraction-free Focus Mode"
        >
          <button
            type="button"
            onClick={() => setImmersiveFocus(false)}
            aria-label="Exit Focus Mode"
            className="absolute top-5 right-5 h-9 px-3.5 rounded-lg border border-neutral-800 text-xs font-medium text-neutral-300 hover:bg-neutral-900 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Minimize2 className="w-4 h-4" />
            <span>Exit Focus Mode</span>
          </button>

          <div className="max-w-lg w-full text-center space-y-6">
            <div className="text-xs font-medium text-neutral-400 uppercase tracking-widest">
              {mode === 'focus'
                ? 'Deep Focus Session'
                : mode === 'short_break'
                ? 'Short Break'
                : 'Long Break'}
            </div>

            <div className="text-7xl sm:text-8xl font-semibold font-mono tabular-nums tracking-tight">
              {minsStr}:{secsStr}
            </div>

            {selectedTask ? (
              <div className="p-4 rounded-xl bg-[#13161F] border border-neutral-800 text-left">
                <div className="text-xs text-neutral-400 mb-1">Active Task</div>
                <div className="flex items-center justify-between gap-3">
                  <div className="text-base font-medium text-neutral-100">
                    {selectedTask.title}
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleCompleteTask(selectedTask.id)}
                    className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Complete</span>
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-neutral-400">
                Stay focused on a single priority until the chime sounds.
              </p>
            )}

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="h-11 px-8 rounded-xl bg-accent text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{running ? 'Pause Timer' : 'Start Timer'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(durationForMode(mode) * 60);
                }}
                className="h-11 px-4 rounded-xl border border-neutral-800 text-sm text-neutral-300 hover:bg-neutral-900 cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
