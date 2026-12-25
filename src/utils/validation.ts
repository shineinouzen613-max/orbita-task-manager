// Limits synced verbatim with firebase-blueprint.json and firestore.rules
export const FIELD_LIMITS = {
  idMax: 128,
  displayNameMax: 60,
  initialsMax: 3,
  projectNameMax: 80,
  projectDescriptionMax: 240,
  taskTitleMax: 120,
  taskDescriptionMax: 400,
  eventTitleMax: 100,
  eventDescriptionMax: 280,
  participantsMax: 8,
  participantInitialsMax: 4,
  reminderTitleMax: 120,
  reminderNotesMax: 280,
} as const;

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_PATTERN = /^\d{2}:\d{2}$/;

export function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function isValidId(id: string): boolean {
  return id.length >= 1 && id.length <= FIELD_LIMITS.idMax && ID_PATTERN.test(id);
}

export function isValidDate(date: string): boolean {
  return DATE_PATTERN.test(date);
}

export function isValidTime(time: string): boolean {
  return TIME_PATTERN.test(time);
}

export function sanitizeParticipants(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim().toUpperCase().slice(0, FIELD_LIMITS.participantInitialsMax))
    .filter((item) => item.length > 0)
    .slice(0, FIELD_LIMITS.participantsMax);
}

export function deriveInitials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase().slice(0, FIELD_LIMITS.initialsMax);
}

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'item';
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 12);
  return `${cleanPrefix}-${Date.now().toString(36)}-${rand}`.slice(0, FIELD_LIMITS.idMax);
}
