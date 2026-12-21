import { useMemo, useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  CATEGORIES,
  type Category,
  type Priority,
  type SmartNote,
  type TaskItem,
} from '../types/taskpulse';
import {
  analyzeNote,
  isActionItemInTasks,
  parseNoteContentSegments,
  parseTags,
  relativeTime,
  todayISO,
} from '../utils/analyzer';

interface NoteTemplate {
  id: string;
  label: string;
  category: Category;
  tags: string;
  title: () => string;
  content: string;
}

const NOTE_TEMPLATES: NoteTemplate[] = [
  {
    id: 'meeting',
    label: 'Meeting',
    category: 'Work',
    tags: 'meeting',
    title: () => `Meeting Notes (${todayISO()})`,
    content: [
      'Attendees: ',
      'Key decisions:',
      '- ',
      'Action items:',
      '- [ ] Follow up with team tomorrow',
      '- [ ] Share summary notes',
    ].join('\n'),
  },
  {
    id: 'daily',
    label: 'Daily Log',
    category: 'Personal',
    tags: 'daily, log',
    title: () => `Daily Log — ${todayISO()}`,
    content: [
      'Top priorities today:',
      '- [ ] Priority 1',
      '- [ ] Priority 2',
      'Progress & wins:',
      '- ',
      'Reflection:',
      'One lesson or focus for tomorrow: ',
    ].join('\n'),
  },
  {
    id: 'study',
    label: 'Study',
    category: 'Study',
    tags: 'study, review',
    title: () => 'Study Summary',
    content: [
      'Topic: ',
      'Key takeaways:',
      '- ',
      'Practice checklist:',
      '- [ ] Review core concepts',
      '- [ ] Complete practice questions',
    ].join('\n'),
  },
  {
    id: 'project',
    label: 'Project Plan',
    category: 'Work',
    tags: 'project, plan',
    title: () => 'Project Plan',
    content: [
      'Goal: ',
      'Risks to watch:',
      '- ',
      'Milestones:',
      '- [ ] Define scope and deadline',
      '- [ ] Build first working draft',
      '- [ ] Review and finalize',
    ].join('\n'),
  },
];

interface NotesViewProps {
  notes: SmartNote[];
  tasks: TaskItem[];
  onSaveNote: (noteData: {
    id?: string;
    title: string;
    content: string;
    category: Category;
    tags: string[];
  }) => void;
  onDeleteNote: (id: string) => void;
  onToggleNoteChecklist: (noteId: string, lineIndex: number) => void;
  onAddExtractedTask: (
    title: string,
    priority: Priority,
    category: Category,
    sourceNoteId?: string
  ) => void;
  onAddAllExtracted: (
    items: Array<{ text: string; priority: Priority }>,
    category: Category,
    sourceNoteId?: string
  ) => void;
}

export function NotesView({
  notes,
  tasks,
  onSaveNote,
  onDeleteNote,
  onToggleNoteChecklist,
  onAddExtractedTask,
  onAddAllExtracted,
}: NotesViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('Work');
  const [tagsRaw, setTagsRaw] = useState('');
  const [content, setContent] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState('');

  const liveAnalysis = useMemo(() => analyzeNote(`${title}\n${content}`), [title, content]);

  const liveNewItems = useMemo(
    () => liveAnalysis.actionItems.filter((item) => !isActionItemInTasks(item.text, tasks)),
    [liveAnalysis.actionItems, tasks]
  );

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...notes]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .filter(
        (n) =>
          !q ||
          `${n.title} ${n.content} ${n.category} ${n.tags.join(' ')}`
            .toLowerCase()
            .includes(q)
      );
  }, [notes, searchQuery]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Work');
    setTagsRaw('');
    setContent('');
    setError('');
  };

  const applyTemplate = (tpl: NoteTemplate) => {
    setError('');
    if (!title.trim() && !content.trim()) {
      setTitle(tpl.title());
      setCategory(tpl.category);
      setTagsRaw(tpl.tags);
      setContent(tpl.content);
    } else {
      setContent((prev) => `${prev.trimEnd()}\n\n${tpl.content}`);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedTitle = title.trim();
    const cleanedContent = content.trim();
    if (!cleanedTitle) {
      setError('Enter a note title before saving.');
      return;
    }
    if (!cleanedContent) {
      setError('Write note content so TaskPulse can track and analyze it.');
      return;
    }
    onSaveNote({
      id: editingId ?? undefined,
      title: cleanedTitle,
      content: cleanedContent,
      category,
      tags: parseTags(tagsRaw),
    });
    resetForm();
  };

  const handleEdit = (note: SmartNote) => {
    setEditingId(note.id);
    setTitle(note.title);
    setCategory(note.category);
    setTagsRaw(note.tags.join(', '));
    setContent(note.content);
    setError('');
    document.getElementById('main-scroll')?.scrollTo({ top: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Editor + Live Analyzer */}
      <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {editingId ? 'Edit Smart Note' : 'New Smart Note'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
            >
              Cancel edit
            </button>
          )}
        </div>

        {/* Quick note templates */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">Templates:</span>
          {NOTE_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => applyTemplate(tpl)}
              className="min-h-[30px] px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 transition-colors cursor-pointer"
            >
              {tpl.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-3.5 space-y-3">
          <div>
            <label htmlFor="note-title" className="sr-only">
              Note title
            </label>
            <input
              id="note-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="Note title (e.g., Sprint Planning Meeting)"
              className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="note-category" className="sr-only">
                Note category
              </label>
              <select
                id="note-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 cursor-pointer"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="note-tags" className="sr-only">
                Note tags
              </label>
              <input
                id="note-tags"
                type="text"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="Tags (e.g., project, deadline)"
                className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="note-content" className="sr-only">
              Note content
            </label>
            <textarea
              id="note-content"
              rows={7}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (error) setError('');
              }}
              placeholder={
                'Write freely. TaskPulse analyzes tone, priority, dates, keywords, and extracts action items locally offline.\n\nChecklist lines use - [ ] Item text and become clickable in saved notes.'
              }
              className="w-full px-3.5 py-3 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 resize-y"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {liveAnalysis.words} words · {liveAnalysis.actionItems.length} action item(s)
            </span>
            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {editingId ? 'Update Note' : 'Save & Track Note'}
            </button>
          </div>
        </form>

        {/* Live Offline Analysis Panel */}
        <div
          className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/80"
          data-testid="live-analysis"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Live offline analysis
          </h3>

          {liveAnalysis.words === 0 ? (
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Start typing above or pick a template to inspect sentiment, urgency signals, dates, and extracted tasks.
            </p>
          ) : (
            <div className="mt-3 space-y-4">
              <div className="grid grid-cols-3 gap-4 py-3 border-y border-slate-100 dark:border-slate-800/80">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Detected tone</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {liveAnalysis.sentimentLabel} ({liveAnalysis.sentimentScore})
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Priority signal</p>
                  <p className="mt-0.5 text-sm font-semibold capitalize text-slate-900 dark:text-slate-100">
                    {liveAnalysis.detectedPriority}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Read time</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {liveAnalysis.readingMinutes} min
                  </p>
                </div>
              </div>

              {(liveAnalysis.dates.length > 0 || liveAnalysis.keywords.length > 0) && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {liveAnalysis.dates.length > 0 && (
                    <span>
                      <strong className="font-semibold text-slate-900 dark:text-slate-100">Dates:</strong>{' '}
                      {liveAnalysis.dates.join(', ')}
                    </span>
                  )}
                  {liveAnalysis.dates.length > 0 && liveAnalysis.keywords.length > 0 && (
                    <span aria-hidden="true">·</span>
                  )}
                  {liveAnalysis.keywords.length > 0 && (
                    <span>
                      <strong className="font-semibold text-slate-900 dark:text-slate-100">Keywords:</strong>{' '}
                      {liveAnalysis.keywords.map((k) => `#${k.word}`).join(' ')}
                    </span>
                  )}
                </div>
              )}

              {liveAnalysis.actionItems.length > 0 && (
                <div>
                  <div className="flex items-center justify-between gap-2 pb-2">
                    <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                      Extracted action items ({liveAnalysis.actionItems.length - liveNewItems.length}/{liveAnalysis.actionItems.length} in tasks)
                    </h4>
                    <button
                      type="button"
                      disabled={liveNewItems.length === 0}
                      onClick={() => onAddAllExtracted(liveNewItems, category, editingId ?? undefined)}
                      className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer disabled:text-slate-400 disabled:no-underline disabled:cursor-default"
                    >
                      {liveNewItems.length === 0
                        ? 'All added'
                        : `Add ${liveNewItems.length} new`}
                    </button>
                  </div>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {liveAnalysis.actionItems.map((item, idx) => {
                      const alreadyAdded = isActionItemInTasks(item.text, tasks);
                      return (
                        <li
                          key={`${item.text}-${idx}`}
                          className="py-2 flex items-center justify-between gap-3 text-sm"
                        >
                          <span className="text-slate-800 dark:text-slate-200 min-w-0">
                            {item.text}
                          </span>
                          <button
                            type="button"
                            disabled={alreadyAdded}
                            onClick={() =>
                              onAddExtractedTask(
                                item.text,
                                item.priority,
                                category,
                                editingId ?? undefined
                              )
                            }
                            className={`inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                              alreadyAdded
                                ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 cursor-default'
                                : 'text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer'
                            }`}
                          >
                            {alreadyAdded ? (
                              <>
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>In tasks</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Task</span>
                              </>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Tracked Notes History */}
      <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
            Tracked notes
          </h2>
          <div className="relative flex-1 max-w-[180px]">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="note-search" className="sr-only">
              Search notes
            </label>
            <input
              id="note-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="w-full min-h-[36px] pl-8 pr-2.5 py-1 text-xs rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
          </div>
        </div>

        {filteredNotes.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No saved notes yet. Notes stay 100% offline on this device.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[680px] overflow-y-auto">
            {filteredNotes.map((note) => {
              const a = note.analysis;
              const segments = parseNoteContentSegments(note.content);
              const checkboxes = segments.filter((s) => s.isCheckbox);
              const checkedCount = checkboxes.filter((s) => s.checked).length;
              const newItems = a.actionItems.filter((item) => !isActionItemInTasks(item.text, tasks));
              const alreadyCount = a.actionItems.length - newItems.length;

              return (
                <li key={note.id} className="py-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {note.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {note.category} · {relativeTime(note.updatedAt)} · {a.words} words ·{' '}
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {a.sentimentLabel}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Render interactive checklist lines inline */}
                  <div className="space-y-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {segments.slice(0, 8).map((seg) =>
                      seg.isCheckbox ? (
                        <label
                          key={seg.lineIndex}
                          className="flex items-start gap-2 text-xs sm:text-sm cursor-pointer group"
                        >
                          <input
                            type="checkbox"
                            checked={seg.checked}
                            onChange={() => onToggleNoteChecklist(note.id, seg.lineIndex)}
                            className="mt-1 rounded border-slate-300 dark:border-slate-600 accent-blue-600 shrink-0 cursor-pointer"
                          />
                          <span
                            className={
                              seg.checked
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-slate-100'
                            }
                          >
                            {seg.text}
                          </span>
                        </label>
                      ) : seg.raw.trim() ? (
                        <p key={seg.lineIndex} className="text-xs sm:text-sm truncate">
                          {seg.raw}
                        </p>
                      ) : null
                    )}
                    {segments.length > 8 && (
                      <p className="text-xs text-slate-400 dark:text-slate-500">
                        +{segments.length - 8} more line(s) — edit to view full note
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Signal: <span className="capitalize">{a.detectedPriority}</span>
                      {checkboxes.length > 0 ? ` · ${checkedCount}/${checkboxes.length} checked` : ''}
                      {a.actionItems.length > 0 ? ` · ${alreadyCount}/${a.actionItems.length} in tasks` : ''}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {a.actionItems.length > 0 && (
                        <button
                          type="button"
                          disabled={newItems.length === 0}
                          onClick={() => onAddAllExtracted(newItems, note.category, note.id)}
                          className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer disabled:text-emerald-600 dark:disabled:text-emerald-400 disabled:no-underline disabled:cursor-default"
                        >
                          {newItems.length === 0
                            ? 'All added'
                            : `Extract ${newItems.length} new`}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleEdit(note)}
                        aria-label={`Edit note '${note.title}'`}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteNote(note.id)}
                        aria-label={`Delete note '${note.title}'`}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
