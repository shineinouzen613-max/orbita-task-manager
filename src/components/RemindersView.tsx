import { Bell, Check, RotateCcw, Trash2 } from 'lucide-react';
import type { Project, Reminder, Task } from '../types/workspace';
import {
  formatShortDate,
  formatTime12h,
  isOverdueTask,
  projectNameById,
  sortReminders,
} from '../utils/workspaceLogic';

interface RemindersViewProps {
  projects: Project[];
  reminders: Reminder[];
  tasks: Task[];
  todayIso: string;
  onCreateReminder: () => void;
  onToggleReminder: (reminderId: string) => void;
  onDeleteReminder: (reminderId: string) => void;
  onToggleTask: (taskId: string) => void;
}

export function RemindersView({
  projects,
  reminders,
  tasks,
  todayIso,
  onCreateReminder,
  onToggleReminder,
  onDeleteReminder,
  onToggleTask,
}: RemindersViewProps) {
  const ordered = sortReminders(reminders);
  const active = ordered.filter((r) => !r.dismissed);
  const dismissed = ordered.filter((r) => r.dismissed);
  const overdueTasks = tasks.filter((t) => isOverdueTask(t, todayIso));

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      <header className="bg-white rounded-[28px] p-5 sm:p-7 shadow-[0_18px_45px_-28px_rgba(25,35,55,0.20)]">
        <h1 className="text-[24px] sm:text-[30px] font-bold tracking-tight text-[#1C1C1E]">
          Reminders
        </h1>
        <p className="text-xs sm:text-sm text-[#666B73] mt-1 tabular-nums">
          {active.length} upcoming · {overdueTasks.length} overdue tasks
        </p>
      </header>

      {/* Overdue Tasks Alert List */}
      {overdueTasks.length > 0 && (
        <section aria-label="Overdue tasks">
          <h2 className="text-[18px] font-bold text-[#1C1C1E] px-1 mb-3">
            Needs attention
          </h2>
          <div className="flex flex-col gap-2.5">
            {overdueTasks.map((task) => (
              <div
                key={task.id}
                className="bg-white rounded-[22px] px-5 py-4 shadow-[0_14px_30px_-24px_rgba(25,35,55,0.2)] flex items-center gap-3.5"
              >
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  aria-label={`Complete overdue task ${task.title}`}
                  className="min-w-[40px] min-h-[40px] -ml-1.5 inline-flex items-center justify-center cursor-pointer"
                >
                  <span className="w-6 h-6 rounded-[8px] border-[1.8px] border-[#B91C1C] bg-white inline-flex items-center justify-center" />
                </button>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-semibold text-[#1C1C1E] truncate">
                    {task.title}
                  </p>
                  <p className="text-xs text-[#666B73] mt-0.5 tabular-nums">
                    {projectNameById(projects, task.projectId)} ·{' '}
                    <span className="text-[#B91C1C] font-semibold">
                      Due {formatShortDate(task.dueDate, todayIso)}
                    </span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Active Reminders */}
      <section aria-label="Upcoming reminders">
        <h2 className="text-[18px] font-bold text-[#1C1C1E] px-1 mb-3">Upcoming</h2>
        {active.length === 0 ? (
          <div className="bg-white rounded-[24px] p-8 text-center shadow-[0_14px_34px_-24px_rgba(25,35,55,0.2)]">
            <p className="text-base font-semibold text-[#1C1C1E]">No active reminders</p>
            <p className="text-sm text-[#666B73] mt-1">
              Tap the + button below to add a reminder.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
            {active.map((reminder) => (
              <article
                key={reminder.id}
                className="bg-white rounded-[26px] p-5 shadow-[0_14px_34px_-24px_rgba(25,35,55,0.22)] flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <span className="w-10 h-10 rounded-2xl bg-[#292929] text-white inline-flex items-center justify-center shrink-0">
                    <Bell className="w-[18px] h-[18px]" strokeWidth={2} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[15px] font-bold text-[#1C1C1E] leading-snug">
                      {reminder.title}
                    </h3>
                    {reminder.notes && (
                      <p className="text-[13px] text-[#666B73] mt-1 leading-relaxed line-clamp-2">
                        {reminder.notes}
                      </p>
                    )}
                    <p className="text-xs text-[#8C929C] mt-2 tabular-nums">
                      {formatShortDate(reminder.date, todayIso)} · {formatTime12h(reminder.time)}
                      {reminder.projectId
                        ? ` · ${projectNameById(projects, reminder.projectId)}`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EFF3F8]">
                  <button
                    type="button"
                    onClick={() => onDeleteReminder(reminder.id)}
                    aria-label={`Delete reminder ${reminder.title}`}
                    className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#8C929C] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleReminder(reminder.id)}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full bg-[#F2F5FA] hover:bg-[#292929] hover:text-white text-[#1C1C1E] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                    <span>Mark done</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Dismissed Reminders */}
      {dismissed.length > 0 && (
        <section aria-label="Completed reminders">
          <h2 className="text-[16px] font-bold text-[#666B73] px-1 mb-3">Completed</h2>
          <div className="bg-white/75 rounded-[24px] divide-y divide-[#EFF3F8] overflow-hidden">
            {dismissed.map((reminder) => (
              <div
                key={reminder.id}
                className="px-5 py-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#8C929C] line-through truncate">
                    {reminder.title}
                  </p>
                  <p className="text-xs text-[#A0A6B1] tabular-nums">
                    {formatShortDate(reminder.date, todayIso)} · {formatTime12h(reminder.time)}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleReminder(reminder.id)}
                    aria-label={`Restore reminder ${reminder.title}`}
                    className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#666B73] hover:text-[#1C1C1E] hover:bg-[#F2F5FA] cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteReminder(reminder.id)}
                    aria-label={`Delete reminder ${reminder.title}`}
                    className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#8C929C] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
