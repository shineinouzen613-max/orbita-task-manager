import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { AllTasksView } from './components/AllTasksView';
import { CreateEditModal } from './components/CreateEditModal';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OrbitLogoMark } from './components/Icons';
import { DesktopTopDock, MobileBottomDock } from './components/NavChrome';
import { ProfileView } from './components/ProfileView';
import { ProjectDetailView } from './components/ProjectDetailView';
import { RemindersView } from './components/RemindersView';
import { ScheduleTimelinePanel } from './components/ScheduleView';
import { SplashScreen, shouldSkipSplash } from './components/SplashScreen';
import { useWorkspace } from './hooks/useWorkspace';
import type {
  AppView,
  Project,
  QuickCreateTab,
  ScheduleEvent,
  Task,
  TaskFilterState,
} from './types/workspace';
import { countActiveReminders, getTodayIso } from './utils/workspaceLogic';

const VIEW_ORDER: Record<AppView, number> = {
  dashboard: 0,
  schedule: 1,
  tasks: 2,
  project: 2.5,
  reminders: 3,
  profile: 4,
};

const FLIP_OUT_MS = 190;
const FLIP_IN_MS = 310;

type FlipPhase = 'idle' | 'out' | 'in';
type FlipDirection = 'forward' | 'backward';

function WorkspaceApp() {
  const {
    authUser,
    authBusy,
    isCloudMode,
    syncError,
    clearSyncError,
    workspace,
    avatarPhotoUrl,
    hasCustomAvatar,
    uploadAvatar,
    removeAvatar,
    signIn,
    signOut,
    importStarter,
    updateProfile,
    createProject,
    updateProject,
    deleteProject,
    createTask,
    toggleTask,
    updateTask,
    deleteTask,
    createEvent,
    toggleEvent,
    updateEvent,
    deleteEvent,
    createReminder,
    toggleReminder,
    deleteReminder,
    resetLocalDemo,
  } = useWorkspace();

  const todayIso = getTodayIso();
  const [navView, setNavView] = useState<AppView>('dashboard');
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [flipPhase, setFlipPhase] = useState<FlipPhase>('idle');
  const [flipDir, setFlipDir] = useState<FlipDirection>('forward');
  const [flipKey, setFlipKey] = useState(0);
  const flipSwapTimerRef = useRef<number | null>(null);
  const flipDoneTimerRef = useRef<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<TaskFilterState>({
    status: 'all',
    priority: 'all',
    projectId: 'all',
  });

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<QuickCreateTab>('task');
  const [modalDefaultProjectId, setModalDefaultProjectId] = useState<string | undefined>();
  const [modalDefaultDate, setModalDefaultDate] = useState<string>(todayIso);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingEvent, setEditingEvent] = useState<ScheduleEvent | null>(null);
  const [pendingDeleteProject, setPendingDeleteProject] = useState<Project | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeReminderCount = countActiveReminders(workspace.reminders);
  const pendingTaskCount = workspace.tasks.filter((t) => !t.completed).length;

  const activeProject = selectedProjectId
    ? workspace.projects.find((p) => p.id === selectedProjectId) ?? null
    : null;

  const openCreateModal = (tab: QuickCreateTab, opts?: { projectId?: string; date?: string }) => {
    setEditingProject(null);
    setEditingTask(null);
    setEditingEvent(null);
    setModalTab(tab);
    setModalDefaultProjectId(opts?.projectId);
    setModalDefaultDate(opts?.date || selectedDate || todayIso);
    setModalOpen(true);
  };

  const openEditProject = (project: Project) => {
    setEditingTask(null);
    setEditingEvent(null);
    setEditingProject(project);
    setModalTab('project');
    setModalOpen(true);
  };

  const openEditTask = (task: Task) => {
    setEditingProject(null);
    setEditingEvent(null);
    setEditingTask(task);
    setModalTab('task');
    setModalOpen(true);
  };

  const openEditEvent = (event: ScheduleEvent) => {
    setEditingProject(null);
    setEditingTask(null);
    setEditingEvent(event);
    setModalTab('event');
    setModalOpen(true);
  };

  useEffect(() => {
    return () => {
      if (flipSwapTimerRef.current !== null) window.clearTimeout(flipSwapTimerRef.current);
      if (flipDoneTimerRef.current !== null) window.clearTimeout(flipDoneTimerRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!pendingDeleteProject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPendingDeleteProject(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingDeleteProject]);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    setToastMessage(message);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  const triggerFlipTransition = useCallback(
    (nextView: AppView, nextProjectId: string | null) => {
      if (nextView === activeView && nextProjectId === selectedProjectId && navView === nextView) {
        return;
      }

      if (flipSwapTimerRef.current !== null) window.clearTimeout(flipSwapTimerRef.current);
      if (flipDoneTimerRef.current !== null) window.clearTimeout(flipDoneTimerRef.current);

      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      // Update nav dock immediately so the sliding pill capsule moves in sync with the 3D flip
      setNavView(nextView);

      if (reducedMotion) {
        setSelectedProjectId(nextProjectId);
        setActiveView(nextView);
        setFlipPhase('idle');
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }

      const direction: FlipDirection =
        VIEW_ORDER[nextView] >= VIEW_ORDER[activeView] ? 'forward' : 'backward';
      setFlipDir(direction);
      setFlipPhase('out');

      flipSwapTimerRef.current = window.setTimeout(() => {
        setSelectedProjectId(nextProjectId);
        setActiveView(nextView);
        setFlipKey((k) => k + 1);
        setFlipPhase('in');
        window.scrollTo({ top: 0, behavior: 'auto' });

        flipDoneTimerRef.current = window.setTimeout(() => {
          setFlipPhase('idle');
        }, FLIP_IN_MS);
      }, FLIP_OUT_MS);
    },
    [activeView, navView, selectedProjectId]
  );

  const handleRequestDeleteProject = (projectId: string) => {
    const target = workspace.projects.find((p) => p.id === projectId) ?? null;
    if (target) setPendingDeleteProject(target);
  };

  const confirmDeleteProject = () => {
    if (!pendingDeleteProject) return;
    const projectId = pendingDeleteProject.id;
    const projectName = pendingDeleteProject.name;
    setPendingDeleteProject(null);
    void deleteProject(projectId);
    if (selectedProjectId === projectId) {
      triggerFlipTransition('dashboard', null);
    }
    showToast(`Deleted "${projectName}"`);
  };

  const handleDeleteTask = (taskId: string) => {
    void deleteTask(taskId);
    showToast('Task deleted');
  };

  const handleDeleteEvent = (eventId: string) => {
    void deleteEvent(eventId);
    showToast('Event deleted');
  };

  const handleDeleteReminder = (reminderId: string) => {
    void deleteReminder(reminderId);
    showToast('Reminder deleted');
  };

  const handleNavigate = (view: AppView) => {
    if (view === 'tasks') {
      setSearchQuery('');
      setFilters({ status: 'all', priority: 'all', projectId: 'all' });
    }
    triggerFlipTransition(view, view === 'project' ? selectedProjectId : null);
  };

  const handleOpenProject = (projectId: string) => {
    triggerFlipTransition('project', projectId);
  };

  const openContextualCreate = () =>
    openCreateModal(
      activeView === 'schedule'
        ? 'event'
        : activeView === 'reminders'
          ? 'reminder'
          : 'task',
      { projectId: activeProject?.id }
    );

  return (
    <div className="min-h-screen bg-[#E5EAF2] text-[#1C1C1E] overflow-x-clip">
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8 py-3.5 sm:py-6 pb-36 lg:pb-10 flex flex-col gap-4 sm:gap-6">
        {/* Mobile Brand Header Strip */}
        <div className="flex lg:hidden items-center justify-between px-1">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="inline-flex items-center gap-2.5 cursor-pointer"
            aria-label="Orbit Task Manager Home"
          >
            <OrbitLogoMark className="w-8 h-8" />
            <span className="text-[16px] font-bold tracking-tight text-[#1C1C1E] whitespace-nowrap">
              Orbit Task Manager
            </span>
          </button>
        </div>

        {/* Desktop Top Navigation with Animated Frosted Glass Pill Dock */}
        <DesktopTopDock
          activeView={navView}
          onNavigate={handleNavigate}
          onOpenCreate={openContextualCreate}
          activeReminderCount={activeReminderCount}
          pendingTaskCount={pendingTaskCount}
          profileName={workspace.profile.displayName}
          profileInitials={workspace.profile.initials}
          profileTone={workspace.profile.avatarTone}
          avatarPhotoUrl={avatarPhotoUrl}
        />

        <div className="flip-stage w-full min-w-0">
          <main
            key={flipKey}
            data-flip-phase={flipPhase}
            data-flip-dir={flipDir}
            className={`flip-card w-full flex flex-col gap-5 min-w-0 ${
              flipPhase === 'out'
                ? flipDir === 'forward'
                  ? 'flip-out-forward'
                  : 'flip-out-backward'
                : flipPhase === 'in'
                  ? flipDir === 'forward'
                    ? 'flip-in-forward'
                    : 'flip-in-backward'
                  : ''
            }`}
          >
          {syncError && (
            <div
              role="alert"
              className="bg-white rounded-[20px] px-5 py-3.5 shadow-[0_12px_28px_-20px_rgba(0,0,0,0.25)] flex items-center justify-between gap-4 text-sm text-[#B91C1C]"
            >
              <span className="truncate font-medium">{syncError}</span>
              <button
                type="button"
                onClick={clearSyncError}
                aria-label="Dismiss error"
                className="p-1 rounded-full hover:bg-[#FEF2F2] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeView === 'dashboard' && (
            <DashboardView
              profile={workspace.profile}
              photoUrl={avatarPhotoUrl}
              projects={workspace.projects}
              tasks={workspace.tasks}
              events={workspace.events}
              todayIso={todayIso}
              selectedDate={selectedDate}
              searchQuery={searchQuery}
              filters={filters}
              onSearchChange={setSearchQuery}
              onFiltersChange={setFilters}
              onSelectDate={setSelectedDate}
              onOpenProject={handleOpenProject}
              onEditProject={openEditProject}
              onDeleteProject={handleRequestDeleteProject}
              onCreateProject={() => openCreateModal('project')}
              onCreateTask={(projectId) => openCreateModal('task', { projectId })}
              onToggleTask={(id) => void toggleTask(id)}
              onEditTask={openEditTask}
              onDeleteTask={handleDeleteTask}
              onToggleEvent={(id) => void toggleEvent(id)}
              onEditEvent={openEditEvent}
              onCreateEvent={(date) => openCreateModal('event', { date })}
              onViewAllTasks={() => handleNavigate('tasks')}
              onOpenSchedule={() => handleNavigate('schedule')}
              onOpenProfile={() => handleNavigate('profile')}
            />
          )}

          {activeView === 'schedule' && (
            <ScheduleTimelinePanel
              profile={workspace.profile}
              photoUrl={avatarPhotoUrl}
              projects={workspace.projects}
              events={workspace.events}
              selectedDate={selectedDate}
              todayIso={todayIso}
              onSelectDate={setSelectedDate}
              onToggleEvent={(id) => void toggleEvent(id)}
              onEditEvent={openEditEvent}
              onDeleteEvent={handleDeleteEvent}
              onCreateEvent={(date) => openCreateModal('event', { date })}
              onOpenProfile={() => handleNavigate('profile')}
            />
          )}

          {activeView === 'tasks' && (
            <AllTasksView
              projects={workspace.projects}
              tasks={workspace.tasks}
              todayIso={todayIso}
              onOpenProject={handleOpenProject}
              onCreateProject={() => openCreateModal('project')}
              onEditProject={openEditProject}
              onDeleteProject={handleRequestDeleteProject}
              onToggleTask={(id) => void toggleTask(id)}
              onEditTask={openEditTask}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {activeView === 'project' && activeProject && (
            <ProjectDetailView
              project={activeProject}
              tasks={workspace.tasks}
              todayIso={todayIso}
              onBack={() => handleNavigate('dashboard')}
              onEditProject={openEditProject}
              onDeleteProject={handleRequestDeleteProject}
              onCreateTask={(projectId) => openCreateModal('task', { projectId })}
              onToggleTask={(id) => void toggleTask(id)}
              onEditTask={openEditTask}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {activeView === 'project' && !activeProject && (
            <div className="bg-white rounded-[28px] p-10 text-center">
              <p className="text-base font-semibold text-[#1C1C1E]">Project not found</p>
              <button
                type="button"
                onClick={() => handleNavigate('dashboard')}
                className="mt-4 min-h-[42px] px-5 rounded-full bg-[#292929] text-white text-sm font-semibold cursor-pointer"
              >
                Back to dashboard
              </button>
            </div>
          )}

          {activeView === 'reminders' && (
            <RemindersView
              projects={workspace.projects}
              reminders={workspace.reminders}
              tasks={workspace.tasks}
              todayIso={todayIso}
              onCreateReminder={() => openCreateModal('reminder')}
              onToggleReminder={(id) => void toggleReminder(id)}
              onDeleteReminder={handleDeleteReminder}
              onToggleTask={(id) => void toggleTask(id)}
            />
          )}

          {activeView === 'profile' && (
            <ProfileView
              profile={workspace.profile}
              authUser={authUser}
              authBusy={authBusy}
              isCloudMode={isCloudMode}
              avatarPhotoUrl={avatarPhotoUrl}
              hasCustomAvatar={hasCustomAvatar}
              projects={workspace.projects}
              tasks={workspace.tasks}
              events={workspace.events}
              reminders={workspace.reminders}
              onSaveProfile={updateProfile}
              onUploadAvatar={uploadAvatar}
              onRemoveAvatar={removeAvatar}
              onSignIn={signIn}
              onSignOut={signOut}
              onImportStarter={importStarter}
              onResetDemo={resetLocalDemo}
            />
          )}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation with Animated Frosted Glass Pill Dock */}
      <MobileBottomDock
        activeView={navView}
        onNavigate={handleNavigate}
        onOpenCreate={openContextualCreate}
        activeReminderCount={activeReminderCount}
        pendingTaskCount={pendingTaskCount}
      />

      <CreateEditModal
        open={modalOpen}
        initialTab={modalTab}
        defaultDate={modalDefaultDate}
        defaultProjectId={modalDefaultProjectId}
        editingProject={editingProject}
        editingTask={editingTask}
        editingEvent={editingEvent}
        projects={workspace.projects}
        onClose={() => setModalOpen(false)}
        onSaveProject={async (data, existingId) => {
          if (existingId) {
            await updateProject(existingId, data);
            return existingId;
          }
          return await createProject(data);
        }}
        onSaveTask={async (data, existingId) => {
          if (existingId) {
            await updateTask(existingId, data);
          } else {
            await createTask({
              projectId: data.projectId,
              title: data.title,
              description: data.description,
              priority: data.priority,
              dueDate: data.dueDate,
              reminderTime: data.reminderTime,
            });
          }
        }}
        onSaveEvent={async (data, existingId) => {
          if (existingId) {
            await updateEvent(existingId, data);
          } else {
            await createEvent({
              projectId: data.projectId,
              title: data.title,
              description: data.description,
              date: data.date,
              startTime: data.startTime,
              endTime: data.endTime,
              featured: data.featured,
              participants: data.participants,
            });
          }
        }}
        onSaveReminder={async (data) => {
          await createReminder(data);
        }}
      />
      {/* Ephemeral Action Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 -translate-x-1/2 bottom-[92px] lg:bottom-7 z-[60] bg-[#292929] text-white text-xs sm:text-sm font-medium pl-4 pr-2.5 py-2 rounded-full shadow-[0_14px_32px_-12px_rgba(0,0,0,0.45)] flex items-center gap-2 animate-panel-in"
        >
          <span className="whitespace-nowrap">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="w-6 h-6 rounded-full inline-flex items-center justify-center text-white/70 hover:text-white hover:bg-white/15 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* In-app Confirmation Dialog for Cascading Project Deletion */}
      {pendingDeleteProject && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#1C1C1E]/45 backdrop-blur-[2px]"
          onClick={() => setPendingDeleteProject(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Delete project ${pendingDeleteProject.name}`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[400px] bg-white rounded-[28px] p-6 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.35)] animate-panel-in"
          >
            <h2 className="text-lg font-bold text-[#1C1C1E]">
              Delete &ldquo;{pendingDeleteProject.name}&rdquo;?
            </h2>
            <p className="text-sm text-[#666B73] mt-2 leading-relaxed">
              This will permanently remove this project along with its linked tasks, events, and reminders.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDeleteProject(null)}
                className="min-h-[42px] px-5 rounded-full bg-[#F2F5FA] text-[#1C1C1E] text-sm font-semibold hover:bg-[#E5EAF2] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteProject}
                className="min-h-[42px] px-5 rounded-full bg-[#DC2626] text-white text-sm font-semibold hover:bg-[#B91C1C] transition-colors cursor-pointer"
              >
                Delete project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState(() => !shouldSkipSplash());

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
  }, []);

  return (
    <ErrorBoundary>
      <WorkspaceApp />
      {showSplash && <SplashScreen onFinish={handleSplashFinish} />}
    </ErrorBoundary>
  );
}
