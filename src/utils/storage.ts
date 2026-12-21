import type { SmartNote, TaskItem, ThemeMode } from '../types/taskpulse';
import { buildSeedData } from '../data/seed';
import { buildWidgetPayload } from './analyzer';

const DB_NAME = 'TaskPulseDB';
const DB_VERSION = 1;
const LS_KEY = 'taskpulse_offline_v1';

interface FallbackPayload {
  tasks: TaskItem[];
  notes: SmartNote[];
  theme: ThemeMode;
  initialized: boolean;
}

export interface LoadedStore {
  tasks: TaskItem[];
  notes: SmartNote[];
  theme: ThemeMode;
  storageMode: string;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result;
      if (!database.objectStoreNames.contains('tasks')) {
        database.createObjectStore('tasks', { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains('notes')) {
        database.createObjectStore('notes', { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains('meta')) {
        database.createObjectStore('meta', { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open error'));
  });
  return dbPromise;
}

function idbGetAll<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error);
  });
}

function idbPut(db: IDBDatabase, storeName: string, value: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function idbDelete(db: IDBDatabase, storeName: string, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function idbClear(db: IDBDatabase, storeName: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function readFallback(): FallbackPayload | null {
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as FallbackPayload;
  } catch {
    return null;
  }
}

function writeFallback(payload: FallbackPayload): void {
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

let initialLoadPromise: Promise<LoadedStore> | null = null;

export function loadInitialData(): Promise<LoadedStore> {
  if (initialLoadPromise) return initialLoadPromise;
  initialLoadPromise = (async () => {
    try {
      const db = await openDB();
      const [tasks, notes, metas] = await Promise.all([
        idbGetAll<TaskItem>(db, 'tasks'),
        idbGetAll<SmartNote>(db, 'notes'),
        idbGetAll<{ key: string; value: unknown }>(db, 'meta'),
      ]);
      const themeMeta = metas.find((m) => m.key === 'theme');
      const initMeta = metas.find((m) => m.key === 'initialized');
      const theme: ThemeMode = themeMeta?.value === 'dark' ? 'dark' : 'light';

      if (!initMeta && tasks.length === 0 && notes.length === 0) {
        const seed = buildSeedData(Date.now(), true);
        for (const t of seed.tasks) await idbPut(db, 'tasks', t);
        for (const n of seed.notes) await idbPut(db, 'notes', n);
        await idbPut(db, 'meta', { key: 'initialized', value: true });
        return {
          tasks: seed.tasks,
          notes: seed.notes,
          theme,
          storageMode: 'IndexedDB (Local Offline)',
        };
      }

      return {
        tasks,
        notes,
        theme,
        storageMode: 'IndexedDB (Local Offline)',
      };
    } catch {
      const saved = readFallback();
      if (saved) {
        return {
          tasks: saved.tasks || [],
          notes: saved.notes || [],
          theme: saved.theme === 'dark' ? 'dark' : 'light',
          storageMode: 'localStorage (Local Offline)',
        };
      }
      const seed = buildSeedData(Date.now(), true);
      writeFallback({ tasks: seed.tasks, notes: seed.notes, theme: 'light', initialized: true });
      return {
        tasks: seed.tasks,
        notes: seed.notes,
        theme: 'light',
        storageMode: 'localStorage (Local Offline)',
      };
    }
  })();
  return initialLoadPromise;
}

export async function persistTask(task: TaskItem, allTasks: TaskItem[], allNotes: SmartNote[], theme: ThemeMode): Promise<void> {
  try {
    const db = await openDB();
    await idbPut(db, 'tasks', task);
  } catch {
    writeFallback({ tasks: allTasks, notes: allNotes, theme, initialized: true });
  }
}

export async function removeTask(id: string, allTasks: TaskItem[], allNotes: SmartNote[], theme: ThemeMode): Promise<void> {
  try {
    const db = await openDB();
    await idbDelete(db, 'tasks', id);
  } catch {
    writeFallback({ tasks: allTasks, notes: allNotes, theme, initialized: true });
  }
}

export async function persistNote(note: SmartNote, allTasks: TaskItem[], allNotes: SmartNote[], theme: ThemeMode): Promise<void> {
  try {
    const db = await openDB();
    await idbPut(db, 'notes', note);
  } catch {
    writeFallback({ tasks: allTasks, notes: allNotes, theme, initialized: true });
  }
}

export async function removeNote(id: string, allTasks: TaskItem[], allNotes: SmartNote[], theme: ThemeMode): Promise<void> {
  try {
    const db = await openDB();
    await idbDelete(db, 'notes', id);
  } catch {
    writeFallback({ tasks: allTasks, notes: allNotes, theme, initialized: true });
  }
}

export async function persistBulk(tasks: TaskItem[], notes: SmartNote[], theme: ThemeMode): Promise<void> {
  try {
    const db = await openDB();
    for (const t of tasks) await idbPut(db, 'tasks', t);
    for (const n of notes) await idbPut(db, 'notes', n);
    await idbPut(db, 'meta', { key: 'initialized', value: true });
  } catch {
    writeFallback({ tasks, notes, theme, initialized: true });
  }
}

export async function clearAllStorage(theme: ThemeMode): Promise<void> {
  try {
    const db = await openDB();
    await idbClear(db, 'tasks');
    await idbClear(db, 'notes');
    await idbPut(db, 'meta', { key: 'initialized', value: true });
  } catch {
    writeFallback({ tasks: [], notes: [], theme, initialized: true });
  }
}

export async function persistTheme(theme: ThemeMode, allTasks: TaskItem[], allNotes: SmartNote[]): Promise<void> {
  try {
    const db = await openDB();
    await idbPut(db, 'meta', { key: 'theme', value: theme });
  } catch {
    writeFallback({ tasks: allTasks, notes: allNotes, theme, initialized: true });
  }
}

export function downloadBlob(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadAssetUrl(url: string, filename: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
}

declare global {
  interface Window {
    TaskPulseWidgetBridge?: {
      syncTasks?: (payloadJson: string) => void;
    };
  }
}

export function syncPlatformWidget(tasks: TaskItem[]): void {
  if (typeof window === 'undefined') return;
  const payload = buildWidgetPayload(tasks, 5);

  // 1. React Native + Expo Android home-screen widget bridge (Recent3Tasks & Recent5Tasks)
  try {
    window.TaskPulseWidgetBridge?.syncTasks?.(JSON.stringify(payload));
  } catch {
    // Ignore when not running inside the Expo Android wrapper
  }

  // 2. Windows 11 / Edge Web App Widget via Service Worker
  if (typeof navigator !== 'undefined' && navigator.serviceWorker?.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: 'UPDATE_WIDGET',
      payload: {
        summary: payload.summary,
        tasks: payload.tasks.map((t) => ({
          statusMark: t.statusMark,
          title: t.title,
          priority: t.priority.toUpperCase(),
        })),
      },
    });
  }
}
