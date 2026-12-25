import { Project, Reminder, ScheduleEvent, Task, TaskFilterState } from '../types/workspace';

export interface ProjectStats {
  total: number;
  completed: number;
  pending: number;
  progress: number; // 0-100
}

export interface WeekDay {
  isoDate: string; // YYYY-MM-DD
  dayNumber: number;
  weekdayShort: string; // Mon, Tue, ...
  weekdayLong: string;
  isToday: boolean;
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const WEEKDAY_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;
const MONTH_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;
const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseIsoDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(isoDate: string, days: number): string {
  const d = parseIsoDate(isoDate);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

export function getTodayIso(now: Date = new Date()): string {
  return toIsoDate(now);
}

export function buildWeekStrip(anchorIsoDate: string, todayIsoDate: string): WeekDay[] {
  // Center the 7-day strip around the anchor date (3 before, anchor, 3 after)
  const days: WeekDay[] = [];
  for (let offset = -3; offset <= 3; offset += 1) {
    const iso = addDays(anchorIsoDate, offset);
    const parsed = parseIsoDate(iso);
    days.push({
      isoDate: iso,
      dayNumber: parsed.getDate(),
      weekdayShort: WEEKDAY_SHORT[parsed.getDay()],
      weekdayLong: WEEKDAY_LONG[parsed.getDay()],
      isToday: iso === todayIsoDate,
    });
  }
  return days;
}

export function formatLongDate(isoDate: string): string {
  const d = parseIsoDate(isoDate);
  return `${MONTH_LONG[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function formatShortDate(isoDate: string, todayIsoDate: string): string {
  if (isoDate === todayIsoDate) return 'Today';
  if (isoDate === addDays(todayIsoDate, 1)) return 'Tomorrow';
  if (isoDate === addDays(todayIsoDate, -1)) return 'Yesterday';
  const d = parseIsoDate(isoDate);
  return `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`;
}

export function formatTime12h(time24: string): string {
  const [hourStr, minuteStr] = time24.split(':');
  const hourNum = Number(hourStr);
  const minute = minuteStr || '00';
  if (Number.isNaN(hourNum)) return time24;
  const suffix = hourNum >= 12 ? 'PM' : 'AM';
  const hour12 = hourNum % 12 === 0 ? 12 : hourNum % 12;
  return `${hour12}:${minute} ${suffix}`;
}

export function computeProjectStats(projectId: string, tasks: Task[]): ProjectStats {
  const scoped = tasks.filter((task) => task.projectId === projectId);
  const total = scoped.length;
  const completed = scoped.filter((task) => task.completed).length;
  const pending = total - completed;
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, pending, progress };
}

export function computeWorkspaceCompletion(tasks: Task[]): ProjectStats {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const pending = total - completed;
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, pending, progress };
}

const PRIORITY_WEIGHT: Record<Task['priority'], number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function filterProjects(projects: Project[], searchQuery: string, tasks: Task[]): Project[] {
  const q = searchQuery.trim().toLowerCase();
  if (!q) return projects;
  return projects.filter((project) => {
    if (
      project.name.toLowerCase().includes(q) ||
      project.description.toLowerCase().includes(q)
    ) {
      return true;
    }
    return tasks.some(
      (task) =>
        task.projectId === project.id &&
        (task.title.toLowerCase().includes(q) || task.description.toLowerCase().includes(q))
    );
  });
}

export function filterAndSortTasks(
  tasks: Task[],
  searchQuery: string,
  filters: TaskFilterState,
  onlyDate?: string
): Task[] {
  const q = searchQuery.trim().toLowerCase();
  return tasks
    .filter((task) => {
      if (onlyDate && task.dueDate !== onlyDate) return false;
      if (filters.status === 'active' && task.completed) return false;
      if (filters.status === 'completed' && !task.completed) return false;
      if (filters.priority !== 'all' && task.priority !== filters.priority) return false;
      if (filters.projectId !== 'all' && task.projectId !== filters.projectId) return false;
      if (q) {
        return (
          task.title.toLowerCase().includes(q) ||
          task.description.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      // Uncompleted first
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      // Earlier due date first
      if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      // Higher priority first
      const pDiff = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      if (pDiff !== 0) return pDiff;
      return a.title.localeCompare(b.title);
    });
}

export function getEventsForDate(events: ScheduleEvent[], isoDate: string): ScheduleEvent[] {
  return events
    .filter((event) => event.date === isoDate)
    .sort((a, b) => {
      const startDiff = a.startTime.localeCompare(b.startTime);
      if (startDiff !== 0) return startDiff;
      return a.title.localeCompare(b.title);
    });
}

export function sortReminders(reminders: Reminder[]): Reminder[] {
  return [...reminders].sort((a, b) => {
    if (a.dismissed !== b.dismissed) return a.dismissed ? 1 : -1;
    const dateDiff = a.date.localeCompare(b.date);
    if (dateDiff !== 0) return dateDiff;
    const timeDiff = a.time.localeCompare(b.time);
    if (timeDiff !== 0) return timeDiff;
    return a.title.localeCompare(b.title);
  });
}

export function getDayLabelHeading(selectedDate: string, todayIsoDate: string): string {
  if (selectedDate === todayIsoDate) return 'Today';
  if (selectedDate === addDays(todayIsoDate, 1)) return 'Tomorrow';
  if (selectedDate === addDays(todayIsoDate, -1)) return 'Yesterday';
  const parsed = parseIsoDate(selectedDate);
  return WEEKDAY_LONG[parsed.getDay()];
}

export function countActiveReminders(reminders: Reminder[]): number {
  return reminders.filter((r) => !r.dismissed).length;
}

export function isOverdueTask(task: Task, todayIsoDate: string): boolean {
  return !task.completed && task.dueDate < todayIsoDate;
}

export function projectNameById(projects: Project[], projectId: string): string {
  const found = projects.find((project) => project.id === projectId);
  return found ? found.name : 'General';
}
