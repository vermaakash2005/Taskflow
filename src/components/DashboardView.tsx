import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  ListTodo,
  Play,
  Plus,
} from 'lucide-react';
import type {
  ActiveView,
  CategoryItem,
  DashboardLayout,
  FocusSession,
  TaskDensity,
  TaskItem,
  UserPreferences,
} from '../types/taskflow';
import {
  buildProductivitySeries,
  computeOverviewMetrics,
  computeProductivityReport,
  isTaskInMyDay,
  isTaskOverdue,
  toLocalDateString,
} from '../utils/taskLogic';
import { DailyProgressRing, ProductivityChart } from './Charts';
import { TaskRow } from './TaskRow';

interface DashboardViewProps {
  tasks: TaskItem[];
  categories: CategoryItem[];
  focusSessions: FocusSession[];
  preferences: UserPreferences;
  loading: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onEditTask: (task: TaskItem) => void;
  onDuplicateTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onStartFocus: (task: TaskItem) => void;
  onQuickAdd: () => void;
  onNavigate: (view: ActiveView) => void;
  onChangeLayout: (layout: DashboardLayout) => void;
}

function getGreeting(now: Date): string {
  const hr = now.getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  tasks,
  categories,
  focusSessions,
  preferences,
  loading,
  selectedIds,
  onToggleSelect,
  onToggleComplete,
  onEditTask,
  onDuplicateTask,
  onDeleteTask,
  onStartFocus,
  onQuickAdd,
  onNavigate,
  onChangeLayout,
}) => {
  const now = new Date();
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const metrics = computeOverviewMetrics(tasks, preferences.dailyGoal, now);
  const report = computeProductivityReport(tasks, focusSessions, preferences.dailyGoal, now);
  const weeklySeries = buildProductivitySeries(tasks, 7, now);
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const todayTasks = tasks
    .filter((t) => t.status !== 'completed' && t.status !== 'archived' && isTaskInMyDay(t, now))
    .slice(0, preferences.dashboardLayout === 'compact' ? 8 : 5);

  const overdueTasks = tasks.filter((t) => isTaskOverdue(t, now));
  const layout = preferences.dashboardLayout;
  const density: TaskDensity = layout === 'compact' ? 'compact' : preferences.density;

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
        <div className="h-14 w-72 rounded-xl bg-neutral-200 dark:bg-neutral-800 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 rounded-xl bg-neutral-200/70 dark:bg-neutral-800/70 animate-pulse"
            />
          ))}
        </div>
        <div className="h-64 rounded-xl bg-neutral-200/70 dark:bg-neutral-800/70 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Greeting & Primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            {formattedDate}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50 text-balance">
            {getGreeting(now)}, {preferences.userName}
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            {report.insight}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className="hidden sm:flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-800"
            role="group"
            aria-label="Dashboard layout"
          >
            {(['balanced', 'focus', 'compact'] as DashboardLayout[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onChangeLayout(mode)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                  layout === mode
                    ? 'bg-white dark:bg-[#222836] text-neutral-900 dark:text-neutral-50 shadow-xs'
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onQuickAdd}
            className="h-9 px-4 rounded-lg bg-accent text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Quick Add</span>
          </button>
        </div>
      </div>

      {/* Overview KPI Cards */}
      <section aria-label="Task overview metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800/90 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400">
            <span>Total Tasks</span>
            <ListTodo className="w-4 h-4 text-neutral-400" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-50">
            {metrics.total}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {metrics.todayTotal} in My Day
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800/90 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400">
            <span>Completed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-50">
            {metrics.completed}
          </div>
          <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 tabular-nums">
            {metrics.completedToday} done today
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800/90 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400">
            <span>Pending</span>
            <Clock className="w-4 h-4 text-sky-500" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-50">
            {metrics.pending}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {report.totalFocusMinutes}m focus logged
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800/90 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400">
            <span>Overdue</span>
            <AlertTriangle
              className={`w-4 h-4 ${
                metrics.overdue > 0 ? 'text-red-500' : 'text-neutral-400'
              }`}
              aria-hidden="true"
            />
          </div>
          <div
            className={`mt-2 text-2xl font-semibold font-mono tabular-nums ${
              metrics.overdue > 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-neutral-900 dark:text-neutral-50'
            }`}
          >
            {metrics.overdue}
          </div>
          <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {overdueTasks.length > 0 ? 'Needs immediate attention' : 'All deadlines on track'}
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <div
        className={`grid gap-6 ${
          layout === 'focus'
            ? 'grid-cols-1 lg:grid-cols-12'
            : 'grid-cols-1 lg:grid-cols-12'
        }`}
      >
        {/* Left/Primary Column: Today's Tasks */}
        <section
          aria-label="Today's upcoming tasks"
          className={`rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800/90 p-5 ${
            layout === 'focus' ? 'lg:col-span-8' : 'lg:col-span-7'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-50">
                Today&apos;s Priorities
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Active tasks due today, pinned to My Day, or overdue
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('my_day')}
              className="text-xs font-medium text-accent hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>Open My Day</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {todayTasks.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                Your slate for {toLocalDateString(now)} is clear
              </p>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                Add a task to My Day or start a Pomodoro focus block.
              </p>
              <button
                type="button"
                onClick={onQuickAdd}
                className="mt-4 h-8 px-3.5 rounded-lg bg-accent text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Task for Today</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
              {todayTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  category={categoryMap.get(task.categoryId)}
                  density={density}
                  selected={selectedIds.has(task.id)}
                  showSelect={false}
                  variant="list-item"
                  onToggleSelect={onToggleSelect}
                  onToggleComplete={onToggleComplete}
                  onEdit={onEditTask}
                  onDuplicate={onDuplicateTask}
                  onDelete={onDeleteTask}
                  onStartFocus={onStartFocus}
                />
              ))}
            </div>
          )}
        </section>

        {/* Right Column: Progress Ring + Weekly Productivity Chart */}
        <div
          className={`space-y-6 ${
            layout === 'focus' ? 'lg:col-span-4' : 'lg:col-span-5'
          }`}
        >
          {/* Daily Progress Ring + Streak */}
          <section
            aria-label="Daily productivity progress"
            className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800/90 p-5"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-50">
                  Daily Progress
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Goal: {preferences.dailyGoal} tasks / day
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                <Flame className="w-4 h-4" aria-hidden="true" />
                <span>{report.streak}d streak</span>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <DailyProgressRing
                percent={metrics.dailyProgressPercent}
                completed={metrics.completedToday}
                goal={preferences.dailyGoal}
              />
              <div className="flex-1 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-neutral-500 dark:text-neutral-400">Productivity Score</span>
                  <span className="font-mono font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                    {report.score}/100
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-neutral-500 dark:text-neutral-400">On-Time Rate</span>
                  <span className="font-mono font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                    {report.onTimeRate}%
                  </span>
                </div>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('focus_matrix')}
                    className="w-full h-8 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 text-accent" />
                    <span>Enter Focus Mode</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Weekly Chart */}
          <section
            aria-label="Weekly productivity chart"
            className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800/90 p-5"
          >
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-50">
                  Weekly Velocity
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Completed vs added tasks (last 7 days)
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="text-xs font-medium text-accent hover:underline whitespace-nowrap cursor-pointer"
              >
                Full Report
              </button>
            </div>
            <ProductivityChart data={weeklySeries} height={165} />
            <div className="mt-2 flex items-center gap-4 text-[11px] text-neutral-500 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-accent inline-block" />
                Completed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-neutral-300 dark:bg-neutral-700 inline-block" />
                Added
              </span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
