import { useState, type DragEvent } from 'react';
import {
  Check,
  CheckSquare,
  GripVertical,
  Pencil,
  Pin,
  Plus,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import {
  CATEGORIES,
  PRIORITIES,
  type Category,
  type Priority,
  type TaskFilters,
  type TaskItem,
  type TaskSort,
  type TaskStatus,
  type TaskViewMode,
} from '../types/taskpulse';
import {
  filterAndSortTasks,
  formatDue,
  groupTasksForToday,
  relativeTime,
} from '../utils/analyzer';

interface TasksViewProps {
  tasks: TaskItem[];
  filters: TaskFilters;
  viewMode: TaskViewMode;
  onFiltersChange: (next: TaskFilters) => void;
  onViewModeChange: (mode: TaskViewMode) => void;
  onNewTask: () => void;
  onNewTaskForToday: () => void;
  onEditTask: (task: TaskItem) => void;
  onToggleTask: (id: string) => void;
  onCycleStatus: (id: string) => void;
  onUpdateTaskStatus: (id: string, status: TaskStatus) => void;
  onDeleteTask: (id: string) => void;
  onBulkUpdateStatus: (ids: string[], status: TaskStatus) => void;
  onBulkDelete: (ids: string[]) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
}

const PRIORITY_TEXT: Record<Priority, string> = {
  critical: 'text-rose-700 dark:text-rose-400 font-semibold',
  high: 'text-amber-700 dark:text-amber-400 font-semibold',
  medium: 'text-blue-700 dark:text-blue-400 font-medium',
  low: 'text-slate-500 dark:text-slate-400 font-medium',
};

const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'To do',
  'in-progress': 'In progress',
  done: 'Done',
};

export function TasksView({
  tasks,
  filters,
  viewMode,
  onFiltersChange,
  onViewModeChange,
  onNewTask,
  onNewTaskForToday,
  onEditTask,
  onToggleTask,
  onCycleStatus,
  onUpdateTaskStatus,
  onDeleteTask,
  onBulkUpdateStatus,
  onBulkDelete,
  onToggleSubtask,
}: TasksViewProps) {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  const filtered = filterAndSortTasks(tasks, filters);
  const agenda = groupTasksForToday(filtered);

  const columns: Array<{ key: TaskStatus; label: string }> = [
    { key: 'todo', label: 'To do' },
    { key: 'in-progress', label: 'In progress' },
    { key: 'done', label: 'Done' },
  ];

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const exitSelection = () => {
    setSelectionMode(false);
    setSelectedIds(new Set());
  };

  const selectedArray = filtered.filter((t) => selectedIds.has(t.id)).map((t) => t.id);
  const allVisibleSelected = filtered.length > 0 && selectedArray.length === filtered.length;

  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((t) => t.id)));
    }
  };

  const handleDragStart = (e: DragEvent, taskId: string) => {
    setDraggingId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: DragEvent, status: TaskStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverCol !== status) setDragOverCol(status);
  };

  const handleDrop = (e: DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggingId;
    setDraggingId(null);
    setDragOverCol(null);
    if (!taskId) return;
    const task = tasks.find((t) => t.id === taskId);
    if (task && task.status !== targetStatus) {
      onUpdateTaskStatus(taskId, targetStatus);
    }
  };

  const renderAgendaSection = (
    title: string,
    items: TaskItem[],
    accentClass: string,
    emptyLabel?: string
  ) => {
    if (items.length === 0 && !emptyLabel) return null;
    return (
      <section
        className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 overflow-hidden"
        data-testid={`agenda-${title.toLowerCase().replace(/\s+/g, '-')}`}
      >
        <div className="px-4 sm:px-5 py-3 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
          <h3 className={`text-sm font-semibold ${accentClass}`}>{title}</h3>
          <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
            {items.length}
          </span>
        </div>
        {items.length === 0 ? (
          <p className="px-4 sm:px-5 py-6 text-sm text-slate-500 dark:text-slate-400">
            {emptyLabel}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {items.map((task) => {
              const isDone = task.status === 'done';
              return (
                <li key={task.id} className="px-4 sm:px-5 py-3 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={
                      isDone
                        ? `Mark '${task.title}' as incomplete`
                        : `Mark '${task.title}' as complete`
                    }
                    className={`w-6 h-6 rounded-full flex items-center justify-center border transition-colors shrink-0 cursor-pointer ${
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
                    <div className="flex items-center gap-1.5">
                      {task.pinned && (
                        <Pin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                      )}
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {task.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {task.category}
                      {task.dueDate ? ` · ${formatDue(task.dueDate)}` : ''}
                      {task.subtasks.length > 0
                        ? ` · ${task.subtasks.filter((s) => s.done).length}/${task.subtasks.length} subtasks`
                        : ''}
                    </p>
                  </button>
                  <span className={`text-xs capitalize shrink-0 ${PRIORITY_TEXT[task.priority]}`}>
                    {task.priority}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-0 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="task-search" className="sr-only">
            Search tasks
          </label>
          <input
            id="task-search"
            type="search"
            value={filters.query}
            onChange={(e) => onFiltersChange({ ...filters, query: e.target.value })}
            placeholder="Search tasks, tags, descriptions..."
            className="w-full min-h-[42px] pl-10 pr-3.5 py-2 text-sm rounded-lg bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            className="inline-flex items-center gap-0.5 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800"
            role="tablist"
            aria-label="Task view mode"
          >
            {(
              [
                { id: 'list', label: 'List' },
                { id: 'board', label: 'Board' },
                { id: 'today', label: 'Today' },
              ] as Array<{ id: TaskViewMode; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={viewMode === tab.id}
                onClick={() => {
                  onViewModeChange(tab.id);
                  if (tab.id !== 'list') exitSelection();
                }}
                className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === tab.id
                    ? 'bg-white dark:bg-[#131A24] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {viewMode === 'list' && filtered.length > 0 && (
            <button
              type="button"
              onClick={() => (selectionMode ? exitSelection() : setSelectionMode(true))}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectionMode
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131A24] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{selectionMode ? 'Done selecting' : 'Select'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={viewMode === 'today' ? onNewTaskForToday : onNewTask}
            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{viewMode === 'today' ? 'Add for Today' : 'New Task'}</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="sr-only" htmlFor="filter-status">
          Filter by status
        </label>
        <select
          id="filter-status"
          value={filters.status}
          onChange={(e) =>
            onFiltersChange({ ...filters, status: e.target.value as 'all' | TaskStatus })
          }
          className="min-h-[40px] px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 cursor-pointer"
        >
          <option value="all">All statuses</option>
          <option value="todo">To do</option>
          <option value="in-progress">In progress</option>
          <option value="done">Done</option>
        </select>

        <label className="sr-only" htmlFor="filter-priority">
          Filter by priority
        </label>
        <select
          id="filter-priority"
          value={filters.priority}
          onChange={(e) =>
            onFiltersChange({ ...filters, priority: e.target.value as 'all' | Priority })
          }
          className="min-h-[40px] px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 cursor-pointer"
        >
          <option value="all">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p} className="capitalize">
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </option>
          ))}
        </select>

        <label className="sr-only" htmlFor="filter-category">
          Filter by category
        </label>
        <select
          id="filter-category"
          value={filters.category}
          onChange={(e) =>
            onFiltersChange({ ...filters, category: e.target.value as 'all' | Category })
          }
          className="min-h-[40px] px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 cursor-pointer"
        >
          <option value="all">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <label className="sr-only" htmlFor="sort-tasks">
          Sort tasks
        </label>
        <select
          id="sort-tasks"
          value={filters.sort}
          onChange={(e) => onFiltersChange({ ...filters, sort: e.target.value as TaskSort })}
          className="min-h-[40px] px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 cursor-pointer"
        >
          <option value="recent">Sort: Recently added</option>
          <option value="due">Sort: Due date</option>
          <option value="priority">Sort: Priority</option>
          <option value="title">Sort: Title A–Z</option>
        </select>
      </div>

      {/* Bulk Action Bar */}
      {viewMode === 'list' && selectionMode && filtered.length > 0 && (
        <div
          className="rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/60 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
          data-testid="bulk-action-bar"
        >
          <div className="flex items-center gap-3 text-xs font-semibold text-blue-900 dark:text-blue-200">
            <button
              type="button"
              onClick={handleToggleSelectAll}
              className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
            >
              {allVisibleSelected ? (
                <CheckSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              ) : (
                <Square className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              )}
              <span>{allVisibleSelected ? 'Clear all' : 'Select all'}</span>
            </button>
            <span className="tabular-nums">{selectedArray.length} selected</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={selectedArray.length === 0}
              onClick={() => {
                onBulkUpdateStatus(selectedArray, 'done');
                exitSelection();
              }}
              className="min-h-[34px] px-3 py-1 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Mark done
            </button>
            <button
              type="button"
              disabled={selectedArray.length === 0}
              onClick={() => {
                onBulkUpdateStatus(selectedArray, 'todo');
                exitSelection();
              }}
              className="min-h-[34px] px-3 py-1 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131A24] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Mark active
            </button>
            <button
              type="button"
              disabled={selectedArray.length === 0}
              onClick={() => {
                onBulkDelete(selectedArray);
                exitSelection();
              }}
              className="min-h-[34px] px-3 py-1 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={exitSelection}
              className="min-h-[34px] px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-10 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No matching tasks found for the current filters.
          </p>
          <button
            type="button"
            onClick={onNewTask}
            className="mt-4 inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Create Task</span>
          </button>
        </div>
      ) : viewMode === 'today' ? (
        <div className="space-y-4">
          {renderAgendaSection(
            'Overdue',
            agenda.overdue,
            'text-rose-700 dark:text-rose-400'
          )}
          {renderAgendaSection(
            'Due today',
            agenda.dueToday,
            'text-blue-700 dark:text-blue-400',
            'Nothing else due today. Add a task for today or pull one from Upcoming.'
          )}
          {renderAgendaSection(
            'Pinned',
            agenda.pinnedNoDue,
            'text-amber-700 dark:text-amber-400'
          )}
          {renderAgendaSection(
            'Upcoming',
            agenda.upcoming,
            'text-slate-800 dark:text-slate-200'
          )}
          {agenda.overdue.length === 0 &&
            agenda.dueToday.length === 0 &&
            agenda.pinnedNoDue.length === 0 &&
            agenda.upcoming.length === 0 && (
              <div className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                All clear — no overdue, due today, or pinned tasks right now.
              </div>
            )}
        </div>
      ) : viewMode === 'board' ? (
        <div className="space-y-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Drag cards between columns to update status, or use Advance on touch devices.
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            {columns.map((col) => {
              const items = filtered.filter((t) => t.status === col.key);
              const isDropTarget = dragOverCol === col.key;
              return (
                <div
                  key={col.key}
                  data-testid={`board-col-${col.key}`}
                  onDragOver={(e) => handleDragOver(e, col.key)}
                  onDragLeave={() => {
                    if (dragOverCol === col.key) setDragOverCol(null);
                  }}
                  onDrop={(e) => handleDrop(e, col.key)}
                  className={`rounded-2xl border p-4 transition-colors min-h-[180px] ${
                    isDropTarget
                      ? 'bg-blue-50/60 dark:bg-blue-950/30 border-blue-400 dark:border-blue-600'
                      : 'bg-white dark:bg-[#131A24] border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {col.label}
                    </h3>
                    <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                      {items.length}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <p className="py-8 text-xs text-slate-400 dark:text-slate-500 text-center">
                      Drop tasks here
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {items.map((task) => (
                        <li
                          key={task.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, task.id)}
                          onDragEnd={() => {
                            setDraggingId(null);
                            setDragOverCol(null);
                          }}
                          className={`py-3 space-y-2 cursor-grab active:cursor-grabbing ${
                            draggingId === task.id ? 'opacity-50' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-1.5 min-w-0">
                              <GripVertical
                                className="w-3.5 h-3.5 mt-0.5 text-slate-400 shrink-0"
                                aria-hidden="true"
                              />
                              <button
                                type="button"
                                onClick={() => onEditTask(task)}
                                className="text-sm font-medium text-left text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                              >
                                {task.title}
                              </button>
                            </div>
                            <span className={`text-xs capitalize shrink-0 ${PRIORITY_TEXT[task.priority]}`}>
                              {task.priority}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 pl-5 text-xs text-slate-500 dark:text-slate-400">
                            <span>
                              {task.category}
                              {task.dueDate ? ` · ${formatDue(task.dueDate)}` : ''}
                            </span>
                            <button
                              type="button"
                              onClick={() => onCycleStatus(task.id)}
                              className="font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Advance
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filtered.map((task) => {
              const isDone = task.status === 'done';
              const isSelected = selectedIds.has(task.id);
              const doneSubs = task.subtasks.filter((s) => s.done).length;
              const totalSubs = task.subtasks.length;
              const pct = totalSubs ? Math.round((doneSubs / totalSubs) * 100) : 0;

              return (
                <li
                  key={task.id}
                  className={`p-4 sm:p-5 flex items-start gap-3 transition-colors ${
                    isSelected ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
                  }`}
                >
                  {selectionMode && (
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelected(task.id)}
                      aria-label={`Select '${task.title}'`}
                      className="mt-1 w-4.5 h-4.5 rounded border-slate-300 dark:border-slate-600 accent-blue-600 shrink-0 cursor-pointer"
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={
                      isDone
                        ? `Mark '${task.title}' as incomplete`
                        : `Mark '${task.title}' as complete`
                    }
                    aria-pressed={isDone}
                    className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center border transition-colors shrink-0 cursor-pointer ${
                      isDone
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 dark:border-slate-600 hover:border-blue-600 dark:hover:border-blue-400'
                    }`}
                  >
                    {isDone && <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      {task.pinned && (
                        <Pin
                          className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 self-center shrink-0"
                          aria-label="Pinned task"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => (selectionMode ? toggleSelected(task.id) : onEditTask(task))}
                        className={`text-sm sm:text-base font-semibold text-left cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 ${
                          isDone
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </button>
                      <span className={`text-xs capitalize ${PRIORITY_TEXT[task.priority]}`}>
                        {task.priority}
                      </span>
                    </div>

                    {task.description && (
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {task.description}
                      </p>
                    )}

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>{task.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{STATUS_LABEL[task.status]}</span>
                      {task.dueDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{formatDue(task.dueDate)}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>Added {relativeTime(task.createdAt)}</span>
                      {task.tags.map((tag) => (
                        <span key={tag} className="text-slate-500 dark:text-slate-400">
                          · #{tag}
                        </span>
                      ))}
                    </div>

                    {totalSubs > 0 && (
                      <div className="mt-3 space-y-1.5">
                        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          <div className="flex-1 max-w-[160px] h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-emerald-600 transition-transform origin-left"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span>
                            {doneSubs}/{totalSubs} subtasks
                          </span>
                        </div>
                        <ul className="flex flex-wrap gap-x-4 gap-y-1 pt-0.5">
                          {task.subtasks.map((sub) => (
                            <li key={sub.id}>
                              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={sub.done}
                                  onChange={() => onToggleSubtask(task.id, sub.id)}
                                  className="rounded border-slate-300 dark:border-slate-600 accent-blue-600"
                                />
                                <span className={sub.done ? 'line-through text-slate-400' : ''}>
                                  {sub.text}
                                </span>
                              </label>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onCycleStatus(task.id)}
                      className="hidden sm:inline-flex items-center min-h-[36px] px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {STATUS_LABEL[task.status]}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditTask(task)}
                      aria-label={`Edit '${task.title}'`}
                      className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete '${task.title}'`}
                      className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
