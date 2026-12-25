import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type {
  Project,
  ProjectIcon,
  ProjectTheme,
  QuickCreateTab,
  ScheduleEvent,
  Task,
  TaskPriority,
} from '../types/workspace';
import { FIELD_LIMITS, sanitizeParticipants } from '../utils/validation';
import { PROJECT_ICON_OPTIONS, ProjectIconGlyph } from './Icons';

export interface CreateEditModalProps {
  open: boolean;
  initialTab: QuickCreateTab;
  defaultDate: string;
  defaultProjectId?: string;
  editingProject?: Project | null;
  editingTask?: Task | null;
  editingEvent?: ScheduleEvent | null;
  projects: Project[];
  onClose: () => void;
  onSaveProject: (
    data: { name: string; description: string; icon: ProjectIcon; theme: ProjectTheme },
    existingId?: string
  ) => Promise<string | void>;
  onSaveTask: (
    data: {
      projectId: string;
      title: string;
      description: string;
      priority: TaskPriority;
      dueDate: string;
      reminderTime: string;
      completed: boolean;
    },
    existingId?: string
  ) => Promise<void>;
  onSaveEvent: (
    data: {
      projectId: string;
      title: string;
      description: string;
      date: string;
      startTime: string;
      endTime: string;
      featured: boolean;
      participants: string[];
      completed: boolean;
    },
    existingId?: string
  ) => Promise<void>;
  onSaveReminder: (data: {
    projectId: string;
    title: string;
    notes: string;
    date: string;
    time: string;
  }) => Promise<void>;
}

const CUSTOM_PROJECT_VALUE = '__custom__';

export function CreateEditModal({
  open,
  initialTab,
  defaultDate,
  defaultProjectId,
  editingProject,
  editingTask,
  editingEvent,
  projects,
  onClose,
  onSaveProject,
  onSaveTask,
  onSaveEvent,
  onSaveReminder,
}: CreateEditModalProps) {
  const isEditing = Boolean(editingProject || editingTask || editingEvent);
  const [tab, setTab] = useState<QuickCreateTab>(initialTab);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Project fields
  const [projName, setProjName] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projIcon, setProjIcon] = useState<ProjectIcon>('layers');
  const [projTheme, setProjTheme] = useState<ProjectTheme>('dark');

  // Task fields
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskProjectId, setTaskProjectId] = useState('');
  const [customTaskProject, setCustomTaskProject] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskDueDate, setTaskDueDate] = useState(defaultDate);
  const [taskReminder, setTaskReminder] = useState('');

  // Event fields
  const [evtTitle, setEvtTitle] = useState('');
  const [evtDesc, setEvtDesc] = useState('');
  const [evtProjectId, setEvtProjectId] = useState('');
  const [customEvtProject, setCustomEvtProject] = useState('');
  const [evtDate, setEvtDate] = useState(defaultDate);
  const [evtStart, setEvtStart] = useState('09:00');
  const [evtEnd, setEvtEnd] = useState('10:00');
  const [evtFeatured, setEvtFeatured] = useState(false);
  const [evtParticipants, setEvtParticipants] = useState('');

  // Reminder fields
  const [remTitle, setRemTitle] = useState('');
  const [remNotes, setRemNotes] = useState('');
  const [remProjectId, setRemProjectId] = useState('');
  const [customRemProject, setCustomRemProject] = useState('');
  const [remDate, setRemDate] = useState(defaultDate);
  const [remTime, setRemTime] = useState('10:00');

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setCustomTaskProject('');
    setCustomEvtProject('');
    setCustomRemProject('');
    if (editingProject) {
      setTab('project');
      setProjName(editingProject.name);
      setProjDesc(editingProject.description);
      setProjIcon(editingProject.icon);
      setProjTheme(editingProject.theme);
    } else if (editingTask) {
      setTab('task');
      setTaskTitle(editingTask.title);
      setTaskDesc(editingTask.description);
      setTaskProjectId(editingTask.projectId);
      setTaskPriority(editingTask.priority);
      setTaskDueDate(editingTask.dueDate);
      setTaskReminder(editingTask.reminderTime);
    } else if (editingEvent) {
      setTab('event');
      setEvtTitle(editingEvent.title);
      setEvtDesc(editingEvent.description);
      setEvtProjectId(editingEvent.projectId);
      setEvtDate(editingEvent.date);
      setEvtStart(editingEvent.startTime);
      setEvtEnd(editingEvent.endTime);
      setEvtFeatured(editingEvent.featured);
      setEvtParticipants(editingEvent.participants.join(', '));
    } else {
      setTab(initialTab);
      setProjName('');
      setProjDesc('');
      setProjIcon('layers');
      setProjTheme('dark');
      setTaskTitle('');
      setTaskDesc('');
      setTaskProjectId(defaultProjectId || projects[0]?.id || CUSTOM_PROJECT_VALUE);
      setTaskPriority('medium');
      setTaskDueDate(defaultDate);
      setTaskReminder('');
      setEvtTitle('');
      setEvtDesc('');
      setEvtProjectId(defaultProjectId || '');
      setEvtDate(defaultDate);
      setEvtStart('09:00');
      setEvtEnd('10:00');
      setEvtFeatured(false);
      setEvtParticipants('');
      setRemTitle('');
      setRemNotes('');
      setRemProjectId(defaultProjectId || '');
      setRemDate(defaultDate);
      setRemTime('10:00');
    }
  }, [open, initialTab, defaultDate, defaultProjectId, editingProject, editingTask, editingEvent, projects]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const resolveProjectId = async (selectedValue: string, customName: string): Promise<string> => {
    if (selectedValue !== CUSTOM_PROJECT_VALUE) {
      return selectedValue;
    }
    const trimmed = customName.trim();
    if (!trimmed) {
      throw new Error('Please enter a custom project name.');
    }
    const existing = projects.find((p) => p.name.trim().toLowerCase() === trimmed.toLowerCase());
    if (existing) {
      return existing.id;
    }
    const createdId = await onSaveProject({
      name: trimmed,
      description: '',
      icon: 'layers',
      theme: 'light',
    });
    if (!createdId) {
      throw new Error('Unable to create custom project.');
    }
    return createdId;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    try {
      setSubmitting(true);
      if (tab === 'project') {
        if (!projName.trim()) {
          setErrorMsg('Please enter a project name.');
          return;
        }
        await onSaveProject(
          {
            name: projName.trim(),
            description: projDesc.trim(),
            icon: projIcon,
            theme: projTheme,
          },
          editingProject?.id
        );
      } else if (tab === 'task') {
        if (!taskTitle.trim()) {
          setErrorMsg('Please enter a task title.');
          return;
        }
        if (!taskProjectId) {
          setErrorMsg('Select a project or choose Custom project.');
          return;
        }
        const resolvedProjectId = await resolveProjectId(taskProjectId, customTaskProject);
        await onSaveTask(
          {
            projectId: resolvedProjectId,
            title: taskTitle.trim(),
            description: taskDesc.trim(),
            priority: taskPriority,
            dueDate: taskDueDate,
            reminderTime: taskReminder,
            completed: editingTask?.completed ?? false,
          },
          editingTask?.id
        );
      } else if (tab === 'event') {
        if (!evtTitle.trim()) {
          setErrorMsg('Please enter an event title.');
          return;
        }
        if (evtEnd <= evtStart) {
          setErrorMsg('End time must be after start time.');
          return;
        }
        const resolvedProjectId = await resolveProjectId(evtProjectId, customEvtProject);
        await onSaveEvent(
          {
            projectId: resolvedProjectId,
            title: evtTitle.trim(),
            description: evtDesc.trim(),
            date: evtDate,
            startTime: evtStart,
            endTime: evtEnd,
            featured: evtFeatured,
            participants: sanitizeParticipants(evtParticipants),
            completed: editingEvent?.completed ?? false,
          },
          editingEvent?.id
        );
      } else {
        if (!remTitle.trim()) {
          setErrorMsg('Please enter a reminder title.');
          return;
        }
        const resolvedProjectId = await resolveProjectId(remProjectId, customRemProject);
        await onSaveReminder({
          projectId: resolvedProjectId,
          title: remTitle.trim(),
          notes: remNotes.trim(),
          date: remDate,
          time: remTime,
        });
      }
      onClose();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Unable to save changes.');
    } finally {
      setSubmitting(false);
    }
  };

  const modalTitle = editingProject
    ? 'Edit project'
    : editingTask
      ? 'Edit task'
      : editingEvent
        ? 'Edit event'
        : `New ${tab}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#1C1C1E]/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={modalTitle}
    >
      <div
        className="w-full sm:max-w-[520px] bg-white rounded-t-[32px] sm:rounded-[32px] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.35)] max-h-[90vh] flex flex-col overflow-hidden animate-panel-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Header */}
        <div className="shrink-0 px-6 sm:px-7 pt-6 sm:pt-7 pb-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-bold text-[#1C1C1E] capitalize">{modalTitle}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="w-10 h-10 rounded-full inline-flex items-center justify-center bg-[#F2F5FA] text-[#666B73] hover:text-[#1C1C1E] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Segmented Type Selector (when creating) */}
          {!isEditing && (
            <div
              className="grid grid-cols-4 gap-1 p-1 bg-[#F2F5FA] rounded-2xl mt-4"
              role="tablist"
              aria-label="Item type"
            >
              {(['task', 'project', 'event', 'reminder'] as QuickCreateTab[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={tab === item}
                  onClick={() => {
                    setTab(item);
                    setErrorMsg('');
                  }}
                  className={`py-2.5 rounded-xl text-xs font-semibold capitalize transition-colors cursor-pointer ${
                    tab === item
                      ? 'bg-[#292929] text-white'
                      : 'text-[#666B73] hover:text-[#1C1C1E]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto px-6 sm:px-7 pb-4 flex flex-col gap-4">
          {tab === 'project' && (
            <>
              <div>
                <label htmlFor="proj-name" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                  Project name
                </label>
                <input
                  id="proj-name"
                  type="text"
                  maxLength={FIELD_LIMITS.projectNameMax}
                  value={projName}
                  onChange={(e) => setProjName(e.target.value)}
                  placeholder="e.g. Game Design"
                  className="w-full min-h-[44px] px-4 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#292929]"
                />
              </div>
              <div>
                <label htmlFor="proj-desc" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                  Short description
                </label>
                <textarea
                  id="proj-desc"
                  rows={2}
                  maxLength={FIELD_LIMITS.projectDescriptionMax}
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  placeholder="What are you building or shipping?"
                  className="w-full p-4 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#292929] resize-none"
                />
              </div>
              <div>
                <span className="block text-xs font-semibold text-[#666B73] mb-2">Icon</span>
                <div className="grid grid-cols-4 gap-2">
                  {PROJECT_ICON_OPTIONS.map(({ value, label }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setProjIcon(value)}
                      aria-label={`Icon ${label}`}
                      aria-pressed={projIcon === value}
                      className={`min-h-[42px] rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        projIcon === value
                          ? 'bg-[#292929] text-white'
                          : 'bg-[#F4F7FC] text-[#666B73] hover:text-[#1C1C1E]'
                      }`}
                    >
                      <ProjectIconGlyph icon={value} className="w-4 h-4" />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="block text-xs font-semibold text-[#666B73] mb-2">Card style</span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { value: 'dark', label: 'Charcoal', swatch: 'bg-[#292929] ring-1 ring-white/40' },
                      { value: 'ice', label: 'Ice blue', swatch: 'bg-[#DCEBFF] ring-1 ring-[#7AAEF4]' },
                      { value: 'light', label: 'Pure white', swatch: 'bg-white ring-1 ring-[#CBD5E1]' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setProjTheme(opt.value)}
                      aria-pressed={projTheme === opt.value}
                      className={`min-h-[40px] px-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        projTheme === opt.value
                          ? opt.value === 'ice'
                            ? 'bg-[#DCEBFF] text-[#142B47] ring-2 ring-[#1E4E8C]'
                            : 'bg-[#292929] text-white'
                          : 'bg-[#F4F7FC] text-[#666B73] hover:text-[#1C1C1E]'
                      }`}
                    >
                      <span className={`w-3 h-3 rounded-full shrink-0 ${opt.swatch}`} aria-hidden="true" />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'task' && (
            <>
              <div>
                <label htmlFor="task-title" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                  Task title
                </label>
                <input
                  id="task-title"
                  type="text"
                  maxLength={FIELD_LIMITS.taskTitleMax}
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Send prototype to client"
                  className="w-full min-h-[44px] px-4 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#292929]"
                />
              </div>
              <div>
                <label htmlFor="task-desc" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                  Description
                </label>
                <textarea
                  id="task-desc"
                  rows={2}
                  maxLength={FIELD_LIMITS.taskDescriptionMax}
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Add helpful context or checklist notes..."
                  className="w-full p-4 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#292929] resize-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="task-project" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                    Project
                  </label>
                  <select
                    id="task-project"
                    value={taskProjectId}
                    onChange={(e) => setTaskProjectId(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#292929]"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                    <option value={CUSTOM_PROJECT_VALUE}>+ Custom project...</option>
                  </select>
                  {taskProjectId === CUSTOM_PROJECT_VALUE && (
                    <input
                      id="task-custom-project"
                      type="text"
                      autoFocus
                      maxLength={FIELD_LIMITS.projectNameMax}
                      value={customTaskProject}
                      onChange={(e) => setCustomTaskProject(e.target.value)}
                      placeholder="Enter custom project name..."
                      aria-label="Custom project name"
                      className="mt-2 w-full min-h-[44px] px-4 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#292929]"
                    />
                  )}
                </div>
                <div>
                  <label htmlFor="task-priority" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                    Priority
                  </label>
                  <select
                    id="task-priority"
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                    className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#292929]"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="task-due" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                    Due date
                  </label>
                  <input
                    id="task-due"
                    type="date"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    className="w-full min-h-[44px] px-4 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#292929]"
                  />
                </div>
                <div>
                  <label htmlFor="task-rem" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                    Reminder time (optional)
                  </label>
                  <input
                    id="task-rem"
                    type="time"
                    value={taskReminder}
                    onChange={(e) => setTaskReminder(e.target.value)}
                    className="w-full min-h-[44px] px-4 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#292929]"
                  />
                </div>
              </div>
            </>
          )}

          {tab === 'event' && (
            <>
              <div>
                <label htmlFor="evt-title" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                  Event title
                </label>
                <input
                  id="evt-title"
                  type="text"
                  maxLength={FIELD_LIMITS.eventTitleMax}
                  value={evtTitle}
                  onChange={(e) => setEvtTitle(e.target.value)}
                  placeholder="e.g. Design review"
                  className="w-full min-h-[44px] px-4 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#292929]"
                />
              </div>
              <div>
                <label htmlFor="evt-desc" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                  Description
                </label>
                <textarea
                  id="evt-desc"
                  rows={2}
                  maxLength={FIELD_LIMITS.eventDescriptionMax}
                  value={evtDesc}
                  onChange={(e) => setEvtDesc(e.target.value)}
                  placeholder="Agenda or key topics..."
                  className="w-full p-4 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#292929] resize-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="evt-date" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                    Date
                  </label>
                  <input
                    id="evt-date"
                    type="date"
                    value={evtDate}
                    onChange={(e) => setEvtDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#292929]"
                  />
                </div>
                <div>
                  <label htmlFor="evt-start" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                    Start
                  </label>
                  <input
                    id="evt-start"
                    type="time"
                    value={evtStart}
                    onChange={(e) => setEvtStart(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#292929]"
                  />
                </div>
                <div>
                  <label htmlFor="evt-end" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                    End
                  </label>
                  <input
                    id="evt-end"
                    type="time"
                    value={evtEnd}
                    onChange={(e) => setEvtEnd(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#292929]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="evt-project" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                    Project (optional)
                  </label>
                  <select
                    id="evt-project"
                    value={evtProjectId}
                    onChange={(e) => setEvtProjectId(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#292929]"
                  >
                    <option value="">No project</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                    <option value={CUSTOM_PROJECT_VALUE}>+ Custom project...</option>
                  </select>
                  {evtProjectId === CUSTOM_PROJECT_VALUE && (
                    <input
                      id="evt-custom-project"
                      type="text"
                      autoFocus
                      maxLength={FIELD_LIMITS.projectNameMax}
                      value={customEvtProject}
                      onChange={(e) => setCustomEvtProject(e.target.value)}
                      placeholder="Enter custom project name..."
                      aria-label="Custom project name"
                      className="mt-2 w-full min-h-[44px] px-4 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#292929]"
                    />
                  )}
                </div>
                <div>
                  <label htmlFor="evt-participants" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                    Participants (initials)
                  </label>
                  <input
                    id="evt-participants"
                    type="text"
                    value={evtParticipants}
                    onChange={(e) => setEvtParticipants(e.target.value)}
                    placeholder="EL, MR, SK"
                    className="w-full min-h-[44px] px-4 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#292929]"
                  />
                </div>
              </div>
              <label className="inline-flex items-center gap-2.5 text-sm text-[#1C1C1E] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={evtFeatured}
                  onChange={(e) => setEvtFeatured(e.target.checked)}
                  className="w-4 h-4 accent-[#292929] rounded"
                />
                <span>Highlight as dark featured card on timeline</span>
              </label>
            </>
          )}

          {tab === 'reminder' && (
            <>
              <div>
                <label htmlFor="rem-title" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                  Reminder title
                </label>
                <input
                  id="rem-title"
                  type="text"
                  maxLength={FIELD_LIMITS.reminderTitleMax}
                  value={remTitle}
                  onChange={(e) => setRemTitle(e.target.value)}
                  placeholder="e.g. Check exported assets before standup"
                  className="w-full min-h-[44px] px-4 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#292929]"
                />
              </div>
              <div>
                <label htmlFor="rem-notes" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                  Notes
                </label>
                <textarea
                  id="rem-notes"
                  rows={2}
                  maxLength={FIELD_LIMITS.reminderNotesMax}
                  value={remNotes}
                  onChange={(e) => setRemNotes(e.target.value)}
                  placeholder="Optional details..."
                  className="w-full p-4 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#292929] resize-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rem-date" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                    Date
                  </label>
                  <input
                    id="rem-date"
                    type="date"
                    value={remDate}
                    onChange={(e) => setRemDate(e.target.value)}
                    className="w-full min-h-[44px] px-4 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#292929]"
                  />
                </div>
                <div>
                  <label htmlFor="rem-time" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                    Time
                  </label>
                  <input
                    id="rem-time"
                    type="time"
                    value={remTime}
                    onChange={(e) => setRemTime(e.target.value)}
                    className="w-full min-h-[44px] px-4 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#292929]"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="rem-project" className="block text-xs font-semibold text-[#666B73] mb-1.5">
                  Project (optional)
                </label>
                <select
                  id="rem-project"
                  value={remProjectId}
                  onChange={(e) => setRemProjectId(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#292929]"
                >
                  <option value="">No project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                  <option value={CUSTOM_PROJECT_VALUE}>+ Custom project...</option>
                </select>
                {remProjectId === CUSTOM_PROJECT_VALUE && (
                  <input
                    id="rem-custom-project"
                    type="text"
                    autoFocus
                    maxLength={FIELD_LIMITS.projectNameMax}
                    value={customRemProject}
                    onChange={(e) => setCustomRemProject(e.target.value)}
                    placeholder="Enter custom project name..."
                    aria-label="Custom project name"
                    className="mt-2 w-full min-h-[44px] px-4 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#292929]"
                  />
                )}
              </div>
            </>
          )}

          {errorMsg && (
            <p role="alert" className="text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] px-4 py-2.5 rounded-xl">
              {errorMsg}
            </p>
          )}
          </div>

          <div className="shrink-0 flex items-center justify-end gap-2.5 px-6 sm:px-7 py-4 border-t border-[#EFF3F8] bg-white pb-[max(env(safe-area-inset-bottom),16px)]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 rounded-full bg-[#F2F5FA] text-[#1C1C1E] text-sm font-semibold hover:bg-[#E5EAF2] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-6 rounded-full bg-[#292929] text-white text-sm font-semibold hover:bg-[#1a1a1a] transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Saving...' : isEditing ? 'Save changes' : `Create ${tab}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
