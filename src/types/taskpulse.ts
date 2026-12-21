export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type TaskStatus = 'todo' | 'in-progress' | 'done';
export type Category = 'Work' | 'Personal' | 'Study' | 'Health' | 'Finance' | 'Ideas';
export type SentimentLabel = 'Positive' | 'Neutral' | 'Urgent' | 'Stressed' | 'Reflective';
export type AppTab = 'home' | 'tasks' | 'notes' | 'insights' | 'settings';
export type WidgetFilter = 'all' | 'pending' | 'pinned' | 'overdue';
export type WidgetCount = 3 | 5;
export type TaskViewMode = 'list' | 'board' | 'today';
export type TaskSort = 'recent' | 'due' | 'priority' | 'title';
export type ThemeMode = 'light' | 'dark';

export const CATEGORIES: Category[] = [
  'Work',
  'Personal',
  'Study',
  'Health',
  'Finance',
  'Ideas',
];

export const PRIORITIES: Priority[] = ['low', 'medium', 'high', 'critical'];

export const PRIORITY_RANK: Record<Priority, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export interface Subtask {
  id: string;
  text: string;
  done: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  category: Category;
  status: TaskStatus;
  dueDate: string;
  tags: string[];
  subtasks: Subtask[];
  pinned: boolean;
  sourceNoteId?: string;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface ExtractedActionItem {
  text: string;
  priority: Priority;
}

export interface KeywordCount {
  word: string;
  count: number;
}

export interface NoteAnalysis {
  words: number;
  chars: number;
  sentences: number;
  readingMinutes: number;
  sentimentScore: number;
  sentimentLabel: SentimentLabel;
  detectedPriority: Priority;
  dates: string[];
  hashtags: string[];
  keywords: KeywordCount[];
  actionItems: ExtractedActionItem[];
}

export interface SmartNote {
  id: string;
  title: string;
  content: string;
  category: Category;
  tags: string[];
  analysis: NoteAnalysis;
  createdAt: string;
  updatedAt: string;
}

export interface TaskFilters {
  query: string;
  status: 'all' | TaskStatus;
  priority: 'all' | Priority;
  category: 'all' | Category;
  sort: TaskSort;
}

export interface DayActivityPoint {
  iso: string;
  label: string;
  added: number;
  done: number;
}

export interface ProductivityInsights {
  totalTasks: number;
  completedTasks: number;
  activeTasks: number;
  completionRate: number;
  overdueCount: number;
  urgentOpenCount: number;
  streakDays: number;
  totalWords: number;
  totalActions: number;
  dominantTone: SentimentLabel;
  sentimentCounts: Record<SentimentLabel, number>;
  categoryBreakdown: Array<{ category: string; count: number; pct: number }>;
  topKeywords: KeywordCount[];
  activity7Days: DayActivityPoint[];
  takeaways: string[];
}

export interface BackupPayload {
  app: 'TaskPulse';
  version: number;
  exportedAt: string;
  tasks: TaskItem[];
  notes: SmartNote[];
}
