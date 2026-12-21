import { useRef, type ChangeEvent } from 'react';
import { Bell, Download, HardDrive, LayoutGrid, Trash2, Upload } from 'lucide-react';
import type { ThemeMode, WidgetCount } from '../types/taskpulse';
import { downloadAssetUrl } from '../utils/storage';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  theme: ThemeMode;
  storageMode: string;
  onThemeChange: (theme: ThemeMode) => void;
  onLaunchWidget: (size: WidgetCount) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onExportCsv: () => void;
  onLoadDemo: () => void;
  onRequestClearAll: () => void;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  theme,
  storageMode,
  onThemeChange,
  onLaunchWidget,
  onExportJson,
  onImportJson,
  onExportCsv,
  onLoadDemo,
  onRequestClearAll,
  onNotify,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onImportJson(file);
    e.target.value = '';
  };

  const handleEnableNotifications = async () => {
    if (!('Notification' in window)) {
      onNotify('Browser notifications are not supported here.');
      return;
    }
    const result = await Notification.requestPermission();
    onNotify(
      result === 'granted'
        ? 'Focus timer notifications enabled.'
        : 'Notifications were blocked by the browser.'
    );
  };

  const handlePersistStorage = async () => {
    if (navigator.storage?.persist) {
      const granted = await navigator.storage.persist();
      onNotify(
        granted
          ? 'Persistent offline storage granted for this device.'
          : 'Browser manages local storage automatically.'
      );
    } else {
      onNotify('Persistent storage API is unavailable in this browser.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Install & Mobile Widget Guide */}
        <section className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Install as mobile or desktop app
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              TaskPulse is a full Progressive Web App with offline caching, standalone launch icons
              (192px, 512px, maskable, and Apple touch PNG), and quick launcher shortcuts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => onLaunchWidget(3)}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              <span>Preview 3-Task Widget</span>
            </button>
            <button
              type="button"
              onClick={() => onLaunchWidget(5)}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              <span>Preview 5-Task Widget</span>
            </button>
            <button
              type="button"
              onClick={() => {
                downloadAssetUrl('/pwa-192x192.png', 'taskpulse-192.png');
                window.setTimeout(() => downloadAssetUrl('/pwa-512x512.png', 'taskpulse-512.png'), 300);
                onNotify('Downloading 192px and 512px app icons.');
              }}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download PNG Icons</span>
            </button>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <p>
              <strong className="text-slate-900 dark:text-slate-100">Using AI Studio &ldquo;Publish the app&rdquo; (Fastest):</strong>{' '}
              Publishing creates a live HTTPS web app URL. Open that published URL in Chrome on your
              Android phone → menu (⋮) → <em>Install app</em>. You get the offline app icon,
              long-press shortcuts (<em>Recent 3</em> / <em>Recent 5 Widget</em>), and{' '}
              <strong>Share → TaskPulse</strong> from any Android app to save text or links as tasks
              or notes.
            </p>
            <p>
              <strong className="text-slate-900 dark:text-slate-100">Real Android Wallpaper Widget Box (React Native + Expo):</strong>{' '}
              Because a published web URL is a browser PWA, Android will not list it inside the
              home-screen <strong>Widgets</strong> picker automatically. A ready-to-build{' '}
              <strong>React Native + Expo</strong> project (no Kotlin needed) lives in{' '}
              <code className="font-mono-num text-slate-800 dark:text-slate-200">/expo-app/</code>{' '}
              — paste your published AI Studio URL, build the APK with <strong>EAS Build</strong>,
              install it once, then long-press your wallpaper → <strong>Widgets</strong> →{' '}
              <strong>TaskPulse</strong> to add either <strong>Recent 3 Tasks</strong> or{' '}
              <strong>Recent 5 Tasks</strong>.
            </p>
          </div>
        </section>

        {/* Preferences & Storage */}
        <section className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 pb-3 border-b border-slate-100 dark:border-slate-800/80">
            Appearance &amp; offline storage
          </h2>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
            <li className="py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Theme</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Switch between light and dark workspace surfaces
                </p>
              </div>
              <label htmlFor="theme-select" className="sr-only">
                Select theme
              </label>
              <select
                id="theme-select"
                value={theme}
                onChange={(e) => onThemeChange(e.target.value as ThemeMode)}
                className="min-h-[40px] px-3 py-1.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 cursor-pointer"
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </li>

            <li className="py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Focus timer alerts
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Show a browser notification when a timer finishes
                </p>
              </div>
              <button
                type="button"
                onClick={handleEnableNotifications}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Enable</span>
              </button>
            </li>

            <li className="py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Local database
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{storageMode}</p>
              </div>
              <button
                type="button"
                onClick={handlePersistStorage}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <HardDrive className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Protect Data</span>
              </button>
            </li>
          </ul>
        </section>
      </div>

      {/* Backup & Restore */}
      <section className="rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Backup, export &amp; local data
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Keep offline backups of your tasks and analyzed notes or export tasks to CSV.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export JSON</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Import JSON</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={onLoadDemo}
            className="min-h-[42px] px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Load Demo Data
          </button>

          <button
            type="button"
            onClick={onRequestClearAll}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 text-sm font-semibold rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Clear All Data</span>
          </button>
        </div>
      </section>
    </div>
  );
}
