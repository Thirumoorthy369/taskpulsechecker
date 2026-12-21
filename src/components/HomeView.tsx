import { ArrowRight, Pin } from 'lucide-react';
import type {
  AppTab,
  Priority,
  SmartNote,
  TaskItem,
  WidgetCount,
  WidgetFilter,
} from '../types/taskpulse';
import { PRIORITY_RANK } from '../types/taskpulse';
import { formatDue, todayISO } from '../utils/analyzer';
import { RecentWidget } from './RecentWidget';

interface HomeViewProps {
  tasks: TaskItem[];
  notes: SmartNote[];
  widgetFilter: WidgetFilter;
  widgetCount: WidgetCount;
  onWidgetFilterChange: (filter: WidgetFilter) => void;
  onWidgetCountChange: (count: WidgetCount) => void;
  onToggleTask: (id: string) => void;
  onEditTask: (task: TaskItem) => void;
  onQuickAdd: (title: string, priority: Priority, category: import('../types/taskpulse').Category, dueDate: string) => void;
  onNavigate: (tab: AppTab) => void;
  onOpenStandalone: () => void;
}

const PRIORITY_TEXT: Record<Priority, string> = {
  critical: 'text-rose-700 dark:text-rose-400',
  high: 'text-amber-700 dark:text-amber-400',
  medium: 'text-blue-700 dark:text-blue-400',
  low: 'text-slate-500 dark:text-slate-400',
};

export function HomeView({
  tasks,
  notes,
  widgetFilter,
  widgetCount,
  onWidgetFilterChange,
  onWidgetCountChange,
  onToggleTask,
  onEditTask,
  onQuickAdd,
  onNavigate,
  onOpenStandalone,
}: HomeViewProps) {
  const today = todayISO();
  const active = tasks.filter((t) => t.status !== 'done');
  const completed = tasks.filter((t) => t.status === 'done');
  const dueToday = active.filter((t) => t.dueDate === today).length;
  const urgentOpen = active.filter((t) => t.priority === 'critical' || t.priority === 'high').length;
  const rate = tasks.length ? Math.round((completed.length / tasks.length) * 100) : 0;
  const extractedCount = notes.reduce((sum, n) => sum + (n.analysis?.actionItems?.length || 0), 0);

  const dueSoon = [...active]
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31') ||
        PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]
    )
    .slice(0, 4);

  const latestNote = [...notes].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  )[0];

  return (
    <div className="space-y-5">
      <RecentWidget
        tasks={tasks}
        filter={widgetFilter}
        count={widgetCount}
        onFilterChange={onWidgetFilterChange}
        onCountChange={onWidgetCountChange}
        onToggleTask={onToggleTask}
        onEditTask={onEditTask}
        onQuickAdd={onQuickAdd}
        onOpenStandalone={onOpenStandalone}
      />

      {/* Full-width 4-column summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active tasks</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {active.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {dueToday} due today
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Completed</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {completed.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {rate}% completion rate
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">High &amp; critical</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-amber-700 dark:text-amber-400 tabular-nums">
            {urgentOpen}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Open priorities</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Smart notes</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-blue-700 dark:text-blue-400 tabular-nums">
            {notes.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {extractedCount} action items found
          </p>
        </div>
      </div>

      {/* Balanced 2-column split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <div className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Due soon &amp; pinned
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {dueSoon.length === 0 ? (
            <p className="py-8 text-sm text-slate-500 dark:text-slate-400 text-center">
              All clear — no pending tasks right now.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {dueSoon.map((task) => (
                <li key={task.id}>
                  <button
                    type="button"
                    onClick={() => onEditTask(task)}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left group cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                        {task.pinned && (
                          <Pin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" aria-label="Pinned" />
                        )}
                        <span className="truncate">{task.title}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {task.dueDate ? formatDue(task.dueDate) : task.category}
                      </p>
                    </div>
                    <span className={`text-xs font-semibold capitalize shrink-0 ${PRIORITY_TEXT[task.priority]}`}>
                      {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Latest note analysis
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Open notes</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {!latestNote ? (
            <p className="py-8 text-sm text-slate-500 dark:text-slate-400 text-center">
              Write a note in Smart Notes to analyze tone, dates, and action items offline.
            </p>
          ) : (
            <div className="pt-4 flex-1 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {latestNote.title}
                  </h4>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0">
                    {latestNote.analysis.sentimentLabel}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
                  {latestNote.content}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span>{latestNote.analysis.words} words</span>
                <span aria-hidden="true">·</span>
                <span>{latestNote.analysis.actionItems.length} action item(s)</span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">
                  Signal: {latestNote.analysis.detectedPriority}
                </span>
                {latestNote.analysis.keywords.slice(0, 3).map((k) => (
                  <span key={k.word} className="text-blue-600 dark:text-blue-400">
                    · #{k.word}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
