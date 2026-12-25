import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  Project,
  Reminder,
  ScheduleEvent,
  Task,
  UserProfile,
  WorkspaceData,
} from '../types/workspace';
import {
  clampString,
  deriveInitials,
  FIELD_LIMITS,
  isValidDate,
  isValidId,
  isValidTime,
} from '../utils/validation';
import { getTodayIso } from '../utils/workspaceLogic';
import { db, handleFirestoreError, OperationType } from './firebase';

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export function subscribeToWorkspace(
  uid: string,
  callbacks: {
    onProfile: (profile: UserProfile | null) => void;
    onProjects: (projects: Project[]) => void;
    onTasks: (tasks: Task[]) => void;
    onEvents: (events: ScheduleEvent[]) => void;
    onReminders: (reminders: Reminder[]) => void;
    onError: (message: string) => void;
  }
): Unsubscribe {
  const safeError = (err: unknown, op: OperationType, path: string) => {
    const raw = err instanceof Error ? err.message : String(err);
    callbacks.onError(raw);
    try {
      handleFirestoreError(err, op, path);
    } catch {
      // Logged in structured format; surfaced via callbacks.onError
    }
  };

  const unsubs: Unsubscribe[] = [];

  const profilePath = `users/${uid}`;
  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists()) {
          callbacks.onProfile(null);
          return;
        }
        const data = snap.data();
        callbacks.onProfile({
          uid: String(data.uid ?? uid),
          displayName: String(data.displayName ?? 'Workspace'),
          initials: String(data.initials ?? 'WS'),
          avatarTone: (data.avatarTone as UserProfile['avatarTone']) ?? 'charcoal',
          updatedAt: timestampToIso(data.updatedAt),
        });
      },
      (error) => safeError(error, OperationType.GET, profilePath)
    )
  );

  const projectsPath = `users/${uid}/projects`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'projects'), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        const items: Project[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id ?? d.id),
            ownerId: String(data.ownerId ?? uid),
            name: String(data.name ?? ''),
            description: String(data.description ?? ''),
            icon: (data.icon as Project['icon']) ?? 'layers',
            theme: (data.theme as Project['theme']) ?? 'light',
            createdAt: timestampToIso(data.createdAt),
            updatedAt: timestampToIso(data.updatedAt),
          };
        });
        callbacks.onProjects(items);
      },
      (error) => safeError(error, OperationType.LIST, projectsPath)
    )
  );

  const tasksPath = `users/${uid}/tasks`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'tasks'), where('ownerId', '==', uid), limit(200)),
      (snap) => {
        const items: Task[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id ?? d.id),
            ownerId: String(data.ownerId ?? uid),
            projectId: String(data.projectId ?? ''),
            title: String(data.title ?? ''),
            description: String(data.description ?? ''),
            priority: (data.priority as Task['priority']) ?? 'medium',
            dueDate: String(data.dueDate ?? getTodayIso()),
            completed: Boolean(data.completed),
            reminderTime: String(data.reminderTime ?? ''),
            createdAt: timestampToIso(data.createdAt),
            updatedAt: timestampToIso(data.updatedAt),
          };
        });
        callbacks.onTasks(items);
      },
      (error) => safeError(error, OperationType.LIST, tasksPath)
    )
  );

  const eventsPath = `users/${uid}/events`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'events'), where('ownerId', '==', uid), limit(150)),
      (snap) => {
        const items: ScheduleEvent[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id ?? d.id),
            ownerId: String(data.ownerId ?? uid),
            projectId: String(data.projectId ?? ''),
            title: String(data.title ?? ''),
            description: String(data.description ?? ''),
            date: String(data.date ?? getTodayIso()),
            startTime: String(data.startTime ?? '09:00'),
            endTime: String(data.endTime ?? '10:00'),
            featured: Boolean(data.featured),
            completed: Boolean(data.completed),
            participants: Array.isArray(data.participants)
              ? data.participants.map((p) => String(p).slice(0, FIELD_LIMITS.participantInitialsMax)).slice(0, FIELD_LIMITS.participantsMax)
              : [],
            createdAt: timestampToIso(data.createdAt),
            updatedAt: timestampToIso(data.updatedAt),
          };
        });
        callbacks.onEvents(items);
      },
      (error) => safeError(error, OperationType.LIST, eventsPath)
    )
  );

  const remindersPath = `users/${uid}/reminders`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'reminders'), where('ownerId', '==', uid), limit(150)),
      (snap) => {
        const items: Reminder[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id ?? d.id),
            ownerId: String(data.ownerId ?? uid),
            projectId: String(data.projectId ?? ''),
            title: String(data.title ?? ''),
            notes: String(data.notes ?? ''),
            date: String(data.date ?? getTodayIso()),
            time: String(data.time ?? '09:00'),
            dismissed: Boolean(data.dismissed),
            createdAt: timestampToIso(data.createdAt),
            updatedAt: timestampToIso(data.updatedAt),
          };
        });
        callbacks.onReminders(items);
      },
      (error) => safeError(error, OperationType.LIST, remindersPath)
    )
  );

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

export async function saveUserProfile(uid: string, profile: Omit<UserProfile, 'uid' | 'updatedAt'>, isNew: boolean): Promise<void> {
  const path = `users/${uid}`;
  const cleanName = clampString(profile.displayName, FIELD_LIMITS.displayNameMax) || 'Workspace';
  const cleanInitials = clampString(profile.initials || deriveInitials(cleanName), FIELD_LIMITS.initialsMax) || 'WS';
  try {
    if (isNew) {
      await setDoc(doc(db, 'users', uid), {
        uid,
        displayName: cleanName,
        initials: cleanInitials,
        avatarTone: profile.avatarTone,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid), {
        displayName: cleanName,
        initials: cleanInitials,
        avatarTone: profile.avatarTone,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function createProjectDoc(uid: string, project: Omit<Project, 'ownerId' | 'createdAt' | 'updatedAt'>): Promise<void> {
  const path = `users/${uid}/projects/${project.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'projects', project.id), {
      id: project.id,
      ownerId: uid,
      name: clampString(project.name, FIELD_LIMITS.projectNameMax),
      description: clampString(project.description, FIELD_LIMITS.projectDescriptionMax),
      icon: project.icon,
      theme: project.theme,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProjectDoc(uid: string, projectId: string, patch: Pick<Project, 'name' | 'description' | 'icon' | 'theme'>): Promise<void> {
  const path = `users/${uid}/projects/${projectId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'projects', projectId), {
      name: clampString(patch.name, FIELD_LIMITS.projectNameMax),
      description: clampString(patch.description, FIELD_LIMITS.projectDescriptionMax),
      icon: patch.icon,
      theme: patch.theme,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProjectCascade(uid: string, projectId: string, tasks: Task[], events: ScheduleEvent[], reminders: Reminder[]): Promise<void> {
  const path = `users/${uid}/projects/${projectId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', uid, 'projects', projectId));
    tasks
      .filter((t) => t.projectId === projectId)
      .forEach((t) => {
        batch.delete(doc(db, 'users', uid, 'tasks', t.id));
      });
    events
      .filter((e) => e.projectId === projectId)
      .forEach((e) => {
        batch.update(doc(db, 'users', uid, 'events', e.id), {
          projectId: '',
          updatedAt: serverTimestamp(),
        });
      });
    reminders
      .filter((r) => r.projectId === projectId)
      .forEach((r) => {
        batch.update(doc(db, 'users', uid, 'reminders', r.id), {
          projectId: '',
          updatedAt: serverTimestamp(),
        });
      });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createTaskDoc(uid: string, task: Omit<Task, 'ownerId' | 'createdAt' | 'updatedAt'>): Promise<void> {
  const path = `users/${uid}/tasks/${task.id}`;
  const dueDate = isValidDate(task.dueDate) ? task.dueDate : getTodayIso();
  const reminderTime = task.reminderTime && isValidTime(task.reminderTime) ? task.reminderTime : '';
  try {
    await setDoc(doc(db, 'users', uid, 'tasks', task.id), {
      id: task.id,
      ownerId: uid,
      projectId: task.projectId,
      title: clampString(task.title, FIELD_LIMITS.taskTitleMax),
      description: clampString(task.description, FIELD_LIMITS.taskDescriptionMax),
      priority: task.priority,
      dueDate,
      completed: task.completed,
      reminderTime,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleTaskDoc(uid: string, taskId: string, completed: boolean): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTaskDoc(
  uid: string,
  taskId: string,
  patch: Pick<Task, 'projectId' | 'title' | 'description' | 'priority' | 'dueDate' | 'completed' | 'reminderTime'>
): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      projectId: patch.projectId,
      title: clampString(patch.title, FIELD_LIMITS.taskTitleMax),
      description: clampString(patch.description, FIELD_LIMITS.taskDescriptionMax),
      priority: patch.priority,
      dueDate: isValidDate(patch.dueDate) ? patch.dueDate : getTodayIso(),
      completed: patch.completed,
      reminderTime: patch.reminderTime && isValidTime(patch.reminderTime) ? patch.reminderTime : '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTaskDoc(uid: string, taskId: string): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createEventDoc(uid: string, event: Omit<ScheduleEvent, 'ownerId' | 'createdAt' | 'updatedAt'>): Promise<void> {
  const path = `users/${uid}/events/${event.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'events', event.id), {
      id: event.id,
      ownerId: uid,
      projectId: isValidId(event.projectId) ? event.projectId : '',
      title: clampString(event.title, FIELD_LIMITS.eventTitleMax),
      description: clampString(event.description, FIELD_LIMITS.eventDescriptionMax),
      date: isValidDate(event.date) ? event.date : getTodayIso(),
      startTime: isValidTime(event.startTime) ? event.startTime : '09:00',
      endTime: isValidTime(event.endTime) ? event.endTime : '10:00',
      featured: event.featured,
      completed: event.completed,
      participants: event.participants.slice(0, FIELD_LIMITS.participantsMax),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleEventDoc(uid: string, eventId: string, completed: boolean): Promise<void> {
  const path = `users/${uid}/events/${eventId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'events', eventId), {
      completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateEventDoc(
  uid: string,
  eventId: string,
  patch: Pick<ScheduleEvent, 'projectId' | 'title' | 'description' | 'date' | 'startTime' | 'endTime' | 'featured' | 'completed' | 'participants'>
): Promise<void> {
  const path = `users/${uid}/events/${eventId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'events', eventId), {
      projectId: isValidId(patch.projectId) ? patch.projectId : '',
      title: clampString(patch.title, FIELD_LIMITS.eventTitleMax),
      description: clampString(patch.description, FIELD_LIMITS.eventDescriptionMax),
      date: isValidDate(patch.date) ? patch.date : getTodayIso(),
      startTime: isValidTime(patch.startTime) ? patch.startTime : '09:00',
      endTime: isValidTime(patch.endTime) ? patch.endTime : '10:00',
      featured: patch.featured,
      completed: patch.completed,
      participants: patch.participants.slice(0, FIELD_LIMITS.participantsMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEventDoc(uid: string, eventId: string): Promise<void> {
  const path = `users/${uid}/events/${eventId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'events', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createReminderDoc(uid: string, reminder: Omit<Reminder, 'ownerId' | 'createdAt' | 'updatedAt'>): Promise<void> {
  const path = `users/${uid}/reminders/${reminder.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'reminders', reminder.id), {
      id: reminder.id,
      ownerId: uid,
      projectId: isValidId(reminder.projectId) ? reminder.projectId : '',
      title: clampString(reminder.title, FIELD_LIMITS.reminderTitleMax),
      notes: clampString(reminder.notes, FIELD_LIMITS.reminderNotesMax),
      date: isValidDate(reminder.date) ? reminder.date : getTodayIso(),
      time: isValidTime(reminder.time) ? reminder.time : '09:00',
      dismissed: reminder.dismissed,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleReminderDoc(uid: string, reminderId: string, dismissed: boolean): Promise<void> {
  const path = `users/${uid}/reminders/${reminderId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'reminders', reminderId), {
      dismissed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReminderDoc(uid: string, reminderId: string): Promise<void> {
  const path = `users/${uid}/reminders/${reminderId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'reminders', reminderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function importStarterWorkspace(uid: string, data: WorkspaceData): Promise<void> {
  const path = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    // Keep starter batch compact and atomic
    data.projects.slice(0, 4).forEach((p) => {
      batch.set(doc(db, 'users', uid, 'projects', p.id), {
        id: p.id,
        ownerId: uid,
        name: clampString(p.name, FIELD_LIMITS.projectNameMax),
        description: clampString(p.description, FIELD_LIMITS.projectDescriptionMax),
        icon: p.icon,
        theme: p.theme,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    const allowedProjects = new Set(data.projects.slice(0, 4).map((p) => p.id));
    data.tasks
      .filter((t) => allowedProjects.has(t.projectId))
      .slice(0, 8)
      .forEach((t) => {
        batch.set(doc(db, 'users', uid, 'tasks', t.id), {
          id: t.id,
          ownerId: uid,
          projectId: t.projectId,
          title: clampString(t.title, FIELD_LIMITS.taskTitleMax),
          description: clampString(t.description, FIELD_LIMITS.taskDescriptionMax),
          priority: t.priority,
          dueDate: isValidDate(t.dueDate) ? t.dueDate : getTodayIso(),
          completed: t.completed,
          reminderTime: t.reminderTime && isValidTime(t.reminderTime) ? t.reminderTime : '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    data.events.slice(0, 6).forEach((e) => {
      batch.set(doc(db, 'users', uid, 'events', e.id), {
        id: e.id,
        ownerId: uid,
        projectId: allowedProjects.has(e.projectId) ? e.projectId : '',
        title: clampString(e.title, FIELD_LIMITS.eventTitleMax),
        description: clampString(e.description, FIELD_LIMITS.eventDescriptionMax),
        date: isValidDate(e.date) ? e.date : getTodayIso(),
        startTime: isValidTime(e.startTime) ? e.startTime : '09:00',
        endTime: isValidTime(e.endTime) ? e.endTime : '10:00',
        featured: e.featured,
        completed: e.completed,
        participants: e.participants.slice(0, FIELD_LIMITS.participantsMax),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    data.reminders.slice(0, 4).forEach((r) => {
      batch.set(doc(db, 'users', uid, 'reminders', r.id), {
        id: r.id,
        ownerId: uid,
        projectId: allowedProjects.has(r.projectId) ? r.projectId : '',
        title: clampString(r.title, FIELD_LIMITS.reminderTitleMax),
        notes: clampString(r.notes, FIELD_LIMITS.reminderNotesMax),
        date: isValidDate(r.date) ? r.date : getTodayIso(),
        time: isValidTime(r.time) ? r.time : '09:00',
        dismissed: r.dismissed,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
