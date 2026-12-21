import {
  PRIORITY_RANK,
  type DayActivityPoint,
  type ExtractedActionItem,
  type NoteAnalysis,
  type Priority,
  type ProductivityInsights,
  type SentimentLabel,
  type SmartNote,
  type TaskFilters,
  type TaskItem,
  type WidgetFilter,
} from '../types/taskpulse';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'your', 'have', 'will',
  'need', 'about', 'into', 'just', 'make', 'more', 'some', 'when', 'what',
  'been', 'were', 'they', 'their', 'there', 'also', 'before', 'after', 'then',
  'than', 'should', 'could', 'would', 'must', 'todo', 'task', 'note', 'very',
  'over', 'under', 'only', 'next', 'today', 'tomorrow', 'week', 'done',
]);

const POSITIVE_WORDS = new Set([
  'done', 'completed', 'great', 'good', 'win', 'progress', 'happy', 'excited',
  'solved', 'ready', 'awesome', 'success', 'smooth', 'improved', 'launched',
  'achieved', 'clear', 'easy', 'productive', 'helpful', 'shipped', 'growth',
  'positive', 'confident', 'milestone', 'finished', 'fixed', 'approved',
]);

const NEGATIVE_WORDS = new Set([
  'urgent', 'asap', 'deadline', 'overdue', 'late', 'blocked', 'issue', 'bug',
  'error', 'fail', 'failed', 'stress', 'stressed', 'worried', 'problem',
  'critical', 'missed', 'delay', 'delayed', 'stuck', 'pending', 'risk',
  'broken', 'exam', 'panic', 'hard', 'busy', 'tough', 'angry', 'tired',
]);

const URGENT_WORDS = new Set([
  'urgent', 'asap', 'immediately', 'critical', 'deadline', 'overdue',
  'emergency', 'tonight', 'today', 'must', 'final', 'due', 'exam', 'submit',
]);

const ACTION_START_RE = /^(?:(?:[-*•]\s*(?:\[[ xX]\]\s*)?|\d+[.)]\s*)(?:(?:todo|action|task):?\s*)?|(?:todo|action|task):?\s*)(.+)/i;
const ACTION_VERB_RE = /\b(need to|must|should|remember to|have to|don't forget to|call|email|send|buy|pay|submit|finish|complete|prepare|review|fix|update|book|schedule|check|build|write|create|deploy|follow up|ask|meet|plan|study|read)\b/i;
const DATE_RE = /\b(today|tomorrow|tonight|next week|next month|monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}|\d{1,2}(?::\d{2})?\s*(?:am|pm))\b/gi;

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function todayISO(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseTags(raw: string): string[] {
  return [
    ...new Set(
      String(raw || '')
        .split(/[,#\s]+/)
        .map((s) => s.trim().toLowerCase().replace(/[^a-z0-9_-]/g, ''))
        .filter(Boolean)
    ),
  ];
}

export function relativeTime(iso: string, nowMs = Date.now()): string {
  const parsed = new Date(iso).getTime();
  if (Number.isNaN(parsed)) return '';
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / 86400);
  return days === 1 ? 'yesterday' : `${days}d ago`;
}

export function formatDue(dateStr: string, nowMs = Date.now()): string {
  if (!dateStr) return '';
  const t = todayISO(nowMs);
  if (dateStr === t) return 'Due today';
  const d = new Date(`${dateStr}T00:00:00`);
  const base = new Date(`${t}T00:00:00`);
  const diff = Math.round((d.getTime() - base.getTime()) / 86400000);
  if (diff === 1) return 'Due tomorrow';
  if (diff < 0) return `Overdue (${Math.abs(diff)}d)`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function analyzeNote(rawText: string): NoteAnalysis {
  const text = String(rawText || '').trim();
  if (!text) {
    return {
      words: 0,
      chars: 0,
      sentences: 0,
      readingMinutes: 0,
      sentimentScore: 0,
      sentimentLabel: 'Neutral',
      detectedPriority: 'low',
      dates: [],
      hashtags: [],
      keywords: [],
      actionItems: [],
    };
  }

  const wordsArr = text.toLowerCase().match(/[a-z0-9']+/g) || [];
  const words = wordsArr.length;
  const chars = text.length;
  const sentences = Math.max(
    1,
    text.split(/[.!?\n]+/).filter((s) => s.trim().length > 2).length
  );
  const readingMinutes = Math.max(1, Math.ceil(words / 200));

  let posHits = 0;
  let negHits = 0;
  let urgHits = 0;
  const freq: Record<string, number> = {};

  for (const w of wordsArr) {
    if (POSITIVE_WORDS.has(w)) posHits++;
    if (NEGATIVE_WORDS.has(w)) negHits++;
    if (URGENT_WORDS.has(w)) urgHits++;
    if (w.length >= 4 && !STOP_WORDS.has(w) && !/^\d+$/.test(w)) {
      freq[w] = (freq[w] || 0) + 1;
    }
  }

  const sentimentScore = Math.max(-100, Math.min(100, (posHits - negHits) * 18));

  let sentimentLabel: SentimentLabel = 'Neutral';
  if (urgHits >= 2) sentimentLabel = 'Urgent';
  else if (sentimentScore >= 18) sentimentLabel = 'Positive';
  else if (sentimentScore <= -18) sentimentLabel = 'Stressed';
  else if (/\b(reflect|reflection|goal|goals|lesson|gratitude)\b/i.test(text)) {
    sentimentLabel = 'Reflective';
  }

  let detectedPriority: Priority = 'low';
  if (urgHits >= 2 || /\bcritical|emergency|asap\b/i.test(text)) {
    detectedPriority = 'critical';
  } else if (urgHits === 1 || /\bdeadline|submit|exam|tomorrow\b/i.test(text)) {
    detectedPriority = 'high';
  } else if (/\bshould|review|plan|prepare|update\b/i.test(text)) {
    detectedPriority = 'medium';
  }

  const hashtags = [
    ...new Set((text.match(/#[a-zA-Z0-9_-]+/g) || []).map((h) => h.slice(1).toLowerCase())),
  ];
  const dates = [...new Set((text.match(DATE_RE) || []).map((d) => d.trim()))].slice(0, 6);

  const keywords = Object.entries(freq)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 6)
    .map(([word, count]) => ({ word, count }));

  const actionItems: ExtractedActionItem[] = [];
  const seen = new Set<string>();
  const lines = text.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length < 5) continue;

    // Skip section heading lines such as "Action items:" or "Tasks:"
    if (/^[a-zA-Z\s_-]+:\s*$/.test(trimmed)) continue;

    // Skip already completed checklist items
    if (/^[-*•]\s*\[[xX]\]/.test(trimmed)) continue;

    const listMatch = trimmed.match(ACTION_START_RE);
    let candidate = '';
    if (listMatch) {
      candidate = listMatch[1].trim();
    } else if (ACTION_VERB_RE.test(trimmed) && trimmed.length <= 140) {
      candidate = trimmed.replace(/^[-*•]\s*/, '');
    }

    if (candidate) {
      const clean = candidate.replace(/\s+/g, ' ').replace(/[.]+$/, '').slice(0, 120);
      const key = clean.toLowerCase();
      if (!seen.has(key) && clean.length >= 5) {
        seen.add(key);
        const itemPriority: Priority = /\b(urgent|asap|critical|deadline|immediately|tonight|today)\b/i.test(clean)
          ? 'high'
          : /\b(tomorrow|submit|pay|exam|fix)\b/i.test(clean)
            ? 'medium'
            : detectedPriority === 'low'
              ? 'medium'
              : detectedPriority;
        actionItems.push({ text: clean, priority: itemPriority });
      }
    }
  }

  return {
    words,
    chars,
    sentences,
    readingMinutes,
    sentimentScore,
    sentimentLabel,
    detectedPriority,
    dates,
    hashtags,
    keywords,
    actionItems: actionItems.slice(0, 8),
  };
}

export function normalizeTaskText(text: string): string {
  return String(text || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.]+$/, '')
    .trim();
}

export function isActionItemInTasks(
  actionText: string,
  tasks: TaskItem[]
): boolean {
  const target = normalizeTaskText(actionText);
  if (!target) return false;
  return tasks.some((t) => normalizeTaskText(t.title) === target);
}

export interface NoteContentSegment {
  lineIndex: number;
  raw: string;
  isCheckbox: boolean;
  checked: boolean;
  text: string;
}

const CHECKBOX_LINE_RE = /^(\s*(?:[-*•]\s*)?)\[([ xX])\]\s*(.*)$/;

export function parseNoteContentSegments(content: string): NoteContentSegment[] {
  const lines = String(content || '').split('\n');
  return lines.map((raw, lineIndex) => {
    const match = raw.match(CHECKBOX_LINE_RE);
    if (!match) {
      return { lineIndex, raw, isCheckbox: false, checked: false, text: raw };
    }
    return {
      lineIndex,
      raw,
      isCheckbox: true,
      checked: match[2].toLowerCase() === 'x',
      text: match[3],
    };
  });
}

export function toggleNoteChecklistLine(content: string, lineIndex: number): string {
  const lines = String(content || '').split('\n');
  const line = lines[lineIndex];
  if (typeof line !== 'string') return content;
  const match = line.match(CHECKBOX_LINE_RE);
  if (!match) return content;
  const nextMark = match[2].toLowerCase() === 'x' ? ' ' : 'x';
  lines[lineIndex] = `${match[1]}[${nextMark}] ${match[3]}`;
  return lines.join('\n');
}

export interface TodayAgendaGroups {
  overdue: TaskItem[];
  dueToday: TaskItem[];
  pinnedNoDue: TaskItem[];
  upcoming: TaskItem[];
}

export function groupTasksForToday(tasks: TaskItem[], nowMs = Date.now()): TodayAgendaGroups {
  const today = todayISO(nowMs);
  const active = tasks.filter((t) => t.status !== 'done');
  const byPriorityThenDate = (a: TaskItem, b: TaskItem) =>
    Number(b.pinned) - Number(a.pinned) ||
    (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31') ||
    PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] ||
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();

  return {
    overdue: active
      .filter((t) => Boolean(t.dueDate) && t.dueDate < today)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]),
    dueToday: active
      .filter((t) => t.dueDate === today)
      .sort(byPriorityThenDate),
    pinnedNoDue: active
      .filter((t) => t.pinned && (!t.dueDate || t.dueDate > today))
      .sort(byPriorityThenDate),
    upcoming: active
      .filter((t) => !t.pinned && Boolean(t.dueDate) && t.dueDate > today)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]),
  };
}

export function getRecentWidgetTasks(
  tasks: TaskItem[],
  filter: WidgetFilter,
  limit = 5,
  nowMs = Date.now()
): TaskItem[] {
  const sorted = [...tasks].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  if (filter === 'pending') {
    return sorted.filter((t) => t.status !== 'done').slice(0, limit);
  }
  if (filter === 'pinned') {
    return sorted
      .filter((t) => t.pinned)
      .sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);
  }
  if (filter === 'overdue') {
    const today = todayISO(nowMs);
    return sorted
      .filter((t) => t.status !== 'done' && Boolean(t.dueDate) && t.dueDate < today)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority])
      .slice(0, limit);
  }
  return sorted.slice(0, limit);
}

export interface WidgetPayload {
  summary: string;
  updatedAt: string;
  pendingCount: number;
  tasks: Array<{
    id: string;
    title: string;
    priority: Priority;
    category: string;
    dueDate: string;
    done: boolean;
    statusMark: '✓' | '○';
  }>;
}

export function buildWidgetPayload(tasks: TaskItem[], limit = 5, nowMs = Date.now()): WidgetPayload {
  const recent = getRecentWidgetTasks(tasks, 'all', limit);
  const pendingCount = tasks.filter((t) => t.status !== 'done').length;
  const timeLabel = new Date(nowMs).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  return {
    summary: `${pendingCount} pending · Updated ${timeLabel}`,
    updatedAt: new Date(nowMs).toISOString(),
    pendingCount,
    tasks: recent.map((t) => ({
      id: t.id,
      title: t.title,
      priority: t.priority,
      category: t.category,
      dueDate: t.dueDate,
      done: t.status === 'done',
      statusMark: t.status === 'done' ? '✓' : '○',
    })),
  };
}

export function filterAndSortTasks(tasks: TaskItem[], filters: TaskFilters): TaskItem[] {
  const q = filters.query.trim().toLowerCase();
  const list = tasks.filter((t) => {
    if (filters.status !== 'all' && t.status !== filters.status) return false;
    if (filters.priority !== 'all' && t.priority !== filters.priority) return false;
    if (filters.category !== 'all' && t.category !== filters.category) return false;
    if (q) {
      const hay = `${t.title} ${t.description} ${t.category} ${t.tags.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return list.sort((a, b) => {
    if (filters.sort === 'due') {
      return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31');
    }
    if (filters.sort === 'priority') {
      return (
        PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] ||
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    if (filters.sort === 'title') {
      return a.title.localeCompare(b.title);
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function computeInsights(
  tasks: TaskItem[],
  notes: SmartNote[],
  nowMs = Date.now()
): ProductivityInsights {
  const today = todayISO(nowMs);
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'done').length;
  const activeTasks = totalTasks - completedTasks;
  const completionRate = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const overdueCount = tasks.filter(
    (t) => t.status !== 'done' && Boolean(t.dueDate) && t.dueDate < today
  ).length;
  const urgentOpenCount = tasks.filter(
    (t) => t.status !== 'done' && (t.priority === 'critical' || t.priority === 'high')
  ).length;

  const activeDays = new Set<string>();
  for (const t of tasks) {
    if (t.completedAt) activeDays.add(t.completedAt.slice(0, 10));
    if (t.createdAt) activeDays.add(t.createdAt.slice(0, 10));
  }
  for (const n of notes) {
    if (n.createdAt) activeDays.add(n.createdAt.slice(0, 10));
  }

  let streakDays = 0;
  for (let i = 0; i < 365; i++) {
    const iso = todayISO(nowMs - i * 86400000);
    if (activeDays.has(iso)) streakDays++;
    else if (i > 0) break;
  }

  const sentimentCounts: Record<SentimentLabel, number> = {
    Positive: 0,
    Neutral: 0,
    Urgent: 0,
    Stressed: 0,
    Reflective: 0,
  };
  const kwFreq: Record<string, number> = {};
  let totalWords = 0;
  let totalActions = 0;

  for (const n of notes) {
    const a = n.analysis || analyzeNote(`${n.title}\n${n.content}`);
    totalWords += a.words;
    totalActions += a.actionItems.length;
    sentimentCounts[a.sentimentLabel] = (sentimentCounts[a.sentimentLabel] || 0) + 1;
    for (const k of a.keywords) {
      kwFreq[k.word] = (kwFreq[k.word] || 0) + k.count;
    }
  }

  const dominantTone = (
    (Object.entries(sentimentCounts) as Array<[SentimentLabel, number]>).sort(
      (a, b) => b[1] - a[1]
    )[0]?.[0] || 'Neutral'
  );

  const catMap: Record<string, number> = {};
  for (const t of tasks) {
    catMap[t.category] = (catMap[t.category] || 0) + 1;
  }
  const categoryBreakdown = Object.entries(catMap)
    .sort((a, b) => b[1] - a[1])
    .map(([category, count]) => ({
      category,
      count,
      pct: totalTasks ? Math.round((count / totalTasks) * 100) : 0,
    }));

  const topKeywords = Object.entries(kwFreq)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 12)
    .map(([word, count]) => ({ word, count }));

  const activity7Days: DayActivityPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(nowMs - i * 86400000);
    const iso = todayISO(dt.getTime());
    activity7Days.push({
      iso,
      label: dt.toLocaleDateString(undefined, { weekday: 'short' }),
      added: tasks.filter((t) => t.createdAt.slice(0, 10) === iso).length,
      done: tasks.filter((t) => Boolean(t.completedAt) && t.completedAt!.slice(0, 10) === iso).length,
    });
  }

  const takeaways: string[] = [];
  if (overdueCount > 0) {
    takeaways.push(`${overdueCount} overdue task(s) need attention in your Tasks queue.`);
  }
  if (urgentOpenCount > 0) {
    takeaways.push(`${urgentOpenCount} high or critical priority task(s) are currently open.`);
  }
  if (categoryBreakdown[0]) {
    takeaways.push(
      `Your busiest category is ${categoryBreakdown[0].category} with ${categoryBreakdown[0].count} task(s).`
    );
  }
  if (notes.length > 0) {
    takeaways.push(
      `Across ${notes.length} tracked note(s), your dominant tone is ${dominantTone} with ${totalActions} extracted action item(s).`
    );
  }
  if (streakDays > 0) {
    takeaways.push(`You are on a ${streakDays}-day local activity streak.`);
  }
  if (takeaways.length === 0) {
    takeaways.push('Add tasks and smart notes to generate offline productivity takeaways.');
  }

  return {
    totalTasks,
    completedTasks,
    activeTasks,
    completionRate,
    overdueCount,
    urgentOpenCount,
    streakDays,
    totalWords,
    totalActions,
    dominantTone,
    sentimentCounts,
    categoryBreakdown,
    topKeywords,
    activity7Days,
    takeaways,
  };
}

export function tasksToCsv(tasks: TaskItem[]): string {
  const header = 'Title,Priority,Category,Status,Due Date,Tags,Created At\n';
  const rows = tasks.map((t) =>
    [
      t.title,
      t.priority,
      t.category,
      t.status,
      t.dueDate || '',
      t.tags.join(';'),
      t.createdAt,
    ]
      .map((val) => `"${String(val).replace(/"/g, '""')}"`)
      .join(',')
  );
  return header + rows.join('\n');
}
