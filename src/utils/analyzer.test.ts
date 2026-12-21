import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeNote,
  buildWidgetPayload,
  computeInsights,
  filterAndSortTasks,
  formatDue,
  getRecentWidgetTasks,
  groupTasksForToday,
  isActionItemInTasks,
  parseNoteContentSegments,
  parseTags,
  tasksToCsv,
  toggleNoteChecklistLine,
} from './analyzer';
import type { SmartNote, TaskItem } from '../types/taskpulse';

const BASE_TIME = new Date('2026-12-20T12:00:00Z').getTime();

function makeTask(overrides: Partial<TaskItem> & { id: string; title: string }): TaskItem {
  return {
    description: '',
    priority: 'medium',
    category: 'Work',
    status: 'todo',
    dueDate: '',
    tags: [],
    subtasks: [],
    pinned: false,
    createdAt: new Date(BASE_TIME).toISOString(),
    updatedAt: new Date(BASE_TIME).toISOString(),
    completedAt: null,
    ...overrides,
  };
}

test('analyzeNote handles empty input gracefully', () => {
  const res = analyzeNote('   ');
  assert.equal(res.words, 0);
  assert.equal(res.sentimentLabel, 'Neutral');
  assert.equal(res.detectedPriority, 'low');
  assert.deepEqual(res.actionItems, []);
});

test('analyzeNote detects urgent tone, dates, hashtags, and extracts pending action items while skipping completed ones', () => {
  const text = [
    'Urgent deadline today for #release prep!',
    'Action items:',
    '- TODO: Call supplier tomorrow',
    '- [x] Already finished item',
    '- [ ] Submit final invoice before Dec 25',
  ].join('\n');

  const res = analyzeNote(text);
  assert.equal(res.sentimentLabel, 'Urgent');
  assert.equal(res.detectedPriority, 'critical');
  assert.ok(res.hashtags.includes('release'));
  assert.ok(res.dates.some((d) => d.toLowerCase() === 'today'));
  assert.ok(res.dates.some((d) => d.toLowerCase() === 'tomorrow'));
  assert.equal(res.actionItems.length, 2);
  assert.equal(res.actionItems[0].text, 'Call supplier tomorrow');
  assert.equal(res.actionItems[1].text, 'Submit final invoice before Dec 25');
});

test('getRecentWidgetTasks strictly returns newest 5 tasks and respects pending filter', () => {
  const tasks = Array.from({ length: 7 }, (_, i) =>
    makeTask({
      id: `t${i}`,
      title: `Task ${i}`,
      status: i === 6 ? 'done' : 'todo',
      createdAt: new Date(BASE_TIME + i * 60_000).toISOString(),
    })
  );

  const recentAll = getRecentWidgetTasks(tasks, 'all');
  assert.equal(recentAll.length, 5);
  assert.equal(recentAll[0].id, 't6');
  assert.equal(recentAll[4].id, 't2');

  const recentPending = getRecentWidgetTasks(tasks, 'pending');
  assert.equal(recentPending.length, 5);
  assert.equal(recentPending[0].id, 't5');
  assert.equal(recentPending[4].id, 't1');

  const recentThree = getRecentWidgetTasks(tasks, 'all', 3);
  assert.equal(recentThree.length, 3);
  assert.deepEqual(
    recentThree.map((t) => t.id),
    ['t6', 't5', 't4']
  );

  const payload = buildWidgetPayload(tasks, 5, BASE_TIME);
  assert.equal(payload.pendingCount, 6);
  assert.equal(payload.tasks.length, 5);
  assert.equal(payload.tasks[0].statusMark, '✓');
  assert.equal(payload.tasks[1].statusMark, '○');
});

test('filterAndSortTasks filters by query/status/priority and sorts by priority', () => {
  const tasks = [
    makeTask({ id: 'a', title: 'Low task', priority: 'low', tags: ['ops'] }),
    makeTask({ id: 'b', title: 'Critical ops fix', priority: 'critical', tags: ['ops'] }),
    makeTask({ id: 'c', title: 'Done ops item', priority: 'high', status: 'done', tags: ['ops'] }),
  ];

  const out = filterAndSortTasks(tasks, {
    query: 'ops',
    status: 'todo',
    priority: 'all',
    category: 'all',
    sort: 'priority',
  });
  assert.deepEqual(
    out.map((t) => t.id),
    ['b', 'a']
  );
});

test('computeInsights calculates completion rate, overdue count, streak, and note totals', () => {
  const tasks = [
    makeTask({
      id: '1',
      title: 'Overdue task',
      dueDate: '2026-12-18',
      priority: 'high',
      status: 'todo',
      createdAt: '2026-12-20T09:00:00Z',
    }),
    makeTask({
      id: '2',
      title: 'Done today',
      category: 'Personal',
      status: 'done',
      createdAt: '2026-12-19T09:00:00Z',
      completedAt: '2026-12-20T10:00:00Z',
    }),
  ];
  const content = 'Great win today! Progress feels smooth and clear.';
  const notes: SmartNote[] = [
    {
      id: 'n1',
      title: 'Win',
      content,
      category: 'Personal',
      tags: [],
      analysis: analyzeNote(content),
      createdAt: '2026-12-20T08:00:00Z',
      updatedAt: '2026-12-20T08:00:00Z',
    },
  ];

  const ins = computeInsights(tasks, notes, BASE_TIME);
  assert.equal(ins.totalTasks, 2);
  assert.equal(ins.completedTasks, 1);
  assert.equal(ins.completionRate, 50);
  assert.equal(ins.overdueCount, 1);
  assert.equal(ins.urgentOpenCount, 1);
  assert.equal(ins.streakDays, 2);
  assert.equal(ins.dominantTone, 'Positive');
});

test('formatDue, parseTags, and tasksToCsv handle edge cases', () => {
  assert.equal(formatDue('2026-12-20', BASE_TIME), 'Due today');
  assert.equal(formatDue('2026-12-21', BASE_TIME), 'Due tomorrow');
  assert.equal(formatDue('2026-12-18', BASE_TIME), 'Overdue (2d)');
  assert.deepEqual(parseTags('#Work, pwa,  work, urgent!'), ['work', 'pwa', 'urgent']);

  const csv = tasksToCsv([makeTask({ id: 'x', title: 'Say "hello", team' })]);
  assert.ok(csv.includes('"Say ""hello"", team"'));
});

test('pinned/overdue widget filters, Today agenda groups, checklist toggling, and deduplication work accurately', () => {
  const tasks = [
    makeTask({ id: 'ov', title: 'Overdue bill', dueDate: '2026-12-18', priority: 'high' }),
    makeTask({ id: 'td', title: 'Finish slides', dueDate: '2026-12-20', priority: 'critical' }),
    makeTask({ id: 'pn', title: 'Pinned idea', pinned: true, priority: 'low' }),
    makeTask({ id: 'up', title: 'Next week call', dueDate: '2026-12-26', priority: 'medium' }),
    makeTask({ id: 'dn', title: 'Done pinned', pinned: true, status: 'done' }),
  ];

  const overdueWidget = getRecentWidgetTasks(tasks, 'overdue', 5, BASE_TIME);
  assert.deepEqual(overdueWidget.map((t) => t.id), ['ov']);

  const pinnedWidget = getRecentWidgetTasks(tasks, 'pinned', 5, BASE_TIME);
  assert.deepEqual(pinnedWidget.map((t) => t.id), ['pn', 'dn']);

  const agenda = groupTasksForToday(tasks, BASE_TIME);
  assert.deepEqual(agenda.overdue.map((t) => t.id), ['ov']);
  assert.deepEqual(agenda.dueToday.map((t) => t.id), ['td']);
  assert.deepEqual(agenda.pinnedNoDue.map((t) => t.id), ['pn']);
  assert.deepEqual(agenda.upcoming.map((t) => t.id), ['up']);

  assert.equal(isActionItemInTasks('  finish slides. ', tasks), true);
  assert.equal(isActionItemInTasks('Brand new action', tasks), false);

  const noteText = 'Plan\n- [ ] Call vendor\n- [x] Send agenda';
  const segs = parseNoteContentSegments(noteText);
  assert.equal(segs[0].isCheckbox, false);
  assert.equal(segs[1].isCheckbox, true);
  assert.equal(segs[1].checked, false);
  assert.equal(segs[2].checked, true);

  const toggled = toggleNoteChecklistLine(noteText, 1);
  assert.ok(toggled.includes('- [x] Call vendor'));
  const toggledBack = toggleNoteChecklistLine(toggled, 2);
  assert.ok(toggledBack.includes('- [ ] Send agenda'));
});
