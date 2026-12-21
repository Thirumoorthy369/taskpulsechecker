import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  CheckSquare,
  FileText,
  Home,
  LayoutGrid,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
  Timer,
  WifiOff,
} from 'lucide-react';
import type {
  AppTab,
  BackupPayload,
  Category,
  Priority,
  SmartNote,
  TaskFilters,
  TaskItem,
  TaskStatus,
  TaskViewMode,
  ThemeMode,
  WidgetCount,
  WidgetFilter,
} from './types/taskpulse';
import {
  analyzeNote,
  isActionItemInTasks,
  tasksToCsv,
  todayISO,
  toggleNoteChecklistLine,
  uid,
} from './utils/analyzer';
import {
  clearAllStorage,
  downloadBlob,
  loadInitialData,
  persistBulk,
  persistNote,
  persistTask,
  persistTheme,
  removeNote,
  removeTask,
  syncPlatformWidget,
} from './utils/storage';
import { buildSeedData } from './data/seed';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RecentWidget } from './components/RecentWidget';
import { HomeView } from './components/HomeView';
import { TasksView } from './components/TasksView';
import { NotesView } from './components/NotesView';
import { InsightsView } from './components/InsightsView';
import { SettingsView } from './components/SettingsView';
import { TaskModal } from './components/TaskModal';
import { FocusTimerModal } from './components/FocusTimerModal';
import { ConfirmModal } from './components/ConfirmModal';
import { ShareCaptureModal, type SharedPayload } from './components/ShareCaptureModal';

const NAV_ITEMS: Array<{ id: AppTab; label: string; shortLabel: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home & Widget', shortLabel: 'Home', icon: Home },
  { id: 'tasks', label: 'Tasks', shortLabel: 'Tasks', icon: CheckSquare },
  { id: 'notes', label: 'Smart Notes', shortLabel: 'Notes', icon: FileText },
  { id: 'insights', label: 'Insights', shortLabel: 'Insights', icon: BarChart3 },
  { id: 'settings', label: 'Install & Settings', shortLabel: 'More', icon: Settings },
];

const PAGE_TITLES: Record<AppTab, string> = {
  home: 'Home & Widget',
  tasks: 'Tasks',
  notes: 'Smart Notes',
  insights: 'Insights',
  settings: 'Install & Settings',
};

interface ToastState {
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

export default function App() {
  const isOnline = useOnlineStatus();
  const [hydrated, setHydrated] = useState(false);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [notes, setNotes] = useState<SmartNote[]>([]);
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [storageMode, setStorageMode] = useState('IndexedDB (Local Offline)');
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [widgetMode, setWidgetMode] = useState(false);
  const [widgetFilter, setWidgetFilter] = useState<WidgetFilter>('all');
  const [widgetCount, setWidgetCount] = useState<WidgetCount>(() => {
    try {
      return window.localStorage.getItem('taskpulse_widget_count') === '3' ? 3 : 5;
    } catch {
      return 5;
    }
  });
  const [taskViewMode, setTaskViewMode] = useState<TaskViewMode>('list');
  const [taskFilters, setTaskFilters] = useState<TaskFilters>({
    query: '',
    status: 'all',
    priority: 'all',
    category: 'all',
    sort: 'recent',
  });

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [defaultDueDate, setDefaultDueDate] = useState('');
  const [sharedPayload, setSharedPayload] = useState<SharedPayload | null>(null);
  const [timerModalOpen, setTimerModalOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('taskpulse_sidebar_open') !== 'false';
    } catch {
      return true;
    }
  });
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const mainScrollRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback((message: string, onUndo?: () => void) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ message, undoLabel: onUndo ? 'Undo' : undefined, onUndo });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, onUndo ? 5200 : 2800);
  }, []);

  // Hydrate from offline storage & apply launch query shortcuts
  useEffect(() => {
    let mounted = true;
    void loadInitialData().then((loaded) => {
      if (!mounted) return;
      setTasks(loaded.tasks);
      setNotes(loaded.notes);
      setTheme(loaded.theme);
      setStorageMode(loaded.storageMode);
      setHydrated(true);

      const params = new URLSearchParams(window.location.search);
      const countParam = params.get('count');
      if (countParam === '3' || countParam === '5') {
        const parsedCount: WidgetCount = countParam === '3' ? 3 : 5;
        setWidgetCount(parsedCount);
      }
      if (params.get('share') === '1' || params.get('share_text') || params.get('share_title') || params.get('share_url')) {
        const sTitle = params.get('share_title') || '';
        const sText = params.get('share_text') || '';
        const sUrl = params.get('share_url') || '';
        if (sTitle || sText || sUrl) {
          setSharedPayload({ title: sTitle, text: sText, url: sUrl });
        }
        const cleaned = new URL(window.location.href);
        cleaned.searchParams.delete('share');
        cleaned.searchParams.delete('share_title');
        cleaned.searchParams.delete('share_text');
        cleaned.searchParams.delete('share_url');
        window.history.replaceState({}, '', cleaned.toString());
      }
      if (params.get('view') === 'widget') {
        setWidgetMode(true);
        setActiveTab('home');
      } else {
        const requestedTab = params.get('tab') as AppTab | null;
        if (requestedTab && NAV_ITEMS.some((i) => i.id === requestedTab)) {
          setActiveTab(requestedTab);
        }
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Sync Tailwind v4 class-based dark mode + browser theme-color
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0C1118' : '#2563EB');
    }
  }, [theme]);

  // Sync Windows/Edge PWA widget if supported
  useEffect(() => {
    if (!hydrated) return;
    syncPlatformWidget(tasks);
  }, [tasks, hydrated]);

  const handleThemeChange = useCallback(
    (next: ThemeMode) => {
      setTheme(next);
      void persistTheme(next, tasks, notes);
    },
    [tasks, notes]
  );

  const handleWidgetCountChange = useCallback(
    (next: WidgetCount) => {
      setWidgetCount(next);
      try {
        window.localStorage.setItem('taskpulse_widget_count', String(next));
      } catch {
        // Ignore storage errors
      }
      if (widgetMode) {
        const url = new URL(window.location.href);
        url.searchParams.set('count', String(next));
        window.history.replaceState({}, '', url.toString());
      }
    },
    [widgetMode]
  );

  const toggleWidgetMode = useCallback(
    (enabled: boolean, countOverride?: WidgetCount) => {
      const targetCount = countOverride ?? widgetCount;
      if (countOverride) {
        setWidgetCount(countOverride);
        try {
          window.localStorage.setItem('taskpulse_widget_count', String(countOverride));
        } catch {
          // Ignore storage errors
        }
      }
      setWidgetMode(enabled);
      if (enabled) setActiveTab('home');
      const url = new URL(window.location.href);
      if (enabled) {
        url.searchParams.set('view', 'widget');
        url.searchParams.set('count', String(targetCount));
      } else {
        url.searchParams.delete('view');
        url.searchParams.delete('count');
      }
      window.history.replaceState({}, '', url.toString());
    },
    [widgetCount]
  );

  const handleToggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('taskpulse_sidebar_open', String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleNavigate = useCallback((tab: AppTab) => {
    setActiveTab(tab);
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  // Task CRUD
  const handleQuickAdd = useCallback(
    (
      title: string,
      priority: Priority = 'medium',
      category: Category = 'Work',
      dueDate = '',
      description = '',
      sourceNoteId?: string
    ) => {
      const now = new Date().toISOString();
      const newTask: TaskItem = {
        id: uid('tsk'),
        title,
        description,
        priority,
        category,
        status: 'todo',
        dueDate,
        tags: sourceNoteId ? ['from-note'] : [],
        subtasks: [],
        pinned: false,
        sourceNoteId,
        createdAt: now,
        updatedAt: now,
        completedAt: null,
      };
      setTasks((prev) => {
        const next = [newTask, ...prev];
        void persistTask(newTask, next, notes, theme);
        return next;
      });
      showToast(`Added to Recent ${widgetCount} Widget.`);
    },
    [notes, theme, showToast, widgetCount]
  );

  const handleSaveTask = useCallback(
    (record: TaskItem, isNew: boolean) => {
      setTasks((prev) => {
        const next = isNew
          ? [record, ...prev]
          : prev.map((t) => (t.id === record.id ? record : t));
        void persistTask(record, next, notes, theme);
        return next;
      });
      showToast(isNew ? 'Task created and pinned to widget.' : 'Task updated.');
    },
    [notes, theme, showToast]
  );

  const handleToggleTask = useCallback(
    (id: string) => {
      setTasks((prev) => {
        const now = new Date().toISOString();
        let changed: TaskItem | null = null;
        const next = prev.map((t) => {
          if (t.id !== id) return t;
          const isDone = t.status === 'done';
          changed = {
            ...t,
            status: isDone ? 'todo' : 'done',
            updatedAt: now,
            completedAt: isDone ? null : now,
          };
          return changed;
        });
        if (changed) void persistTask(changed, next, notes, theme);
        return next;
      });
    },
    [notes, theme]
  );

  const handleUpdateTaskStatus = useCallback(
    (id: string, nextStatus: TaskStatus) => {
      setTasks((prev) => {
        const now = new Date().toISOString();
        let changed: TaskItem | null = null;
        const next = prev.map((t) => {
          if (t.id !== id) return t;
          changed = {
            ...t,
            status: nextStatus,
            updatedAt: now,
            completedAt: nextStatus === 'done' ? now : null,
          };
          return changed;
        });
        if (changed) void persistTask(changed, next, notes, theme);
        return next;
      });
    },
    [notes, theme]
  );

  const handleBulkUpdateStatus = useCallback(
    (ids: string[], nextStatus: TaskStatus) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      const now = new Date().toISOString();
      setTasks((prev) => {
        const next = prev.map((t) =>
          idSet.has(t.id)
            ? {
                ...t,
                status: nextStatus,
                updatedAt: now,
                completedAt: nextStatus === 'done' ? now : null,
              }
            : t
        );
        void persistBulk(next, notes, theme);
        return next;
      });
      showToast(
        nextStatus === 'done'
          ? `Marked ${ids.length} task(s) done.`
          : `Moved ${ids.length} task(s) to active.`
      );
    },
    [notes, theme, showToast]
  );

  const handleBulkDelete = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      const removed = tasks.filter((t) => idSet.has(t.id));
      const next = tasks.filter((t) => !idSet.has(t.id));
      setTasks(next);
      void Promise.all(ids.map((id) => removeTask(id, next, notes, theme)));
      showToast(`Deleted ${removed.length} task(s).`, () => {
        setTasks((curr) => {
          const restored = [...removed, ...curr];
          void persistBulk(restored, notes, theme);
          return restored;
        });
      });
    },
    [tasks, notes, theme, showToast]
  );

  const handleCycleStatus = useCallback(
    (id: string) => {
      const order: TaskStatus[] = ['todo', 'in-progress', 'done'];
      setTasks((prev) => {
        const now = new Date().toISOString();
        let changed: TaskItem | null = null;
        const next = prev.map((t) => {
          if (t.id !== id) return t;
          const nextStatus = order[(order.indexOf(t.status) + 1) % order.length];
          changed = {
            ...t,
            status: nextStatus,
            updatedAt: now,
            completedAt: nextStatus === 'done' ? now : null,
          };
          return changed;
        });
        if (changed) void persistTask(changed, next, notes, theme);
        return next;
      });
    },
    [notes, theme]
  );

  const handleToggleSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      setTasks((prev) => {
        const now = new Date().toISOString();
        let changed: TaskItem | null = null;
        const next = prev.map((t) => {
          if (t.id !== taskId) return t;
          changed = {
            ...t,
            updatedAt: now,
            subtasks: t.subtasks.map((s) =>
              s.id === subtaskId ? { ...s, done: !s.done } : s
            ),
          };
          return changed;
        });
        if (changed) void persistTask(changed, next, notes, theme);
        return next;
      });
    },
    [notes, theme]
  );

  const handleDeleteTask = useCallback(
    (id: string) => {
      const targetIndex = tasks.findIndex((t) => t.id === id);
      if (targetIndex === -1) return;
      const removed = tasks[targetIndex];
      const next = tasks.filter((t) => t.id !== id);
      setTasks(next);
      void removeTask(id, next, notes, theme);

      showToast('Task deleted.', () => {
        setTasks((curr) => {
          const restored = [...curr];
          restored.splice(Math.min(targetIndex, restored.length), 0, removed);
          void persistTask(removed, restored, notes, theme);
          return restored;
        });
      });
    },
    [tasks, notes, theme, showToast]
  );

  // Notes CRUD & Extraction
  const handleSaveNote = useCallback(
    (data: { id?: string; title: string; content: string; category: Category; tags: string[] }) => {
      const now = new Date().toISOString();
      const analysis = analyzeNote(`${data.title}\n${data.content}`);
      const mergedTags = [...new Set([...data.tags, ...analysis.hashtags])];

      setNotes((prev) => {
        const existing = data.id ? prev.find((n) => n.id === data.id) : undefined;
        const record: SmartNote = {
          id: existing ? existing.id : uid('note'),
          title: data.title,
          content: data.content,
          category: data.category,
          tags: mergedTags,
          analysis,
          createdAt: existing ? existing.createdAt : now,
          updatedAt: now,
        };
        const next = existing
          ? prev.map((n) => (n.id === record.id ? record : n))
          : [record, ...prev];
        void persistNote(record, tasks, next, theme);
        return next;
      });

      showToast(`Note saved (${analysis.sentimentLabel} · ${analysis.actionItems.length} action item(s)).`);
    },
    [tasks, theme, showToast]
  );

  const handleDeleteNote = useCallback(
    (id: string) => {
      const next = notes.filter((n) => n.id !== id);
      setNotes(next);
      void removeNote(id, tasks, next, theme);
      showToast('Note deleted.');
    },
    [notes, tasks, theme, showToast]
  );

  const handleToggleNoteChecklist = useCallback(
    (noteId: string, lineIndex: number) => {
      const now = new Date().toISOString();
      setNotes((prev) => {
        let changed: SmartNote | null = null;
        const next = prev.map((n) => {
          if (n.id !== noteId) return n;
          const updatedContent = toggleNoteChecklistLine(n.content, lineIndex);
          changed = {
            ...n,
            content: updatedContent,
            analysis: analyzeNote(`${n.title}\n${updatedContent}`),
            updatedAt: now,
          };
          return changed;
        });
        if (changed) void persistNote(changed, tasks, next, theme);
        return next;
      });
    },
    [tasks, theme]
  );

  const handleAddAllExtracted = useCallback(
    (items: Array<{ text: string; priority: Priority }>, category: Category, sourceNoteId?: string) => {
      const uniqueItems = items.filter((item) => !isActionItemInTasks(item.text, tasks));
      if (uniqueItems.length === 0) {
        showToast('All action items from this note are already in your tasks.');
        return;
      }
      const nowMs = Date.now();
      const newTasks: TaskItem[] = uniqueItems.map((item, idx) => {
        const ts = new Date(nowMs + idx * 10).toISOString();
        return {
          id: uid('tsk'),
          title: item.text,
          description: '',
          priority: item.priority,
          category,
          status: 'todo',
          dueDate: '',
          tags: ['from-note'],
          subtasks: [],
          pinned: false,
          sourceNoteId,
          createdAt: ts,
          updatedAt: ts,
          completedAt: null,
        };
      });
      setTasks((prev) => {
        const next = [...newTasks.reverse(), ...prev];
        void persistBulk(next, notes, theme);
        return next;
      });
      showToast(`Added ${uniqueItems.length} task(s) from note to Recent ${widgetCount} Widget.`);
    },
    [tasks, notes, theme, showToast, widgetCount]
  );

  // Backup / Export / Import / Reset
  const handleExportJson = useCallback(() => {
    const payload: BackupPayload = {
      app: 'TaskPulse',
      version: 1,
      exportedAt: new Date().toISOString(),
      tasks,
      notes,
    };
    downloadBlob(
      JSON.stringify(payload, null, 2),
      `taskpulse-backup-${todayISO()}.json`,
      'application/json'
    );
    showToast('Backup exported as JSON.');
  }, [tasks, notes, showToast]);

  const handleImportJson = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as Partial<BackupPayload>;
        if (!Array.isArray(parsed.tasks) && !Array.isArray(parsed.notes)) {
          throw new Error('Invalid format');
        }
        const taskMap = new Map(tasks.map((t) => [t.id, t]));
        (parsed.tasks || []).forEach((t) => taskMap.set(t.id, t));
        const noteMap = new Map(notes.map((n) => [n.id, n]));
        (parsed.notes || []).forEach((n) => noteMap.set(n.id, n));

        const nextTasks = [...taskMap.values()];
        const nextNotes = [...noteMap.values()];
        setTasks(nextTasks);
        setNotes(nextNotes);
        await persistBulk(nextTasks, nextNotes, theme);
        showToast('Backup restored successfully.');
      } catch {
        showToast('Could not import that backup file. Verify it is a TaskPulse JSON export.');
      }
    },
    [tasks, notes, theme, showToast]
  );

  const handleExportCsv = useCallback(() => {
    downloadBlob(tasksToCsv(tasks), `taskpulse-tasks-${todayISO()}.csv`, 'text/csv');
    showToast('Tasks exported as CSV.');
  }, [tasks, showToast]);

  const handleLoadDemo = useCallback(async () => {
    const seed = buildSeedData();
    const nextTasks = [...seed.tasks, ...tasks];
    const nextNotes = [...seed.notes, ...notes];
    setTasks(nextTasks);
    setNotes(nextNotes);
    await persistBulk(nextTasks, nextNotes, theme);
    showToast('Demo tasks and smart notes loaded.');
  }, [tasks, notes, theme, showToast]);

  const handleConfirmClearAll = useCallback(async () => {
    setTasks([]);
    setNotes([]);
    setConfirmClearOpen(false);
    await clearAllStorage(theme);
    showToast('All local tasks and notes cleared.');
  }, [theme, showToast]);

  const activeTaskCount = tasks.filter((t) => t.status !== 'done').length;
  const formattedToday = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  if (widgetMode) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] dark:bg-[#0C1118] text-slate-900 dark:text-slate-100 flex items-start justify-center p-4 sm:p-8">
        <div className="w-full max-w-lg space-y-3">
          <RecentWidget
            tasks={tasks}
            filter={widgetFilter}
            count={widgetCount}
            onFilterChange={setWidgetFilter}
            onCountChange={handleWidgetCountChange}
            onToggleTask={handleToggleTask}
            onEditTask={(task) => {
              setEditingTask(task);
              setTaskModalOpen(true);
            }}
            onQuickAdd={(title, priority, category, dueDate) =>
              handleQuickAdd(title, priority, category, dueDate)
            }
            standalone
            onExitStandalone={() => toggleWidgetMode(false)}
          />
        </div>

        <TaskModal
          open={taskModalOpen}
          editingTask={editingTask}
          defaultDueDate={defaultDueDate}
          onClose={() => {
            setTaskModalOpen(false);
            setEditingTask(null);
            setDefaultDueDate('');
          }}
          onSave={handleSaveTask}
        />

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium shadow-lg"
          >
            <span>{toast.message}</span>
            {toast.undoLabel && toast.onUndo && (
              <button
                type="button"
                onClick={() => {
                  toast.onUndo?.();
                  setToast(null);
                }}
                className="font-semibold text-blue-300 dark:text-blue-700 hover:underline cursor-pointer"
              >
                {toast.undoLabel}
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden flex bg-[#F8F9FB] dark:bg-[#0C1118] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar (fixed height, never scrolls) */}
      <aside
        aria-label="Primary navigation"
        aria-hidden={!sidebarOpen}
        className={`${
          sidebarOpen ? 'hidden md:flex md:flex-col' : 'hidden'
        } w-64 shrink-0 h-full overflow-hidden bg-white dark:bg-[#131A24] border-r border-slate-200 dark:border-slate-800 px-4 py-5`}
      >
        <div className="flex items-center gap-3 px-2 mb-7">
          <img
            src="/icon.svg"
            alt="TaskPulse logo"
            width={34}
            height={34}
            className="w-8.5 h-8.5 rounded-lg shrink-0"
          />
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            TaskPulse
          </span>
        </div>

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const count =
              item.id === 'tasks'
                ? activeTaskCount
                : item.id === 'notes'
                  ? notes.length
                  : null;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full min-h-[42px] px-3 py-2 flex items-center gap-3 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="flex-1 text-left">{item.label}</span>
                {count !== null && (
                  <span className="text-xs font-mono-num text-slate-400 dark:text-slate-500">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={() => setTimerModalOpen(true)}
            className="w-full min-h-[42px] px-4 py-2 flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Timer className="w-4 h-4" aria-hidden="true" />
            <span>Focus Timer</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col md:h-screen md:overflow-hidden">
        {/* Top Bar Contract (compact on mobile to respect 15% sticky cap) */}
        <header className="sticky md:static top-0 z-30 shrink-0 h-13 md:h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 bg-[#F8F9FB]/90 dark:bg-[#0C1118]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleToggleSidebar}
              aria-label={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
              aria-expanded={sidebarOpen}
              title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
              className="hidden md:inline-flex items-center justify-center min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131A24] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <img
              src="/icon.svg"
              alt=""
              width={26}
              height={26}
              className="w-6.5 h-6.5 rounded-md md:hidden shrink-0"
            />
            <h1 className="text-base md:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
              {PAGE_TITLES[activeTab]}
            </h1>
            <span className="hidden lg:inline text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {formattedToday}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="md:hidden">
              <PWAInstallButton variant="compact" />
            </div>
            <button
              type="button"
              onClick={() => toggleWidgetMode(true)}
              aria-label="Open compact widget view"
              title="Open compact widget view"
              className="min-h-[40px] min-w-[40px] sm:px-3 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131A24] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LayoutGrid className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Widget View</span>
            </button>
            <button
              type="button"
              onClick={() => handleThemeChange(theme === 'light' ? 'dark' : 'light')}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131A24] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Sun className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        {/* Scrollable Workspace (independent scroll container on desktop) */}
        <div
          id="main-scroll"
          ref={mainScrollRef}
          className="flex-1 md:overflow-y-auto min-h-0"
        >
        <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 md:pb-10">
          {!hydrated ? (
            <div className="space-y-4">
              <div className="h-64 rounded-2xl bg-slate-200/60 dark:bg-slate-800/50 animate-pulse" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-24 rounded-2xl bg-slate-200/60 dark:bg-slate-800/50 animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'home' && (
                <HomeView
                  tasks={tasks}
                  notes={notes}
                  widgetFilter={widgetFilter}
                  widgetCount={widgetCount}
                  onWidgetFilterChange={setWidgetFilter}
                  onWidgetCountChange={handleWidgetCountChange}
                  onToggleTask={handleToggleTask}
                  onEditTask={(task) => {
                    setEditingTask(task);
                    setTaskModalOpen(true);
                  }}
                  onQuickAdd={(title, priority, category, dueDate) =>
                    handleQuickAdd(title, priority, category, dueDate)
                  }
                  onNavigate={handleNavigate}
                  onOpenStandalone={() => toggleWidgetMode(true)}
                />
              )}

              {activeTab === 'tasks' && (
                <TasksView
                  tasks={tasks}
                  filters={taskFilters}
                  viewMode={taskViewMode}
                  onFiltersChange={setTaskFilters}
                  onViewModeChange={setTaskViewMode}
                  onNewTask={() => {
                    setEditingTask(null);
                    setDefaultDueDate('');
                    setTaskModalOpen(true);
                  }}
                  onNewTaskForToday={() => {
                    setEditingTask(null);
                    setDefaultDueDate(todayISO());
                    setTaskModalOpen(true);
                  }}
                  onEditTask={(task) => {
                    setEditingTask(task);
                    setDefaultDueDate('');
                    setTaskModalOpen(true);
                  }}
                  onToggleTask={handleToggleTask}
                  onCycleStatus={handleCycleStatus}
                  onUpdateTaskStatus={handleUpdateTaskStatus}
                  onDeleteTask={handleDeleteTask}
                  onBulkUpdateStatus={handleBulkUpdateStatus}
                  onBulkDelete={handleBulkDelete}
                  onToggleSubtask={handleToggleSubtask}
                />
              )}

              {activeTab === 'notes' && (
                <NotesView
                  notes={notes}
                  tasks={tasks}
                  onSaveNote={handleSaveNote}
                  onDeleteNote={handleDeleteNote}
                  onToggleNoteChecklist={handleToggleNoteChecklist}
                  onAddExtractedTask={(title, priority, category, sourceNoteId) =>
                    handleQuickAdd(title, priority, category, '', '', sourceNoteId)
                  }
                  onAddAllExtracted={handleAddAllExtracted}
                />
              )}

              {activeTab === 'insights' && <InsightsView tasks={tasks} notes={notes} />}

              {activeTab === 'settings' && (
                <SettingsView
                  theme={theme}
                  storageMode={storageMode}
                  onThemeChange={handleThemeChange}
                  onLaunchWidget={(size) => toggleWidgetMode(true, size)}
                  onExportJson={handleExportJson}
                  onImportJson={handleImportJson}
                  onExportCsv={handleExportCsv}
                  onLoadDemo={handleLoadDemo}
                  onRequestClearAll={() => setConfirmClearOpen(true)}
                  onNotify={(msg) => showToast(msg)}
                />
              )}
            </>
          )}
        </main>
        </div>
      </div>

      {/* Mobile Bottom Tab Navigation (56px height + safe area) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#131A24]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 safe-pb"
      >
        <div className="grid grid-cols-5 h-14">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Non-intrusive offline banner (only shown when actually offline) */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-16 md:bottom-4 left-4 z-50 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold shadow-md"
        >
          <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Offline Mode — Changes saved locally</span>
        </div>
      )}

      {/* Modals */}
      <TaskModal
        open={taskModalOpen}
        editingTask={editingTask}
        defaultDueDate={defaultDueDate}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
          setDefaultDueDate('');
        }}
        onSave={handleSaveTask}
      />

      {sharedPayload && (
        <ShareCaptureModal
          shared={sharedPayload}
          onClose={() => setSharedPayload(null)}
          onSaveAsTask={({ title, description, priority, category, dueDate }) =>
            handleQuickAdd(title, priority, category, dueDate, description)
          }
          onSaveAsNote={(noteData) => handleSaveNote(noteData)}
        />
      )}

      <FocusTimerModal
        open={timerModalOpen}
        onClose={() => setTimerModalOpen(false)}
        onComplete={(msg) => showToast(msg)}
      />

      <ConfirmModal
        open={confirmClearOpen}
        title="Clear all local data?"
        description="This permanently removes all saved tasks and smart notes from this device. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Clear Data"
        onConfirm={handleConfirmClearAll}
        onCancel={() => setConfirmClearOpen(false)}
      />

      {/* Toast / Undo */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-18 md:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium shadow-lg max-w-[calc(100vw-32px)]"
        >
          <span className="truncate">{toast.message}</span>
          {toast.undoLabel && toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                setToast(null);
              }}
              className="font-semibold text-blue-300 dark:text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {toast.undoLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
