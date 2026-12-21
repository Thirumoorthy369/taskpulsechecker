import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Check, Plus, SlidersHorizontal } from 'lucide-react';
import {
  CATEGORIES,
  type Category,
  type Priority,
  type TaskItem,
  type WidgetCount,
  type WidgetFilter,
} from '../types/taskpulse';
import { formatDue, getRecentWidgetTasks, relativeTime } from '../utils/analyzer';

interface RecentWidgetProps {
  tasks: TaskItem[];
  filter: WidgetFilter;
  count: WidgetCount;
  onFilterChange: (filter: WidgetFilter) => void;
  onCountChange: (count: WidgetCount) => void;
  onToggleTask: (id: string) => void;
  onEditTask: (task: TaskItem) => void;
  onQuickAdd: (title: string, priority: Priority, category: Category, dueDate: string) => void;
  standalone?: boolean;
  onOpenStandalone?: () => void;
  onExitStandalone?: () => void;
}

const PRIORITY_TEXT_CLASS: Record<Priority, string> = {
  critical: 'text-rose-700 dark:text-rose-400 font-semibold',
  high: 'text-amber-700 dark:text-amber-400 font-semibold',
  medium: 'text-blue-700 dark:text-blue-400 font-medium',
  low: 'text-slate-500 dark:text-slate-400 font-medium',
};

const PRIORITY_LABEL: Record<Priority, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

const FILTER_OPTIONS: Array<{ id: WidgetFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'pinned', label: 'Pinned' },
  { id: 'overdue', label: 'Overdue' },
];

const EMPTY_MESSAGES: Record<WidgetFilter, string> = {
  all: 'No tasks saved yet. Add a task below and it will pin right into this widget.',
  pending: 'All recent tasks are completed. Switch to All or add a new task below.',
  pinned: 'No pinned tasks yet. Open any task and enable Pin to keep it here.',
  overdue: 'No overdue tasks — everything scheduled is on track.',
};

const FILTER_HEADINGS: Record<WidgetFilter, string> = {
  all: 'Recently added tasks',
  pending: 'Recent pending tasks',
  pinned: 'Pinned priority tasks',
  overdue: 'Overdue tasks',
};

export function RecentWidget({
  tasks,
  filter,
  count,
  onFilterChange,
  onCountChange,
  onToggleTask,
  onEditTask,
  onQuickAdd,
  standalone = false,
  onOpenStandalone,
  onExitStandalone,
}: RecentWidgetProps) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [category, setCategory] = useState<Category>('Work');
  const [dueDate, setDueDate] = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const [error, setError] = useState('');

  const topTasks = getRecentWidgetTasks(tasks, filter, count);
  const pendingCount = tasks.filter((t) => t.status !== 'done').length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = title.trim();
    if (!cleaned) {
      setError('Enter a task title to add it to your widget.');
      return;
    }
    setError('');
    onQuickAdd(cleaned, priority, category, dueDate);
    setTitle('');
    setDueDate('');
  };

  return (
    <section
      aria-label={`Recent ${count} Tasks Widget`}
      data-testid="recent-widget"
      className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-4 sm:p-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div className="min-w-0">
          <p className="text-[11px] sm:text-xs font-semibold text-blue-600 dark:text-blue-400 tracking-wide truncate tabular-nums">
            Home Screen Widget · Recent {count}
          </p>
          <h2 className="mt-0.5 text-base sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
            {FILTER_HEADINGS[filter]}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            className="inline-flex items-center gap-0.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/90"
            role="tablist"
            aria-label="Widget task count"
          >
            {([3, 5] as WidgetCount[]).map((size) => (
              <button
                key={size}
                type="button"
                role="tab"
                aria-selected={count === size}
                aria-label={`Show recent ${size} tasks`}
                onClick={() => onCountChange(size)}
                className={`min-h-[30px] min-w-[28px] px-2 py-1 text-xs font-semibold font-mono-num rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  count === size
                    ? 'bg-white dark:bg-[#131A24] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {size}
              </button>
            ))}
          </div>

          <div
            className="inline-flex items-center gap-0.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/90 max-w-full overflow-x-auto"
            role="tablist"
            aria-label="Widget task filter"
          >
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={filter === opt.id}
                onClick={() => onFilterChange(opt.id)}
                className={`min-h-[30px] px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === opt.id
                    ? 'bg-white dark:bg-[#131A24] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <ul className="divide-y divide-slate-100 dark:divide-slate-800/80" data-testid="widget-task-list">
        {topTasks.length === 0 ? (
          <li className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            {EMPTY_MESSAGES[filter]}
          </li>
        ) : (
          topTasks.map((task, idx) => {
            const isDone = task.status === 'done';
            return (
              <li key={task.id} className="flex items-center gap-3 py-2.5 group">
                <span className="w-5 text-center text-xs font-mono-num text-slate-400 dark:text-slate-500 shrink-0">
                  {idx + 1}
                </span>

                <button
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  aria-label={
                    isDone ? `Mark '${task.title}' as incomplete` : `Mark '${task.title}' as complete`
                  }
                  aria-pressed={isDone}
                  className={`w-7 h-7 sm:w-6 sm:h-6 rounded-full flex items-center justify-center border transition-colors shrink-0 cursor-pointer ${
                    isDone
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300 dark:border-slate-600 hover:border-blue-600 dark:hover:border-blue-400'
                  }`}
                >
                  {isDone && <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />}
                </button>

                <button
                  type="button"
                  onClick={() => onEditTask(task)}
                  className="flex-1 min-w-0 text-left cursor-pointer"
                >
                  <div
                    className={`text-sm font-medium truncate ${
                      isDone
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors'
                    }`}
                  >
                    {task.title}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{task.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{relativeTime(task.createdAt)}</span>
                    {task.dueDate && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{formatDue(task.dueDate)}</span>
                      </>
                    )}
                  </div>
                </button>

                <span className={`text-xs shrink-0 whitespace-nowrap ${PRIORITY_TEXT_CLASS[task.priority]}`}>
                  {PRIORITY_LABEL[task.priority]}
                </span>
              </li>
            );
          })
        )}
      </ul>

      <form onSubmit={handleSubmit} className="pt-3.5 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2">
          <label htmlFor="widget-quick-add" className="sr-only">
            Quick add task
          </label>
          <input
            id="widget-quick-add"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            placeholder="Quick-add task to pin here..."
            autoComplete="off"
            className="flex-1 min-w-0 min-h-[42px] px-3.5 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
          />
          <div className="flex gap-2 w-full sm:w-auto">
            <label htmlFor="widget-quick-priority" className="sr-only">
              Task priority
            </label>
            <select
              id="widget-quick-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="flex-1 sm:flex-none min-h-[42px] px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 cursor-pointer"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
            <button
              type="button"
              onClick={() => setShowOptions((prev) => !prev)}
              aria-label="Toggle category and due date options"
              aria-expanded={showOptions}
              title="Category & due date"
              className={`min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-lg border transition-colors shrink-0 cursor-pointer ${
                showOptions || dueDate || category !== 'Work'
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-5 sm:px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </div>

        {showOptions && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" data-testid="quick-add-options">
            <label className="sr-only" htmlFor="widget-quick-category">
              Category
            </label>
            <select
              id="widget-quick-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              className="min-h-[38px] px-3 py-1.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  Category: {c}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="widget-quick-due">
              Due date
            </label>
            <input
              id="widget-quick-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="min-h-[38px] px-3 py-1.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
          </div>
        )}

        {error && (
          <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">
            {error}
          </p>
        )}
      </form>

      <div className="mt-3 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
        <span>
          {pendingCount} pending · {tasks.length} total · Saved offline on device
        </span>
        {standalone ? (
          <button
            type="button"
            onClick={onExitStandalone}
            className="font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Full App
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenStandalone}
            className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Launch Widget View</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}
