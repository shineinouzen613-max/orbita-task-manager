import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  buildWeekStrip,
  computeProjectStats,
  computeWorkspaceCompletion,
  filterAndSortTasks,
  filterProjects,
  formatShortDate,
  formatTime12h,
  getDayLabelHeading,
  getEventsForDate,
  isOverdueTask,
  sortReminders,
} from './workspaceLogic';
import {
  deriveInitials,
  isValidDate,
  isValidId,
  sanitizeParticipants,
} from './validation';
import { getAvatarStorageKey, validateAvatarFile } from './avatarStorage';
import type { Project, Reminder, ScheduleEvent, Task } from '../types/workspace';

const nowIso = '2026-12-25T08:00:00.000Z';

const sampleProjects: Project[] = [
  {
    id: 'proj-game',
    ownerId: 'u1',
    name: 'Game Design',
    description: 'Create menu in dashboard and map user flow.',
    icon: 'gamepad',
    theme: 'dark',
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'proj-decision',
    ownerId: 'u1',
    name: 'Product Ops',
    description: 'Refine icon system for sprint planning.',
    icon: 'pie',
    theme: 'ice',
    createdAt: nowIso,
    updatedAt: nowIso,
  },
];

const sampleTasks: Task[] = [
  {
    id: 't1',
    ownerId: 'u1',
    projectId: 'proj-game',
    title: 'Design HUD menu flow',
    description: 'Wireframe pause and settings screens.',
    priority: 'high',
    dueDate: '2026-12-25',
    completed: true,
    reminderTime: '10:00',
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 't2',
    ownerId: 'u1',
    projectId: 'proj-game',
    title: 'Send interactive prototype',
    description: 'Share review link with client.',
    priority: 'medium',
    dueDate: '2026-12-25',
    completed: false,
    reminderTime: '',
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 't3',
    ownerId: 'u1',
    projectId: 'proj-decision',
    title: 'Audit icon stroke weights',
    description: 'Keep all icons consistent at 1.75px.',
    priority: 'low',
    dueDate: '2026-12-24',
    completed: false,
    reminderTime: '',
    createdAt: nowIso,
    updatedAt: nowIso,
  },
];

test('computeProjectStats calculates exact totals and completion percentage', () => {
  assert.deepEqual(computeProjectStats('proj-game', sampleTasks), {
    total: 2,
    completed: 1,
    pending: 1,
    progress: 50,
  });
  assert.deepEqual(computeProjectStats('proj-empty', sampleTasks), {
    total: 0,
    completed: 0,
    pending: 0,
    progress: 0,
  });
  assert.deepEqual(computeWorkspaceCompletion(sampleTasks), {
    total: 3,
    completed: 1,
    pending: 2,
    progress: 33,
  });
});

test('filterAndSortTasks respects completion, priority, project, date, and search', () => {
  const activeToday = filterAndSortTasks(
    sampleTasks,
    '',
    { status: 'active', priority: 'all', projectId: 'all' },
    '2026-12-25'
  );
  assert.deepEqual(
    activeToday.map((t) => t.id),
    ['t2']
  );

  const sortedAll = filterAndSortTasks(sampleTasks, '', {
    status: 'all',
    priority: 'all',
    projectId: 'all',
  });
  assert.deepEqual(
    sortedAll.map((t) => t.id),
    ['t3', 't2', 't1']
  );

  const searchResult = filterAndSortTasks(sampleTasks, 'prototype', {
    status: 'all',
    priority: 'all',
    projectId: 'all',
  });
  assert.deepEqual(
    searchResult.map((t) => t.id),
    ['t2']
  );
});

test('filterProjects matches project fields and child task titles', () => {
  assert.equal(filterProjects(sampleProjects, 'stroke', sampleTasks).length, 1);
  assert.equal(filterProjects(sampleProjects, 'stroke', sampleTasks)[0].id, 'proj-decision');
  assert.equal(filterProjects(sampleProjects, 'nonexistent', sampleTasks).length, 0);
});

test('date helpers build a centered 7-day strip and human-readable labels', () => {
  const strip = buildWeekStrip('2026-12-25', '2026-12-25');
  assert.equal(strip.length, 7);
  assert.equal(strip[3].isoDate, '2026-12-25');
  assert.equal(strip[3].isToday, true);
  assert.equal(addDays('2026-12-25', 1), '2026-12-26');
  assert.equal(formatShortDate('2026-12-25', '2026-12-25'), 'Today');
  assert.equal(formatShortDate('2026-12-26', '2026-12-25'), 'Tomorrow');
  assert.equal(getDayLabelHeading('2026-12-24', '2026-12-25'), 'Yesterday');
  assert.equal(formatTime12h('09:00'), '9:00 AM');
  assert.equal(formatTime12h('14:30'), '2:30 PM');
  assert.equal(formatTime12h('00:15'), '12:15 AM');
});

test('events and reminders sort deterministically', () => {
  const events: ScheduleEvent[] = [
    {
      id: 'e2',
      ownerId: 'u1',
      projectId: '',
      title: 'Check asset',
      description: '',
      date: '2026-12-25',
      startTime: '14:00',
      endTime: '15:00',
      featured: false,
      completed: false,
      participants: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'e1',
      ownerId: 'u1',
      projectId: 'proj-game',
      title: 'Meeting',
      description: '',
      date: '2026-12-25',
      startTime: '09:00',
      endTime: '10:00',
      featured: true,
      completed: false,
      participants: ['AL', 'MK'],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
  assert.deepEqual(
    getEventsForDate(events, '2026-12-25').map((e) => e.id),
    ['e1', 'e2']
  );

  const reminders: Reminder[] = [
    {
      id: 'r1',
      ownerId: 'u1',
      projectId: '',
      title: 'Done reminder',
      notes: '',
      date: '2026-12-24',
      time: '08:00',
      dismissed: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'r2',
      ownerId: 'u1',
      projectId: '',
      title: 'Upcoming reminder',
      notes: '',
      date: '2026-12-25',
      time: '09:30',
      dismissed: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
  assert.deepEqual(
    sortReminders(reminders).map((r) => r.id),
    ['r2', 'r1']
  );
  assert.equal(isOverdueTask(sampleTasks[2], '2026-12-25'), true);
  assert.equal(isOverdueTask(sampleTasks[1], '2026-12-25'), false);
});

test('validation helpers enforce safe IDs, dates, initials, and participant caps', () => {
  assert.equal(isValidId('proj_123-abc'), true);
  assert.equal(isValidId('proj$bad'), false);
  assert.equal(isValidDate('2026-12-25'), true);
  assert.equal(isValidDate('25/12/2026'), false);
  assert.equal(deriveInitials('Elena Vance'), 'EV');
  assert.equal(deriveInitials('Maya'), 'MA');
  assert.equal(sanitizeParticipants('a, b, c, d, e, f, g, h, i, j').length, 8);
});

test('avatar validation rejects non-images and oversized files and sanitizes keys', () => {
  assert.equal(validateAvatarFile({ type: 'image/png', size: 1024 }), null);
  assert.ok(validateAvatarFile({ type: 'application/pdf', size: 1024 }));
  assert.ok(validateAvatarFile({ type: 'image/jpeg', size: 6 * 1024 * 1024 }));
  assert.equal(getAvatarStorageKey('user/123$'), 'orbit_avatar_photo_v1_user123');
});
