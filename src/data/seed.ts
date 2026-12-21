import { analyzeNote, todayISO, uid } from '../utils/analyzer';
import type { SmartNote, TaskItem } from '../types/taskpulse';

export function buildSeedData(nowMs = Date.now(), stableIds = false): { tasks: TaskItem[]; notes: SmartNote[] } {
  const min = 60 * 1000;
  const hr = 60 * min;
  const makeId = (prefix: string, idx: number) => (stableIds ? `${prefix}_seed_${idx}` : uid(prefix));

  const tasks: TaskItem[] = [
    {
      id: makeId('tsk', 1),
      title: 'Finalize mobile app checklist before launch',
      description: 'Verify offline caching, install prompt, and JSON backup export.',
      priority: 'critical',
      category: 'Work',
      status: 'in-progress',
      dueDate: todayISO(nowMs),
      tags: ['launch', 'pwa'],
      subtasks: [
        { id: makeId('sub', 1), text: 'Test offline mode in Chrome', done: true },
        { id: makeId('sub', 2), text: 'Verify Recent 5 Widget shortcut', done: false },
      ],
      pinned: true,
      createdAt: new Date(nowMs - 5 * min).toISOString(),
      updatedAt: new Date(nowMs - 5 * min).toISOString(),
      completedAt: null,
    },
    {
      id: makeId('tsk', 2),
      title: 'Pay electricity and broadband bills',
      description: 'Confirm autopay schedule and store receipts locally.',
      priority: 'high',
      category: 'Finance',
      status: 'todo',
      dueDate: todayISO(nowMs + 2 * 24 * hr),
      tags: ['bills', 'monthly'],
      subtasks: [],
      pinned: false,
      createdAt: new Date(nowMs - 28 * min).toISOString(),
      updatedAt: new Date(nowMs - 28 * min).toISOString(),
      completedAt: null,
    },
    {
      id: makeId('tsk', 3),
      title: 'Review smart notes from team standup',
      description: 'Promote open action items into tracked tasks.',
      priority: 'medium',
      category: 'Work',
      status: 'todo',
      dueDate: todayISO(nowMs),
      tags: ['notes', 'meeting'],
      subtasks: [],
      pinned: false,
      createdAt: new Date(nowMs - 2 * hr).toISOString(),
      updatedAt: new Date(nowMs - 2 * hr).toISOString(),
      completedAt: null,
    },
    {
      id: makeId('tsk', 4),
      title: 'Evening 30-minute walk and stretch',
      description: 'Keep daily health streak active.',
      priority: 'low',
      category: 'Health',
      status: 'done',
      dueDate: todayISO(nowMs),
      tags: ['fitness'],
      subtasks: [],
      pinned: false,
      createdAt: new Date(nowMs - 5 * hr).toISOString(),
      updatedAt: new Date(nowMs - 4 * hr).toISOString(),
      completedAt: new Date(nowMs - 4 * hr).toISOString(),
    },
    {
      id: makeId('tsk', 5),
      title: 'Prepare concise slide deck for Friday review',
      description: 'Summarize sprint wins, open risks, and next priorities.',
      priority: 'high',
      category: 'Study',
      status: 'todo',
      dueDate: todayISO(nowMs + 4 * 24 * hr),
      tags: ['slides', 'review'],
      subtasks: [],
      pinned: true,
      createdAt: new Date(nowMs - 9 * hr).toISOString(),
      updatedAt: new Date(nowMs - 9 * hr).toISOString(),
      completedAt: null,
    },
    {
      id: makeId('tsk', 6),
      title: 'Organize home workspace desk cables',
      description: 'Label chargers and clear spare adapters.',
      priority: 'low',
      category: 'Personal',
      status: 'done',
      dueDate: todayISO(nowMs - 24 * hr),
      tags: ['home'],
      subtasks: [],
      pinned: false,
      createdAt: new Date(nowMs - 26 * hr).toISOString(),
      updatedAt: new Date(nowMs - 24 * hr).toISOString(),
      completedAt: new Date(nowMs - 24 * hr).toISOString(),
    },
  ];

  const rawNotes = [
    {
      title: 'Project Planning and Deadlines',
      content:
        'Great progress on the app layout today — the offline widget is clear and responsive.\n' +
        '- TODO: Test Chrome install prompt on Android tomorrow\n' +
        '- Need to send updated wireframe PDF before Friday 5pm\n' +
        '- [ ] Check spacing on compact mobile screens\n' +
        'Deadline is approaching soon, so #focus and #testing are critical.',
      category: 'Work' as const,
      tags: ['focus', 'testing'],
    },
    {
      title: 'Weekly Personal Reflection',
      content:
        'Feeling productive and excited about keeping tasks offline in one reliable workspace.\n' +
        'Remember to buy groceries tonight and call mom on Sunday.\n' +
        'Goal for next week: stay positive, keep the daily streak going, and finish reading two chapters.',
      category: 'Personal' as const,
      tags: ['reflection', 'goals'],
    },
  ];

  const notes: SmartNote[] = rawNotes.map((n, idx) => {
    const ts = new Date(nowMs - (idx + 1) * 3 * hr).toISOString();
    return {
      id: makeId('note', idx + 1),
      title: n.title,
      content: n.content,
      category: n.category,
      tags: n.tags,
      analysis: analyzeNote(`${n.title}\n${n.content}`),
      createdAt: ts,
      updatedAt: ts,
    };
  });

  return { tasks, notes };
}
