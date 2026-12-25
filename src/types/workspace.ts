export type ProjectIcon =
  | 'gamepad'
  | 'pie'
  | 'layers'
  | 'compass'
  | 'code'
  | 'palette'
  | 'briefcase'
  | 'target';

export type ProjectTheme = 'dark' | 'light' | 'ice';

export type TaskPriority = 'low' | 'medium' | 'high';

export type AvatarTone = 'charcoal' | 'slate' | 'sage' | 'amber' | 'rose';

export type AppView = 'dashboard' | 'schedule' | 'tasks' | 'reminders' | 'profile' | 'project';

export interface UserProfile {
  uid: string;
  displayName: string;
  initials: string;
  avatarTone: AvatarTone;
  updatedAt?: string;
}

export interface Project {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  icon: ProjectIcon;
  theme: ProjectTheme;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  ownerId: string;
  projectId: string;
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
  reminderTime: string; // '' or HH:mm
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleEvent {
  id: string;
  ownerId: string;
  projectId: string; // '' or project id
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  featured: boolean;
  completed: boolean;
  participants: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  ownerId: string;
  projectId: string; // '' or project id
  title: string;
  notes: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  dismissed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TaskFilterState {
  status: 'all' | 'active' | 'completed';
  priority: 'all' | TaskPriority;
  projectId: 'all' | string;
}

export interface WorkspaceData {
  profile: UserProfile;
  projects: Project[];
  tasks: Task[];
  events: ScheduleEvent[];
  reminders: Reminder[];
}

export type QuickCreateTab = 'task' | 'project' | 'event' | 'reminder';
