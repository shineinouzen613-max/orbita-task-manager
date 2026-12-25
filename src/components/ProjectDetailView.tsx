import { ArrowLeft, Check, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Project, Task, TaskPriority } from '../types/workspace';
import {
  computeProjectStats,
  filterAndSortTasks,
  formatShortDate,
  isOverdueTask,
} from '../utils/workspaceLogic';
import { ProjectIconGlyph, WaveMeshBackdrop } from './Icons';

interface ProjectDetailViewProps {
  project: Project;
  tasks: Task[];
  todayIso: string;
  onBack: () => void;
  onEditProject: (project: Project) => void;
  onDeleteProject: (projectId: string) => void;
  onCreateTask: (projectId: string) => void;
  onToggleTask: (taskId: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
}

const PRIORITY_STYLE: Record<TaskPriority, { dot: string; label: string }> = {
  high: { dot: 'bg-[#292929]', label: 'High' },
  medium: { dot: 'bg-[#D97706]', label: 'Medium' },
  low: { dot: 'bg-[#9CA3AF]', label: 'Low' },
};

export function ProjectDetailView({
  project,
  tasks,
  todayIso,
  onBack,
  onEditProject,
  onDeleteProject,
  onCreateTask,
  onToggleTask,
  onEditTask,
  onDeleteTask,
}: ProjectDetailViewProps) {
  const stats = computeProjectStats(project.id, tasks);
  const projectTasks = filterAndSortTasks(tasks, '', {
    status: 'all',
    priority: 'all',
    projectId: project.id,
  });

  const isDark = project.theme === 'dark';
  const isIce = project.theme === 'ice';

  return (
    <div className="flex flex-col gap-6">
      {/* Project Hero */}
      <section
        className={`relative overflow-hidden rounded-[32px] p-6 sm:p-9 ${
          isDark
            ? 'bg-[#292929] text-white shadow-[0_22px_48px_-24px_rgba(0,0,0,0.6)]'
            : isIce
              ? 'bg-[#DCEBFF] text-[#142B47] border border-[#B7D3FA] shadow-[0_22px_48px_-26px_rgba(37,99,235,0.32)]'
              : 'bg-white text-[#1C1C1E] shadow-[0_22px_48px_-26px_rgba(25,35,55,0.22)]'
        }`}
      >
        {isDark && <WaveMeshBackdrop variant="header" />}
        <div className="relative z-10 flex flex-col gap-6">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBack}
              className={`inline-flex items-center gap-2 min-h-[40px] px-4 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                isDark
                  ? 'bg-white/10 hover:bg-white/20 text-white'
                  : isIce
                    ? 'bg-[#CBE0FC] hover:bg-[#BBD5FA] text-[#142B47]'
                    : 'bg-[#F2F5FA] hover:bg-[#E5EAF2] text-[#1C1C1E]'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onEditProject(project)}
                aria-label={`Edit project ${project.name}`}
                className={`inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-white/10 hover:bg-white/20 text-white'
                    : isIce
                      ? 'bg-[#CBE0FC] hover:bg-[#BBD5FA] text-[#142B47]'
                      : 'bg-[#F2F5FA] hover:bg-[#E5EAF2] text-[#1C1C1E]'
                }`}
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteProject(project.id)}
                aria-label={`Delete project ${project.name}`}
                className={`inline-flex items-center justify-center w-10 h-10 rounded-full transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-white/10 hover:bg-[#DC2626] text-white'
                    : isIce
                      ? 'bg-[#CBE0FC] hover:bg-[#DC2626] hover:text-white text-[#142B47]'
                      : 'bg-[#F2F5FA] hover:bg-[#DC2626] hover:text-white text-[#1C1C1E]'
                }`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="flex items-start gap-4 min-w-0">
              <span
                className={`w-14 h-14 rounded-2xl inline-flex items-center justify-center shrink-0 ${
                  isDark
                    ? 'bg-white text-[#292929]'
                    : isIce
                      ? 'bg-[#1E4E8C] text-white'
                      : 'bg-[#292929] text-white'
                }`}
              >
                <ProjectIconGlyph icon={project.icon} className="w-7 h-7" />
              </span>
              <div className="min-w-0">
                <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight leading-tight">
                  {project.name}
                </h1>
                <p
                  className={`text-sm mt-1.5 max-w-xl leading-relaxed ${
                    isDark
                      ? 'text-white/75'
                      : isIce
                        ? 'text-[#3B5F8A]'
                        : 'text-[#666B73]'
                  }`}
                >
                  {project.description || 'Track deliverables and keep this project moving smoothly.'}
                </p>
              </div>
            </div>

            <div className="sm:w-[240px] shrink-0">
              <div
                className={`flex items-baseline justify-between text-xs font-medium tabular-nums mb-2 ${
                  isDark
                    ? 'text-white/80'
                    : isIce
                      ? 'text-[#3B5F8A]'
                      : 'text-[#666B73]'
                }`}
              >
                <span>
                  {stats.completed} of {stats.total} completed
                </span>
                <span
                  className={`text-base font-bold ${
                    isDark ? 'text-white' : isIce ? 'text-[#142B47]' : 'text-[#1C1C1E]'
                  }`}
                >
                  {stats.progress}%
                </span>
              </div>
              <div
                className={`h-2 rounded-full overflow-hidden ${
                  isDark ? 'bg-white/15' : isIce ? 'bg-[#BDD7FA]' : 'bg-[#E5EAF2]'
                }`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isDark ? 'bg-white' : isIce ? 'bg-[#1E4E8C]' : 'bg-[#292929]'
                  }`}
                  style={{ width: `${stats.progress}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Project Tasks */}
      <section aria-label="Project tasks">
        <div className="flex items-center justify-between px-1 mb-4">
          <h2 className="text-[20px] font-bold text-[#1C1C1E]">Tasks</h2>
          <button
            type="button"
            onClick={() => onCreateTask(project.id)}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-full bg-[#292929] text-white text-sm font-semibold hover:bg-[#1a1a1a] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add task</span>
          </button>
        </div>

        {projectTasks.length === 0 ? (
          <div className="bg-white rounded-[28px] p-10 text-center shadow-[0_14px_34px_-24px_rgba(25,35,55,0.2)]">
            <p className="text-base font-semibold text-[#1C1C1E]">No tasks in this project yet</p>
            <p className="text-sm text-[#666B73] mt-1">
              Break {project.name} down into focused, actionable steps.
            </p>
            <button
              type="button"
              onClick={() => onCreateTask(project.id)}
              className="mt-5 inline-flex items-center gap-1.5 min-h-[42px] px-5 rounded-full bg-[#292929] text-white text-sm font-semibold hover:bg-[#1a1a1a] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add first task</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {projectTasks.map((task) => {
              const priorityMeta = PRIORITY_STYLE[task.priority];
              const overdue = isOverdueTask(task, todayIso);
              return (
                <div
                  key={task.id}
                  className="bg-white rounded-[22px] px-5 py-4 shadow-[0_14px_32px_-26px_rgba(25,35,55,0.22)] flex items-center gap-3.5"
                >
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={
                      task.completed
                        ? `Mark "${task.title}" incomplete`
                        : `Mark "${task.title}" complete`
                    }
                    aria-pressed={task.completed}
                    className="min-w-[40px] min-h-[40px] -ml-1.5 inline-flex items-center justify-center shrink-0 cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292929]"
                  >
                    <span
                      className={`w-6 h-6 rounded-[8px] inline-flex items-center justify-center transition-colors ${
                        task.completed
                          ? 'bg-[#292929] text-white'
                          : 'border-[1.8px] border-[#292929]/70 bg-white'
                      }`}
                    >
                      {task.completed && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onEditTask(task)}
                    className="flex-1 min-w-0 text-left cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292929]"
                  >
                    <p
                      className={`text-[15px] font-semibold truncate ${
                        task.completed ? 'line-through text-[#8C929C]' : 'text-[#1C1C1E]'
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p className="text-[13px] text-[#8C929C] truncate mt-0.5">
                        {task.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-[#666B73]">
                      <span className={`tabular-nums ${overdue ? 'text-[#B91C1C] font-semibold' : ''}`}>
                        {overdue ? 'Overdue' : formatShortDate(task.dueDate, todayIso)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${priorityMeta.dot}`} />
                        <span>{priorityMeta.label}</span>
                      </span>
                      {task.reminderTime && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">Reminder {task.reminderTime}</span>
                        </>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditTask(task)}
                      aria-label={`Edit task ${task.title}`}
                      className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#8C929C] hover:text-[#1C1C1E] hover:bg-[#F2F5FA] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete task ${task.title}`}
                      className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#8C929C] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
