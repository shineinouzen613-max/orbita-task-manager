import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Project, Task, TaskPriority } from '../types/workspace';
import {
  computeProjectStats,
  filterAndSortTasks,
  formatShortDate,
  isOverdueTask,
  projectNameById,
} from '../utils/workspaceLogic';
import { ProjectIconGlyph, WaveMeshBackdrop } from './Icons';

interface AllTasksViewProps {
  projects: Project[];
  tasks: Task[];
  todayIso: string;
  onOpenProject: (projectId: string) => void;
  onCreateProject: () => void;
  onEditProject: (project: Project) => void;
  onDeleteProject: (projectId: string) => void;
  onToggleTask: (taskId: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
}

const PRIORITY_STYLE: Record<TaskPriority, { dot: string; label: string }> = {
  high: { dot: 'bg-[#292929]', label: 'High' },
  medium: { dot: 'bg-[#D97706]', label: 'Medium' },
  low: { dot: 'bg-[#9CA3AF]', label: 'Low' },
};

export function AllTasksView({
  projects,
  tasks,
  todayIso,
  onOpenProject,
  onCreateProject,
  onEditProject,
  onDeleteProject,
  onToggleTask,
  onEditTask,
  onDeleteTask,
}: AllTasksViewProps) {
  const allTasks = filterAndSortTasks(tasks, '', {
    status: 'all',
    priority: 'all',
    projectId: 'all',
  });

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* All Projects Compact Grid */}
      <section aria-label="All projects directory">
        <div className="flex items-center justify-between gap-3 px-1 mb-3">
          <h2 className="text-[19px] sm:text-[21px] font-bold tracking-tight text-[#1C1C1E]">
            All Projects
          </h2>
          <button
            type="button"
            onClick={onCreateProject}
            className="inline-flex items-center gap-1 min-h-[34px] px-3.5 rounded-full bg-white text-[#1C1C1E] text-xs font-semibold shadow-[0_8px_20px_-14px_rgba(25,35,55,0.28)] hover:bg-[#F4F7FC] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.4} />
            <span>Project</span>
          </button>
        </div>

        {projects.length === 0 ? (
          <div className="bg-white rounded-[24px] p-6 text-center shadow-[0_14px_34px_-24px_rgba(25,35,55,0.2)]">
            <p className="text-base font-semibold text-[#1C1C1E]">No projects created</p>
            <button
              type="button"
              onClick={onCreateProject}
              className="mt-4 inline-flex items-center gap-1.5 min-h-[42px] px-5 rounded-full bg-[#292929] text-white text-sm font-semibold hover:bg-[#1a1a1a] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create first project</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {projects.map((project) => {
              const stats = computeProjectStats(project.id, tasks);
              const isDark = project.theme === 'dark';
              const isIce = project.theme === 'ice';

              return (
                <article
                  key={project.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenProject(project.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenProject(project.id);
                    }
                  }}
                  aria-label={`Open project ${project.name}`}
                  className={`relative overflow-hidden rounded-[22px] p-4 flex flex-col gap-3 transition-transform hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292929] ${
                    isDark
                      ? 'bg-[#292929] text-white shadow-[0_18px_36px_-22px_rgba(0,0,0,0.55)]'
                      : isIce
                        ? 'bg-[#DCEBFF] text-[#142B47] border border-[#B7D3FA] shadow-[0_14px_30px_-22px_rgba(37,99,235,0.28)]'
                        : 'bg-white text-[#1C1C1E] shadow-[0_12px_28px_-22px_rgba(25,35,55,0.22)]'
                  }`}
                >
                  {isDark && <WaveMeshBackdrop variant="card" />}

                  <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 ${
                        isDark
                          ? 'bg-white text-[#292929]'
                          : isIce
                            ? 'bg-[#1E4E8C] text-white'
                            : 'bg-[#292929] text-white'
                      }`}
                    >
                      <ProjectIconGlyph icon={project.icon} className="w-[18px] h-[18px]" />
                    </span>
                    <h3 className="flex-1 min-w-0 text-[15px] font-bold truncate">{project.name}</h3>
                    <div className="flex items-center shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditProject(project);
                        }}
                        aria-label={`Edit project ${project.name}`}
                        className={`w-8 h-8 rounded-full inline-flex items-center justify-center cursor-pointer ${
                          isDark
                            ? 'text-white/75 hover:text-white hover:bg-white/15'
                            : isIce
                              ? 'text-[#3B5F8A] hover:text-[#142B47] hover:bg-[#CBE0FC]'
                              : 'text-[#666B73] hover:text-[#1C1C1E] hover:bg-[#F2F5FA]'
                        }`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteProject(project.id);
                        }}
                        aria-label={`Delete project ${project.name}`}
                        className={`w-8 h-8 rounded-full inline-flex items-center justify-center cursor-pointer ${
                          isDark
                            ? 'text-white/75 hover:text-white hover:bg-white/15'
                            : isIce
                              ? 'text-[#3B5F8A] hover:text-[#DC2626] hover:bg-[#FEE2E2]'
                              : 'text-[#666B73] hover:text-[#DC2626] hover:bg-[#FEF2F2]'
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="relative z-10">
                    <div
                      className={`flex items-center justify-between text-[12px] font-medium tabular-nums mb-1.5 ${
                        isDark
                          ? 'text-white/80'
                          : isIce
                            ? 'text-[#3B5F8A]'
                            : 'text-[#666B73]'
                      }`}
                    >
                      <span>
                        {stats.total} {stats.total === 1 ? 'task' : 'tasks'}
                      </span>
                      <span
                        className={
                          isDark
                            ? 'text-white font-semibold'
                            : isIce
                              ? 'text-[#142B47] font-semibold'
                              : 'text-[#1C1C1E] font-semibold'
                        }
                      >
                        {stats.progress}%
                      </span>
                    </div>
                    <div
                      className={`h-1.5 rounded-full overflow-hidden ${
                        isDark
                          ? 'bg-white/15'
                          : isIce
                            ? 'bg-[#BDD7FA]'
                            : 'bg-[#E5EAF2]'
                      }`}
                    >
                      <div
                        className={`h-full rounded-full ${
                          isDark ? 'bg-white' : isIce ? 'bg-[#1E4E8C]' : 'bg-[#292929]'
                        }`}
                        style={{ width: `${stats.progress}%` }}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Complete Unfiltered Task List */}
      <section aria-label="Task list">
        <div className="flex items-center justify-between px-1 mb-3">
          <h2 className="text-[19px] sm:text-[21px] font-bold tracking-tight text-[#1C1C1E]">
            All Tasks
          </h2>
          <span className="text-xs font-medium text-[#8C929C] tabular-nums">
            {allTasks.length} total
          </span>
        </div>

        {allTasks.length === 0 ? (
          <div className="bg-white rounded-[28px] p-10 text-center shadow-[0_14px_34px_-24px_rgba(25,35,55,0.2)]">
            <p className="text-base font-semibold text-[#1C1C1E]">No tasks yet</p>
            <p className="text-sm text-[#666B73] mt-1">
              Tap the + button below to add your first task.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-[28px] divide-y divide-[#EFF3F8] shadow-[0_16px_38px_-26px_rgba(25,35,55,0.2)] overflow-hidden">
            {allTasks.map((task) => {
              const priorityMeta = PRIORITY_STYLE[task.priority];
              const overdue = isOverdueTask(task, todayIso);
              return (
                <div
                  key={task.id}
                  className="px-5 py-4 flex items-center gap-3.5 hover:bg-[#FAFBFD] transition-colors"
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
                    <div className="flex flex-wrap items-center gap-x-2 mt-1 text-xs text-[#666B73]">
                      <span>{projectNameById(projects, task.projectId)}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`tabular-nums ${overdue ? 'text-[#B91C1C] font-semibold' : ''}`}
                      >
                        {overdue ? 'Overdue' : formatShortDate(task.dueDate, todayIso)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${priorityMeta.dot}`} />
                        <span>{priorityMeta.label}</span>
                      </span>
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
