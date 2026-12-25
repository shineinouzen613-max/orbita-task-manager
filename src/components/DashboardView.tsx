import { useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Project,
  ScheduleEvent,
  Task,
  TaskFilterState,
  TaskPriority,
  UserProfile,
} from '../types/workspace';
import {
  computeProjectStats,
  filterAndSortTasks,
  filterProjects,
  formatShortDate,
  isOverdueTask,
  projectNameById,
} from '../utils/workspaceLogic';
import { AvatarBadge, ProjectIconGlyph, WaveMeshBackdrop } from './Icons';
import { ScheduleTimelinePanel } from './ScheduleView';

interface DashboardViewProps {
  profile: UserProfile;
  photoUrl?: string | null;
  projects: Project[];
  tasks: Task[];
  events: ScheduleEvent[];
  todayIso: string;
  selectedDate: string;
  searchQuery: string;
  filters: TaskFilterState;
  onSearchChange: (q: string) => void;
  onFiltersChange: (next: TaskFilterState) => void;
  onSelectDate: (isoDate: string) => void;
  onOpenProject: (projectId: string) => void;
  onEditProject: (project: Project) => void;
  onDeleteProject: (projectId: string) => void;
  onCreateProject: () => void;
  onCreateTask: (projectId?: string) => void;
  onToggleTask: (taskId: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleEvent: (eventId: string) => void;
  onEditEvent?: (event: ScheduleEvent) => void;
  onCreateEvent: (defaultDate: string) => void;
  onViewAllTasks: () => void;
  onOpenSchedule: () => void;
  onOpenProfile: () => void;
}

const PRIORITY_STYLE: Record<TaskPriority, { dot: string; label: string }> = {
  high: { dot: 'bg-[#292929]', label: 'High' },
  medium: { dot: 'bg-[#D97706]', label: 'Medium' },
  low: { dot: 'bg-[#9CA3AF]', label: 'Low' },
};

export function DashboardView({
  profile,
  photoUrl,
  projects,
  tasks,
  events,
  todayIso,
  selectedDate,
  searchQuery,
  filters,
  onSearchChange,
  onFiltersChange,
  onSelectDate,
  onOpenProject,
  onEditProject,
  onDeleteProject,
  onCreateProject,
  onCreateTask,
  onToggleTask,
  onEditTask,
  onDeleteTask,
  onToggleEvent,
  onEditEvent,
  onCreateEvent,
  onViewAllTasks,
  onOpenSchedule,
  onOpenProfile,
}: DashboardViewProps) {
  const [filterOpen, setFilterOpen] = useState(false);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const visibleProjects = filterProjects(projects, searchQuery, tasks);
  const activeFilterCount =
    (filters.status !== 'all' ? 1 : 0) +
    (filters.priority !== 'all' ? 1 : 0) +
    (filters.projectId !== 'all' ? 1 : 0);
  const hasActiveFilter = searchQuery.trim().length > 0 || activeFilterCount > 0;

  const scrollProjects = (delta: number) => {
    carouselRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  // Show today's tasks by default; when searching/filtering, show all matching tasks
  const displayedTasks = filterAndSortTasks(
    tasks,
    searchQuery,
    filters,
    hasActiveFilter ? undefined : todayIso
  );

  // Fallback gracefully if today has zero tasks and user has tasks overall
  const showingTodayFallback = !hasActiveFilter && displayedTasks.length === 0 && tasks.length > 0;
  const finalTaskRows = showingTodayFallback
    ? filterAndSortTasks(tasks, '', filters).slice(0, 4)
    : displayedTasks.slice(0, 6);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_390px] gap-5 sm:gap-6 items-start">
      {/* Main Dashboard Column */}
      <div className="flex flex-col gap-5 sm:gap-6 min-w-0">
        {/* Compact Charcoal Header Card with Greeting, Avatar & Docked Search */}
        <section className="relative overflow-hidden rounded-[28px] bg-[#292929] px-4 sm:px-6 py-4 sm:py-5 text-white shadow-[0_18px_40px_-24px_rgba(0,0,0,0.55)]">
          <WaveMeshBackdrop variant="header" />
          <div className="relative z-10 flex items-center justify-between gap-3">
            <p className="text-[17px] sm:text-[20px] font-bold tracking-tight text-white truncate">
              Hey, {profile.displayName}!
            </p>

            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Open profile and cloud sync"
              className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer shrink-0 transition-transform hover:scale-[1.03]"
            >
              <AvatarBadge
                initials={profile.initials}
                tone={profile.avatarTone}
                photoUrl={photoUrl}
                alt={`${profile.displayName} profile`}
                size="sm"
                ringClass="ring-2 ring-white/30"
              />
            </button>
          </div>

          {/* Docked White Search Bar & Quick Filter Toggle */}
          <div className="relative z-20 mt-3.5">
            <div className="relative flex items-center gap-2 bg-white rounded-[20px] p-1.5 shadow-[0_14px_32px_-16px_rgba(0,0,0,0.45)]">
              <div className="flex items-center gap-2.5 flex-1 min-w-0 pl-3">
                <Search className="w-[18px] h-[18px] text-[#9CA3AF] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search projects or tasks..."
                  aria-label="Search projects or tasks"
                  className="w-full min-h-[40px] bg-transparent text-sm text-[#1C1C1E] placeholder:text-[#9CA3AF] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search"
                    className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[#8C929C] hover:bg-[#F2F5FA] hover:text-[#1C1C1E] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setFilterOpen((prev) => !prev)}
                aria-label="Toggle quick filters"
                aria-expanded={filterOpen}
                className={`relative w-[44px] h-[44px] rounded-[14px] inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292929] ${
                  filterOpen
                    ? 'bg-[#1C1C1E] text-white ring-2 ring-[#292929]/25'
                    : activeFilterCount > 0
                      ? 'bg-[#1C1C1E] text-white'
                      : 'bg-[#292929] text-white hover:bg-[#1a1a1a]'
                }`}
              >
                <SlidersHorizontal className="w-[18px] h-[18px]" strokeWidth={2} />
                {activeFilterCount > 0 && (
                  <span
                    aria-label={`${activeFilterCount} active filters`}
                    className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold tabular-nums inline-flex items-center justify-center ring-2 ring-white"
                  >
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {/* Inline Quick Filter Popover */}
            {filterOpen && (
              <div className="mt-3 p-4 sm:p-5 rounded-[22px] bg-white text-[#1C1C1E] grid grid-cols-1 sm:grid-cols-3 gap-4 animate-panel-in shadow-[0_16px_36px_-18px_rgba(0,0,0,0.35)]">
                <div>
                  <label
                    htmlFor="dash-filter-status"
                    className="block text-xs font-semibold text-[#666B73] mb-1.5"
                  >
                    Status
                  </label>
                  <select
                    id="dash-filter-status"
                    value={filters.status}
                    onChange={(e) =>
                      onFiltersChange({
                        ...filters,
                        status: e.target.value as TaskFilterState['status'],
                      })
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#F4F7FC] text-sm text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#292929]"
                  >
                    <option value="all">All tasks</option>
                    <option value="active">Active only</option>
                    <option value="completed">Completed only</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="dash-filter-priority"
                    className="block text-xs font-semibold text-[#666B73] mb-1.5"
                  >
                    Priority
                  </label>
                  <select
                    id="dash-filter-priority"
                    value={filters.priority}
                    onChange={(e) =>
                      onFiltersChange({
                        ...filters,
                        priority: e.target.value as TaskFilterState['priority'],
                      })
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#F4F7FC] text-sm text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#292929]"
                  >
                    <option value="all">All priorities</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="dash-filter-project"
                    className="block text-xs font-semibold text-[#666B73] mb-1.5"
                  >
                    Project
                  </label>
                  <select
                    id="dash-filter-project"
                    value={filters.projectId}
                    onChange={(e) =>
                      onFiltersChange({ ...filters, projectId: e.target.value })
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#F4F7FC] text-sm text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#292929]"
                  >
                    <option value="all">All projects</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                {hasActiveFilter && (
                  <div className="sm:col-span-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        onSearchChange('');
                        onFiltersChange({ status: 'all', priority: 'all', projectId: 'all' });
                      }}
                      className="text-xs font-semibold text-[#1C1C1E] hover:text-[#666B73] underline underline-offset-4 cursor-pointer"
                    >
                      Reset filters
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Projects Horizontal Cards Section */}
        <section aria-label="Projects">
          <div className="flex items-center justify-between gap-3 px-1 mb-3">
            <div className="flex items-baseline gap-2">
              <h2 className="text-[18px] sm:text-[20px] font-bold tracking-tight text-[#1C1C1E]">
                Projects
              </h2>
              <span className="text-xs font-medium text-[#8C929C] tabular-nums">
                {visibleProjects.length} total
              </span>
            </div>
            <div className="flex items-center gap-3 sm:gap-4">
              {visibleProjects.length > 2 && (
                <div className="hidden sm:flex items-center gap-1 mr-1">
                  <button
                    type="button"
                    onClick={() => scrollProjects(-260)}
                    aria-label="Scroll projects left"
                    className="w-8 h-8 rounded-full bg-white/80 hover:bg-white text-[#1C1C1E] inline-flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollProjects(260)}
                    aria-label="Scroll projects right"
                    className="w-8 h-8 rounded-full bg-white/80 hover:bg-white text-[#1C1C1E] inline-flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={onCreateProject}
                className="text-xs sm:text-sm font-semibold text-[#666B73] hover:text-[#1C1C1E] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2.4} />
                <span>New</span>
              </button>
              <button
                type="button"
                onClick={onViewAllTasks}
                className="text-xs sm:text-sm font-semibold text-[#1C1C1E] hover:text-[#666B73] transition-colors cursor-pointer whitespace-nowrap"
              >
                All Projects
              </button>
            </div>
          </div>

          {visibleProjects.length === 0 ? (
            <div className="bg-white rounded-[24px] p-6 text-center shadow-[0_14px_34px_-24px_rgba(25,35,55,0.2)]">
              <p className="text-base font-semibold text-[#1C1C1E]">
                {searchQuery ? 'No matching projects' : 'No projects yet'}
              </p>
              <p className="text-sm text-[#666B73] mt-1">
                {searchQuery
                  ? 'Try another search term or clear your active filter.'
                  : 'Create your first project to organize tasks and milestones.'}
              </p>
              <button
                type="button"
                onClick={onCreateProject}
                className="mt-4 inline-flex items-center gap-1.5 min-h-[42px] px-5 rounded-full bg-[#292929] text-white text-sm font-semibold hover:bg-[#1a1a1a] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create project</span>
              </button>
            </div>
          ) : (
            <div
              ref={carouselRef}
              className="flex gap-3 overflow-x-auto no-scrollbar pb-1.5 -mx-1 px-1 pr-6 snap-x snap-mandatory scroll-smooth"
            >
              {visibleProjects.map((project, idx) => {
                const stats = computeProjectStats(project.id, tasks);
                const isDark =
                  project.theme === 'dark' ||
                  (idx === 0 && project.theme !== 'ice' && project.theme !== 'light');
                const isIce = !isDark && project.theme === 'ice';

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
                    className={`group relative overflow-hidden snap-start shrink-0 w-[calc(100vw-84px)] max-w-[306px] sm:w-[292px] rounded-[24px] p-4 flex flex-col gap-3 transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292929] ${
                      isDark
                        ? 'bg-[#292929] text-white shadow-[0_18px_36px_-22px_rgba(0,0,0,0.58)]'
                        : isIce
                          ? 'bg-[#DCEBFF] text-[#142B47] border border-[#B7D3FA] shadow-[0_14px_30px_-22px_rgba(37,99,235,0.28)]'
                          : 'bg-white text-[#1C1C1E] shadow-[0_12px_28px_-22px_rgba(25,35,55,0.20)]'
                    }`}
                  >
                    {isDark && <WaveMeshBackdrop variant="card" />}

                    {/* Single row: 40px icon + project name + edit + delete */}
                    <div className="relative z-10 flex items-center gap-2 min-w-0">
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

                      <h3 className="flex-1 min-w-0 text-[15px] font-bold tracking-tight leading-tight truncate">
                        {project.name}
                      </h3>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditProject(project);
                          }}
                          aria-label={`Edit project ${project.name}`}
                          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                            isDark
                              ? 'text-white/75 hover:text-white hover:bg-white/15'
                              : isIce
                                ? 'text-[#3B5F8A] hover:text-[#142B47] hover:bg-[#CBE0FC]'
                                : 'text-[#666B73] hover:text-[#1C1C1E] hover:bg-black/5'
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
                          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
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

                    {/* Task count, percentage & progress bar */}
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
                        className={`h-1.5 w-full rounded-full overflow-hidden ${
                          isDark
                            ? 'bg-white/15'
                            : isIce
                              ? 'bg-[#BDD7FA]'
                              : 'bg-[#DFE5EF]'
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
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Today's Tasks Section */}
        <section aria-label="Today's tasks">
          <div className="flex items-center justify-between gap-4 px-1 mb-4">
            <div className="flex items-baseline gap-2.5">
              <h2 className="text-[20px] font-bold tracking-tight text-[#1C1C1E]">
                {hasActiveFilter
                  ? 'Matching tasks'
                  : showingTodayFallback
                    ? 'Upcoming tasks'
                    : "Today's Tasks"}
              </h2>
              <span className="text-xs font-medium text-[#8C929C] tabular-nums">
                {finalTaskRows.length}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => onCreateTask()}
                className="text-xs sm:text-sm font-semibold text-[#666B73] hover:text-[#1C1C1E] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2.4} />
                <span>Add task</span>
              </button>
              <button
                type="button"
                onClick={onViewAllTasks}
                className="text-xs sm:text-sm font-semibold text-[#1C1C1E] hover:text-[#666B73] transition-colors cursor-pointer whitespace-nowrap"
              >
                View all
              </button>
            </div>
          </div>

          {finalTaskRows.length === 0 ? (
            <div className="bg-white rounded-[26px] p-8 text-center shadow-[0_14px_34px_-24px_rgba(25,35,55,0.2)]">
              <p className="text-base font-semibold text-[#1C1C1E]">All clear for today</p>
              <p className="text-sm text-[#666B73] mt-1">
                {hasActiveFilter
                  ? 'No tasks match your current search or filter settings.'
                  : 'Add a task to keep momentum on your projects.'}
              </p>
              <button
                type="button"
                onClick={() => onCreateTask()}
                className="mt-4 inline-flex items-center gap-1.5 min-h-[42px] px-5 rounded-full bg-[#292929] text-white text-sm font-semibold hover:bg-[#1a1a1a] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add task</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {finalTaskRows.map((task) => {
                const priorityMeta = PRIORITY_STYLE[task.priority];
                const overdue = isOverdueTask(task, todayIso);
                const projName = projectNameById(projects, task.projectId);

                return (
                  <div
                    key={task.id}
                    className="group bg-white rounded-[22px] px-4 sm:px-5 py-4 shadow-[0_14px_32px_-26px_rgba(25,35,55,0.22)] flex items-center gap-3.5 hover:shadow-[0_18px_36px_-24px_rgba(25,35,55,0.28)] transition-shadow duration-150"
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
                      className="min-w-[40px] min-h-[40px] -ml-1.5 inline-flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292929] rounded-xl"
                    >
                      <span
                        className={`w-6 h-6 rounded-[8px] inline-flex items-center justify-center transition-colors ${
                          task.completed
                            ? 'bg-[#292929] text-white'
                            : 'border-[1.8px] border-[#292929]/70 bg-white group-hover:border-[#292929]'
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
                        className={`text-[14px] sm:text-[15px] font-semibold leading-snug line-clamp-2 sm:truncate ${
                          task.completed ? 'line-through text-[#8C929C]' : 'text-[#1C1C1E]'
                        }`}
                      >
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="text-[12.5px] text-[#8C929C] truncate mt-0.5">
                          {task.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[12px] text-[#666B73]">
                        <span>{projName}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`tabular-nums ${overdue ? 'text-[#B91C1C] font-semibold' : ''}`}>
                          {overdue ? 'Overdue' : formatShortDate(task.dueDate, todayIso)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${priorityMeta.dot}`}
                            aria-hidden="true"
                          />
                          <span>{priorityMeta.label}</span>
                        </span>
                      </div>
                    </button>

                    <div className="flex flex-row items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        aria-label={`Edit task ${task.title}`}
                        className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#8C929C] hover:text-[#1C1C1E] hover:bg-[#F2F5FA] transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label={`Delete task ${task.title}`}
                        className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#8C929C] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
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

      {/* Desktop Companion Daily Schedule Timeline (echoing the right reference screen) */}
      <div className="hidden xl:block xl:sticky xl:top-6">
        <ScheduleTimelinePanel
          profile={profile}
          photoUrl={photoUrl}
          projects={projects}
          events={events}
          selectedDate={selectedDate}
          todayIso={todayIso}
          compact
          onSelectDate={onSelectDate}
          onToggleEvent={onToggleEvent}
          onEditEvent={onEditEvent}
          onCreateEvent={onCreateEvent}
          onExpandSchedule={onOpenSchedule}
        />
      </div>
    </div>
  );
}
