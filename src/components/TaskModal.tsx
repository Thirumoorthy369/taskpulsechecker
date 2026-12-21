import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  CATEGORIES,
  PRIORITIES,
  type Category,
  type Priority,
  type TaskItem,
  type TaskStatus,
} from '../types/taskpulse';
import { parseTags, uid } from '../utils/analyzer';

interface TaskModalProps {
  open: boolean;
  editingTask: TaskItem | null;
  defaultDueDate?: string;
  onClose: () => void;
  onSave: (task: TaskItem, isNew: boolean) => void;
}

export function TaskModal({ open, editingTask, defaultDueDate = '', onClose, onSave }: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [category, setCategory] = useState<Category>('Work');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [dueDate, setDueDate] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [subtasksRaw, setSubtasksRaw] = useState('');
  const [pinned, setPinned] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setTitle(editingTask?.title ?? '');
    setDescription(editingTask?.description ?? '');
    setPriority(editingTask?.priority ?? 'medium');
    setCategory(editingTask?.category ?? 'Work');
    setStatus(editingTask?.status ?? 'todo');
    setDueDate(editingTask?.dueDate ?? defaultDueDate);
    setTagsRaw(editingTask ? editingTask.tags.join(', ') : '');
    setSubtasksRaw(editingTask ? editingTask.subtasks.map((s) => s.text).join('\n') : '');
    setPinned(Boolean(editingTask?.pinned));
    setError('');
  }, [open, editingTask, defaultDueDate]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedTitle = title.trim();
    if (!cleanedTitle) {
      setError('Enter a task title before saving.');
      return;
    }

    const now = new Date().toISOString();
    const lines = subtasksRaw
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const subtasks = lines.map((text) => {
      const existing = editingTask?.subtasks.find((s) => s.text === text);
      return existing ?? { id: uid('sub'), text, done: false };
    });

    const record: TaskItem = {
      id: editingTask ? editingTask.id : uid('tsk'),
      title: cleanedTitle,
      description: description.trim(),
      priority,
      category,
      status,
      dueDate,
      tags: parseTags(tagsRaw),
      subtasks,
      pinned,
      sourceNoteId: editingTask?.sourceNoteId,
      createdAt: editingTask ? editingTask.createdAt : now,
      updatedAt: now,
      completedAt: status === 'done' ? (editingTask?.completedAt || now) : null,
    };

    onSave(record, !editingTask);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-heading"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-6 shadow-xl">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <h2
            id="task-modal-heading"
            className="text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            {editingTask ? 'Edit Task' : 'New Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task dialog"
            className="p-1.5 -m-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label
              htmlFor="modal-task-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Title
            </label>
            <input
              id="modal-task-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="What needs to get done?"
              autoFocus
              className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            />
            {error && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400" role="alert">
                {error}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="modal-task-desc"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Description
            </label>
            <textarea
              id="modal-task-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional details or context..."
              className="w-full px-3.5 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="modal-task-priority"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Priority
              </label>
              <select
                id="modal-task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="modal-task-category"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Category
              </label>
              <select
                id="modal-task-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="modal-task-status"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Status
              </label>
              <select
                id="modal-task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              >
                <option value="todo">To do</option>
                <option value="in-progress">In progress</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="modal-task-due"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Due date
              </label>
              <input
                id="modal-task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-task-tags"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Tags (comma-separated)
            </label>
            <input
              id="modal-task-tags"
              type="text"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="e.g., report, client, pwa"
              className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="modal-task-subtasks"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Subtasks (one per line)
            </label>
            <textarea
              id="modal-task-subtasks"
              rows={3}
              value={subtasksRaw}
              onChange={(e) => setSubtasksRaw(e.target.value)}
              placeholder={'Draft outline\nReview metrics\nSend summary'}
              className="w-full px-3.5 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-600 accent-blue-600"
            />
            <span>Pin to Due soon on Home</span>
          </label>

          <div className="pt-3 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Save Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
