import { useMemo } from 'react';
import type { SmartNote, TaskItem } from '../types/taskpulse';
import { computeInsights } from '../utils/analyzer';

interface InsightsViewProps {
  tasks: TaskItem[];
  notes: SmartNote[];
}

export function InsightsView({ tasks, notes }: InsightsViewProps) {
  const insights = useMemo(() => computeInsights(tasks, notes), [tasks, notes]);
  const maxDayCount = Math.max(
    1,
    ...insights.activity7Days.flatMap((d) => [d.added, d.done])
  );
  const maxSentimentBase = Math.max(1, notes.length);

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Completion rate</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {insights.completionRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {insights.completedTasks} of {insights.totalTasks} tasks
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active streak</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-emerald-700 dark:text-emerald-400 tabular-nums">
            {insights.streakDays}d
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Consecutive active days</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Notes analyzed</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {insights.totalWords}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tone: {insights.dominantTone}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Actions found</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-blue-700 dark:text-blue-400 tabular-nums">
            {insights.totalActions}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Extracted from notes</p>
        </div>
      </div>

      {/* Offline Takeaways */}
      <section className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Offline takeaways
        </h2>
        <ul className="mt-3 space-y-2 list-disc list-inside text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          {insights.takeaways.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </section>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            7-day task activity
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Tasks added versus completed each day
          </p>

          <div className="mt-6 flex items-end justify-between gap-2 h-44 pt-4">
            {insights.activity7Days.map((day) => {
              const addedHeight = Math.max(4, Math.round((day.added / maxDayCount) * 136));
              const doneHeight = Math.max(4, Math.round((day.done / maxDayCount) * 136));
              return (
                <div
                  key={day.iso}
                  className="flex-1 flex flex-col items-center justify-end gap-2 h-full"
                  title={`${day.label}: ${day.added} added, ${day.done} completed`}
                >
                  <div className="flex items-end gap-1.5 flex-1">
                    <div
                      className="w-3 sm:w-4 rounded-t bg-blue-600 dark:bg-blue-500"
                      style={{ height: `${addedHeight}px` }}
                    />
                    <div
                      className="w-3 sm:w-4 rounded-t bg-emerald-600 dark:bg-emerald-500"
                      style={{ height: `${doneHeight}px` }}
                    />
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-5 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-600 dark:bg-blue-500" aria-hidden="true" />
              Added
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 dark:bg-emerald-500" aria-hidden="true" />
              Completed
            </span>
          </div>
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Note sentiment breakdown
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Tone distribution computed locally from saved notes
          </p>

          <ul className="mt-5 space-y-3.5">
            {Object.entries(insights.sentimentCounts).map(([label, count]) => {
              const pct = Math.round((count / maxSentimentBase) * 100);
              return (
                <li key={label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-700 dark:text-slate-300">{label}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {count} note(s)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-600 dark:bg-blue-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Category & Keywords Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Tasks by category
          </h2>
          {insights.categoryBreakdown.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
              Add tasks to view category distribution.
            </p>
          ) : (
            <ul className="mt-4 space-y-3.5">
              {insights.categoryBreakdown.map((item) => (
                <li key={item.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-700 dark:text-slate-300">{item.category}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {item.count} ({item.pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-slate-700 dark:bg-slate-300"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Recurring keywords
          </h2>
          {insights.topKeywords.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
              Save smart notes to highlight recurring topics.
            </p>
          ) : (
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm tabular-nums">
              {insights.topKeywords.map((kw) => (
                <span key={kw.word} className="text-slate-700 dark:text-slate-300">
                  #{kw.word}{' '}
                  <span className="text-xs text-slate-500 dark:text-slate-400">({kw.count})</span>
                </span>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
