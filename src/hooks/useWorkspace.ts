import { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { buildSeedWorkspace } from '../data/seedData';
import { auth, googleProvider, testConnection } from '../lib/firebase';
import {
  createEventDoc,
  createProjectDoc,
  createReminderDoc,
  createTaskDoc,
  deleteEventDoc,
  deleteProjectCascade,
  deleteReminderDoc,
  deleteTaskDoc,
  importStarterWorkspace,
  saveUserProfile,
  subscribeToWorkspace,
  toggleEventDoc,
  toggleReminderDoc,
  toggleTaskDoc,
  updateEventDoc,
  updateProjectDoc,
  updateTaskDoc,
} from '../lib/workspaceService';
import type {
  AvatarTone,
  Project,
  ProjectIcon,
  ProjectTheme,
  Reminder,
  ScheduleEvent,
  Task,
  TaskPriority,
  UserProfile,
  WorkspaceData,
} from '../types/workspace';
import {
  clearStoredAvatar,
  loadStoredAvatar,
  processAvatarFile,
  saveStoredAvatar,
} from '../utils/avatarStorage';
import {
  clampString,
  deriveInitials,
  FIELD_LIMITS,
  generateSafeId,
} from '../utils/validation';

const LOCAL_STORAGE_KEY = 'orbit_workspace_v1';
const LEGACY_STORAGE_KEY = 'kova_workspace_v1';

function loadLocalWorkspace(): WorkspaceData {
  try {
    const raw =
      window.localStorage.getItem(LOCAL_STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return buildSeedWorkspace();
    const parsed = JSON.parse(raw) as Partial<WorkspaceData>;
    if (
      parsed &&
      Array.isArray(parsed.projects) &&
      Array.isArray(parsed.tasks) &&
      Array.isArray(parsed.events) &&
      Array.isArray(parsed.reminders) &&
      parsed.profile
    ) {
      return parsed as WorkspaceData;
    }
  } catch {
    // Fallback to seed workspace when storage is unavailable or corrupted
  }
  return buildSeedWorkspace();
}

export function useWorkspace() {
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [cloudProfileExists, setCloudProfileExists] = useState(false);

  const [localData, setLocalData] = useState<WorkspaceData>(() => loadLocalWorkspace());
  const [cloudProfile, setCloudProfile] = useState<UserProfile | null>(null);
  const [cloudProjects, setCloudProjects] = useState<Project[]>([]);
  const [cloudTasks, setCloudTasks] = useState<Task[]>([]);
  const [cloudEvents, setCloudEvents] = useState<ScheduleEvent[]>([]);
  const [cloudReminders, setCloudReminders] = useState<Reminder[]>([]);
  const [cloudLoaded, setCloudLoaded] = useState(false);
  const [customAvatarUrl, setCustomAvatarUrl] = useState<string | null>(() =>
    loadStoredAvatar('local-guest')
  );

  const isCloudMode = Boolean(authUser);
  const activeAvatarUid = isCloudMode && authUser ? authUser.uid : 'local-guest';

  useEffect(() => {
    setCustomAvatarUrl(loadStoredAvatar(activeAvatarUid));
  }, [activeAvatarUid]);

  // Startup connectivity probe
  useEffect(() => {
    void testConnection();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      setSyncError(null);
      if (!user) {
        setCloudLoaded(false);
        setCloudProfile(null);
        setCloudProfileExists(false);
        setCloudProjects([]);
        setCloudTasks([]);
        setCloudEvents([]);
        setCloudReminders([]);
      }
    });
    return unsubscribe;
  }, []);

  // Persist guest workspace locally
  useEffect(() => {
    if (isCloudMode) return;
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(localData));
    } catch {
      // Ignore storage quota errors
    }
  }, [localData, isCloudMode]);

  // Subscribe to Firestore when signed in
  useEffect(() => {
    if (!authReady || !authUser) return;
    const uid = authUser.uid;
    let settledCount = 0;
    const markSettled = () => {
      settledCount += 1;
      if (settledCount >= 4) setCloudLoaded(true);
    };

    const unsub = subscribeToWorkspace(uid, {
      onProfile: (profile) => {
        if (profile) {
          setCloudProfile(profile);
          setCloudProfileExists(true);
        } else {
          const fallbackName = authUser.displayName?.split(' ')[0] || 'Workspace';
          setCloudProfile({
            uid,
            displayName: fallbackName,
            initials: deriveInitials(authUser.displayName || fallbackName),
            avatarTone: 'charcoal',
          });
          setCloudProfileExists(false);
        }
      },
      onProjects: (items) => {
        setCloudProjects(items);
        markSettled();
      },
      onTasks: (items) => {
        setCloudTasks(items);
        markSettled();
      },
      onEvents: (items) => {
        setCloudEvents(items);
        markSettled();
      },
      onReminders: (items) => {
        setCloudReminders(items);
        markSettled();
      },
      onError: (msg) => {
        setSyncError(msg);
      },
    });

    return unsub;
  }, [authReady, authUser]);

  const workspace: WorkspaceData = isCloudMode
    ? {
        profile: cloudProfile ?? {
          uid: authUser!.uid,
          displayName: authUser!.displayName?.split(' ')[0] || 'Workspace',
          initials: deriveInitials(authUser!.displayName || 'Workspace'),
          avatarTone: 'charcoal',
        },
        projects: cloudProjects,
        tasks: cloudTasks,
        events: cloudEvents,
        reminders: cloudReminders,
      }
    : localData;

  const handleSignIn = useCallback(async () => {
    setAuthBusy(true);
    setSyncError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in was canceled.';
      setSyncError(msg);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    setSyncError(null);
    try {
      await signOut(auth);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Could not sign out.';
      setSyncError(msg);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleImportStarter = useCallback(async () => {
    if (!authUser) return;
    setSyncError(null);
    try {
      const seed = buildSeedWorkspace(
        authUser.uid,
        workspace.profile.displayName || authUser.displayName?.split(' ')[0] || 'Elena'
      );
      await importStarterWorkspace(authUser.uid, seed);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to import starter workspace.';
      setSyncError(msg);
    }
  }, [authUser, workspace.profile.displayName]);

  const updateProfile = useCallback(
    async (patch: { displayName: string; avatarTone: AvatarTone }) => {
      const cleanName = clampString(patch.displayName, FIELD_LIMITS.displayNameMax);
      if (!cleanName) return;
      const initials = deriveInitials(cleanName);
      if (isCloudMode && authUser) {
        try {
          await saveUserProfile(
            authUser.uid,
            { displayName: cleanName, initials, avatarTone: patch.avatarTone },
            !cloudProfileExists
          );
          setCloudProfileExists(true);
        } catch (error) {
          setSyncError(error instanceof Error ? error.message : 'Failed to update profile.');
        }
        return;
      }
      setLocalData((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          displayName: cleanName,
          initials,
          avatarTone: patch.avatarTone,
          updatedAt: new Date().toISOString(),
        },
      }));
    },
    [isCloudMode, authUser, cloudProfileExists]
  );

  const createProject = useCallback(
    async (input: {
      name: string;
      description: string;
      icon: ProjectIcon;
      theme: ProjectTheme;
    }): Promise<string> => {
      const id = generateSafeId('proj');
      const now = new Date().toISOString();
      if (isCloudMode && authUser) {
        await createProjectDoc(authUser.uid, { id, ...input });
        return id;
      }
      setLocalData((prev) => ({
        ...prev,
        projects: [
          {
            id,
            ownerId: prev.profile.uid,
            name: clampString(input.name, FIELD_LIMITS.projectNameMax),
            description: clampString(input.description, FIELD_LIMITS.projectDescriptionMax),
            icon: input.icon,
            theme: input.theme,
            createdAt: now,
            updatedAt: now,
          },
          ...prev.projects,
        ],
      }));
      return id;
    },
    [isCloudMode, authUser]
  );

  const updateProject = useCallback(
    async (
      projectId: string,
      input: {
        name: string;
        description: string;
        icon: ProjectIcon;
        theme: ProjectTheme;
      }
    ) => {
      if (isCloudMode && authUser) {
        await updateProjectDoc(authUser.uid, projectId, input);
        return;
      }
      const now = new Date().toISOString();
      setLocalData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                name: clampString(input.name, FIELD_LIMITS.projectNameMax),
                description: clampString(input.description, FIELD_LIMITS.projectDescriptionMax),
                icon: input.icon,
                theme: input.theme,
                updatedAt: now,
              }
            : p
        ),
      }));
    },
    [isCloudMode, authUser]
  );

  const deleteProject = useCallback(
    async (projectId: string) => {
      if (isCloudMode && authUser) {
        await deleteProjectCascade(
          authUser.uid,
          projectId,
          cloudTasks,
          cloudEvents,
          cloudReminders
        );
        return;
      }
      setLocalData((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== projectId),
        tasks: prev.tasks.filter((t) => t.projectId !== projectId),
        events: prev.events.map((e) =>
          e.projectId === projectId ? { ...e, projectId: '' } : e
        ),
        reminders: prev.reminders.map((r) =>
          r.projectId === projectId ? { ...r, projectId: '' } : r
        ),
      }));
    },
    [isCloudMode, authUser, cloudTasks, cloudEvents, cloudReminders]
  );

  const createTask = useCallback(
    async (input: {
      projectId: string;
      title: string;
      description: string;
      priority: TaskPriority;
      dueDate: string;
      reminderTime: string;
    }) => {
      const id = generateSafeId('task');
      const now = new Date().toISOString();
      if (isCloudMode && authUser) {
        await createTaskDoc(authUser.uid, { id, ...input, completed: false });
        return;
      }
      setLocalData((prev) => ({
        ...prev,
        tasks: [
          {
            id,
            ownerId: prev.profile.uid,
            projectId: input.projectId,
            title: clampString(input.title, FIELD_LIMITS.taskTitleMax),
            description: clampString(input.description, FIELD_LIMITS.taskDescriptionMax),
            priority: input.priority,
            dueDate: input.dueDate,
            completed: false,
            reminderTime: input.reminderTime,
            createdAt: now,
            updatedAt: now,
          },
          ...prev.tasks,
        ],
      }));
    },
    [isCloudMode, authUser]
  );

  const toggleTask = useCallback(
    async (taskId: string) => {
      const target = workspace.tasks.find((t) => t.id === taskId);
      if (!target) return;
      const nextCompleted = !target.completed;
      if (isCloudMode && authUser) {
        await toggleTaskDoc(authUser.uid, taskId, nextCompleted);
        return;
      }
      setLocalData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? { ...t, completed: nextCompleted, updatedAt: new Date().toISOString() }
            : t
        ),
      }));
    },
    [workspace.tasks, isCloudMode, authUser]
  );

  const updateTask = useCallback(
    async (
      taskId: string,
      patch: Pick<
        Task,
        'projectId' | 'title' | 'description' | 'priority' | 'dueDate' | 'completed' | 'reminderTime'
      >
    ) => {
      if (isCloudMode && authUser) {
        await updateTaskDoc(authUser.uid, taskId, patch);
        return;
      }
      setLocalData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t
        ),
      }));
    },
    [isCloudMode, authUser]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      if (isCloudMode && authUser) {
        await deleteTaskDoc(authUser.uid, taskId);
        return;
      }
      setLocalData((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
      }));
    },
    [isCloudMode, authUser]
  );

  const createEvent = useCallback(
    async (input: {
      projectId: string;
      title: string;
      description: string;
      date: string;
      startTime: string;
      endTime: string;
      featured: boolean;
      participants: string[];
    }) => {
      const id = generateSafeId('evt');
      const now = new Date().toISOString();
      if (isCloudMode && authUser) {
        await createEventDoc(authUser.uid, { id, ...input, completed: false });
        return;
      }
      setLocalData((prev) => ({
        ...prev,
        events: [
          ...prev.events,
          {
            id,
            ownerId: prev.profile.uid,
            ...input,
            title: clampString(input.title, FIELD_LIMITS.eventTitleMax),
            description: clampString(input.description, FIELD_LIMITS.eventDescriptionMax),
            completed: false,
            createdAt: now,
            updatedAt: now,
          },
        ],
      }));
    },
    [isCloudMode, authUser]
  );

  const toggleEvent = useCallback(
    async (eventId: string) => {
      const target = workspace.events.find((e) => e.id === eventId);
      if (!target) return;
      const nextCompleted = !target.completed;
      if (isCloudMode && authUser) {
        await toggleEventDoc(authUser.uid, eventId, nextCompleted);
        return;
      }
      setLocalData((prev) => ({
        ...prev,
        events: prev.events.map((e) =>
          e.id === eventId
            ? { ...e, completed: nextCompleted, updatedAt: new Date().toISOString() }
            : e
        ),
      }));
    },
    [workspace.events, isCloudMode, authUser]
  );

  const updateEvent = useCallback(
    async (
      eventId: string,
      patch: Pick<
        ScheduleEvent,
        | 'projectId'
        | 'title'
        | 'description'
        | 'date'
        | 'startTime'
        | 'endTime'
        | 'featured'
        | 'completed'
        | 'participants'
      >
    ) => {
      if (isCloudMode && authUser) {
        await updateEventDoc(authUser.uid, eventId, patch);
        return;
      }
      setLocalData((prev) => ({
        ...prev,
        events: prev.events.map((e) =>
          e.id === eventId ? { ...e, ...patch, updatedAt: new Date().toISOString() } : e
        ),
      }));
    },
    [isCloudMode, authUser]
  );

  const deleteEvent = useCallback(
    async (eventId: string) => {
      if (isCloudMode && authUser) {
        await deleteEventDoc(authUser.uid, eventId);
        return;
      }
      setLocalData((prev) => ({
        ...prev,
        events: prev.events.filter((e) => e.id !== eventId),
      }));
    },
    [isCloudMode, authUser]
  );

  const createReminder = useCallback(
    async (input: {
      projectId: string;
      title: string;
      notes: string;
      date: string;
      time: string;
    }) => {
      const id = generateSafeId('rem');
      const now = new Date().toISOString();
      if (isCloudMode && authUser) {
        await createReminderDoc(authUser.uid, { id, ...input, dismissed: false });
        return;
      }
      setLocalData((prev) => ({
        ...prev,
        reminders: [
          ...prev.reminders,
          {
            id,
            ownerId: prev.profile.uid,
            ...input,
            title: clampString(input.title, FIELD_LIMITS.reminderTitleMax),
            notes: clampString(input.notes, FIELD_LIMITS.reminderNotesMax),
            dismissed: false,
            createdAt: now,
            updatedAt: now,
          },
        ],
      }));
    },
    [isCloudMode, authUser]
  );

  const toggleReminder = useCallback(
    async (reminderId: string) => {
      const target = workspace.reminders.find((r) => r.id === reminderId);
      if (!target) return;
      const nextDismissed = !target.dismissed;
      if (isCloudMode && authUser) {
        await toggleReminderDoc(authUser.uid, reminderId, nextDismissed);
        return;
      }
      setLocalData((prev) => ({
        ...prev,
        reminders: prev.reminders.map((r) =>
          r.id === reminderId
            ? { ...r, dismissed: nextDismissed, updatedAt: new Date().toISOString() }
            : r
        ),
      }));
    },
    [workspace.reminders, isCloudMode, authUser]
  );

  const deleteReminder = useCallback(
    async (reminderId: string) => {
      if (isCloudMode && authUser) {
        await deleteReminderDoc(authUser.uid, reminderId);
        return;
      }
      setLocalData((prev) => ({
        ...prev,
        reminders: prev.reminders.filter((r) => r.id !== reminderId),
      }));
    },
    [isCloudMode, authUser]
  );

  const resetLocalDemo = useCallback(() => {
    if (isCloudMode) return;
    setLocalData(buildSeedWorkspace());
  }, [isCloudMode]);

  const uploadAvatar = useCallback(
    async (file: File) => {
      const processed = await processAvatarFile(file);
      const saved = saveStoredAvatar(activeAvatarUid, processed);
      if (!saved) {
        throw new Error('Could not save profile photo in browser storage.');
      }
      setCustomAvatarUrl(processed);
    },
    [activeAvatarUid]
  );

  const removeAvatar = useCallback(() => {
    clearStoredAvatar(activeAvatarUid);
    setCustomAvatarUrl(null);
  }, [activeAvatarUid]);

  const avatarPhotoUrl = customAvatarUrl || authUser?.photoURL || null;

  return {
    authReady,
    authUser,
    authBusy,
    isCloudMode,
    cloudLoaded,
    syncError,
    clearSyncError: () => setSyncError(null),
    workspace,
    avatarPhotoUrl,
    hasCustomAvatar: Boolean(customAvatarUrl),
    uploadAvatar,
    removeAvatar,
    signIn: handleSignIn,
    signOut: handleSignOut,
    importStarter: handleImportStarter,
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
  };
}
