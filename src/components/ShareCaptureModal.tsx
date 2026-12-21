import { useMemo, useState, type FormEvent } from 'react';
import { CheckSquare, FileText, Share2, X } from 'lucide-react';
import {
  CATEGORIES,
  PRIORITIES,
  type Category,
  type Priority,
} from '../types/taskpulse';
import { analyzeNote } from '../utils/analyzer';

export interface SharedPayload {
  title: string;
  text: string;
  url: string;
}

interface ShareCaptureModalProps {
  shared: SharedPayload | null;
  onClose: () => void;
  onSaveAsTask: (data: {
    title: string;
    description: string;
    priority: Priority;
    category: Category;
    dueDate: string;
  }) => void;
  onSaveAsNote: (data: {
    title: string;
    content: string;
    category: Category;
    tags: string[];
  }) => void;
}

export function ShareCaptureModal({
  shared,
  onClose,
  onSaveAsTask,
  onSaveAsNote,
}: ShareCaptureModalProps) {
  const [mode, setMode] = useState<'task' | 'note'>('task');
  const [title, setTitle] = useState(() =>
    shared?.title?.trim() || (shared?.text || '').split('\n')[0].slice(0, 80) || 'Shared item'
  );
  const [body, setBody] = useState(() =>
    [shared?.text?.trim(), shared?.url?.trim()].filter(Boolean).join('\n')
  );
  const [priority, setPriority] = useState<Priority>('medium');
  const [category, setCategory] = useState<Category>('Personal');
  const [dueDate, setDueDate] = useState('');

  const analysis = useMemo(() => analyzeNote(`${title}\n${body}`), [title, body]);

  if (!shared) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedTitle = title.trim() || 'Shared item';
    const cleanedBody = body.trim();
    if (mode === 'task') {
      onSaveAsTask({
        title: cleanedTitle,
        description: cleanedBody,
        priority,
        category,
        dueDate,
      });
    } else {
      onSaveAsNote({
        title: cleanedTitle,
        content: cleanedBody || cleanedTitle,
        category,
        tags: ['shared'],
      });
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-capture-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xl">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <h2
              id="share-capture-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              Save shared content
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shared item modal"
            className="p-1.5 -m-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setMode('task')}
            className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'task'
                ? 'bg-white dark:bg-[#131A24] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Save as Task</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('note')}
            className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'note'
                ? 'bg-white dark:bg-[#131A24] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Save as Note</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label htmlFor="share-title" className="sr-only">
              Title
            </label>
            <input
              id="share-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
              className="w-full min-h-[40px] px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
          </div>

          <div>
            <label htmlFor="share-body" className="sr-only">
              Details
            </label>
            <textarea
              id="share-body"
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Shared text or link..."
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <select
              aria-label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              className="min-h-[40px] px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {mode === 'task' ? (
              <select
                aria-label="Priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="min-h-[40px] px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 cursor-pointer"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </option>
                ))}
              </select>
            ) : (
              <div className="min-h-[40px] px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 flex items-center text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                {analysis.sentimentLabel} · {analysis.actionItems.length} action(s)
              </div>
            )}
          </div>

          {mode === 'task' && (
            <div>
              <label htmlFor="share-due" className="sr-only">
                Due date
              </label>
              <input
                id="share-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-5 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
            >
              {mode === 'task' ? 'Add to Tasks & Widget' : 'Save & Analyze Note'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
