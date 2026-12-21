import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface FocusTimerModalProps {
  open: boolean;
  onClose: () => void;
  onComplete: (message: string) => void;
}

type TimerMode = 'focus' | 'break';

function playCompletionChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 660;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    window.setTimeout(() => {
      osc.stop();
      void ctx.close();
    }, 350);
  } catch {
    // Ignore audio restrictions silently
  }
}

export function FocusTimerModal({ open, onClose, onComplete }: FocusTimerModalProps) {
  const [mode, setMode] = useState<TimerMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          playCompletionChime();
          const msg = mode === 'focus' ? 'Focus session complete!' : 'Break finished!';
          onComplete(msg);
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('TaskPulse Timer', { body: msg });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, onComplete]);

  if (!open) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const switchMode = (nextMode: TimerMode) => {
    setRunning(false);
    setMode(nextMode);
    setSecondsLeft(nextMode === 'focus' ? 25 * 60 : 5 * 60);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="focus-timer-title"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#131A24] border border-slate-200 dark:border-slate-800 p-6 shadow-xl text-center">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <h2
            id="focus-timer-title"
            className="text-base font-bold text-slate-900 dark:text-slate-100"
          >
            Focus Timer
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close focus timer"
            className="p-1.5 -m-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => switchMode('focus')}
            className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'focus'
                ? 'bg-white dark:bg-[#131A24] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Focus 25m
          </button>
          <button
            type="button"
            onClick={() => switchMode('break')}
            className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'break'
                ? 'bg-white dark:bg-[#131A24] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Break 5m
          </button>
        </div>

        <p className="mt-6 text-5xl font-bold font-mono-num tracking-tight text-slate-900 dark:text-slate-100">
          {mins}:{secs}
        </p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          {running
            ? mode === 'focus'
              ? 'Focus session active'
              : 'Break timer active'
            : secondsLeft === 0
              ? 'Session finished'
              : 'Ready offline'}
        </p>

        <div className="mt-6 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (secondsLeft === 0) {
                setSecondsLeft(mode === 'focus' ? 25 * 60 : 5 * 60);
              }
              setRunning((prev) => !prev);
            }}
            className="min-h-[42px] px-6 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
          >
            {running ? 'Pause' : secondsLeft === 0 ? 'Restart' : 'Start'}
          </button>
          <button
            type="button"
            onClick={() => switchMode(mode)}
            className="min-h-[42px] px-5 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
