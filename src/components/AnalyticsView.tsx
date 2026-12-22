import React, { useState } from 'react';
import { Award, Clock, Flame, Lightbulb, Target } from 'lucide-react';
import type { CategoryItem, FocusSession, TaskItem } from '../types/taskflow';
import {
  buildProductivitySeries,
  computeOverviewMetrics,
  computeProductivityReport,
} from '../utils/taskLogic';
import { ProductivityChart } from './Charts';

interface AnalyticsViewProps {
  tasks: TaskItem[];
  categories: CategoryItem[];
  focusSessions: FocusSession[];
  dailyGoal: number;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  tasks,
  categories,
  focusSessions,
  dailyGoal,
}) => {
  const [range, setRange] = useState<'weekly' | 'monthly'>('weekly');
  const now = new Date();
  const report = computeProductivityReport(tasks, focusSessions, dailyGoal, now);
  const overview = computeOverviewMetrics(tasks, dailyGoal, now);
  const series = buildProductivitySeries(tasks, range === 'weekly' ? 7 : 30, now);

  const nonArchived = tasks.filter((t) => t.status !== 'archived');
  const categoryStats = categories.map((cat) => {
    const catTasks = nonArchived.filter((t) => t.categoryId === cat.id);
    const done = catTasks.filter((t) => t.status === 'completed').length;
    const minutes = catTasks.reduce((s, t) => s + (t.timeSpentMinutes || 0), 0);
    return {
      ...cat,
      total: catTasks.length,
      done,
      minutes,
      pct: catTasks.length > 0 ? Math.round((done / catTasks.length) * 100) : 0,
    };
  });

  const periodCompleted = series.reduce((s, d) => s + d.completed, 0);
  const periodCreated = series.reduce((s, d) => s + d.created, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
            Analytics &amp; Insights
          </h1>
          <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">
            Real performance trends computed locally from your tasks and focus blocks.
          </p>
        </div>

        <div className="flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-800 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setRange('weekly')}
            className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
              range === 'weekly'
                ? 'bg-white dark:bg-[#222836] text-neutral-900 dark:text-neutral-50 shadow-xs'
                : 'text-neutral-500 dark:text-neutral-400'
            }`}
          >
            Weekly Report
          </button>
          <button
            type="button"
            onClick={() => setRange('monthly')}
            className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
              range === 'monthly'
                ? 'bg-white dark:bg-[#222836] text-neutral-900 dark:text-neutral-50 shadow-xs'
                : 'text-neutral-500 dark:text-neutral-400'
            }`}
          >
            Monthly Report
          </button>
        </div>
      </div>

      {/* Insight Banner */}
      <div className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 p-4 flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
          <Lightbulb className="w-4 h-4" />
        </div>
        <div>
          <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Daily Insight
          </div>
          <p className="mt-0.5 text-sm text-neutral-600 dark:text-neutral-300">{report.insight}</p>
        </div>
      </div>

      {/* Core Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 p-4">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>Productivity Score</span>
            <Award className="w-4 h-4 text-accent" />
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-50">
            {report.score}
            <span className="text-sm text-neutral-400 font-normal">/100</span>
          </div>
          <div className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            40% goal · 35% on-time · 25% health
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 p-4">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>Completion Streak</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-50">
            {report.streak} {report.streak === 1 ? 'day' : 'days'}
          </div>
          <div className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
            {overview.completedToday}/{dailyGoal} completed today
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 p-4">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>On-Time Rate</span>
            <Target className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-50">
            {report.onTimeRate}%
          </div>
          <div className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
            Completed on or before due date
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 p-4">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>Time Tracked</span>
            <Clock className="w-4 h-4 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-50">
            {report.totalTaskMinutes}m
          </div>
          <div className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
            {report.totalFocusMinutes}m in Pomodoro sessions
          </div>
        </div>
      </div>

      {/* Main Chart + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                {range === 'weekly' ? '7-Day Performance' : '30-Day Performance'}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                {periodCompleted} tasks completed · {periodCreated} tasks created
              </p>
            </div>
          </div>
          <ProductivityChart data={series} height={220} />
        </section>

        <section className="lg:col-span-5 rounded-xl bg-white dark:bg-[#13161F] border border-neutral-200 dark:border-neutral-800 p-5">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 mb-1">
            Category Breakdown
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-4">
            Completion ratio &amp; time logged per category
          </p>

          <div className="space-y-3.5">
            {categoryStats.map((cat) => (
              <div key={cat.id}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-neutral-800 dark:text-neutral-200 inline-flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    {cat.name}
                  </span>
                  <span className="font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                    {cat.done}/{cat.total} ({cat.pct}%) · {cat.minutes}m
                  </span>
                </div>
                <div className="h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-[width] duration-300"
                    style={{
                      width: `${cat.pct}%`,
                      backgroundColor: cat.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
