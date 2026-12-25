import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { Camera, Cloud, Download, LogIn, LogOut, RotateCcw, Trash2, Upload } from 'lucide-react';
import type { AvatarTone, Project, Reminder, ScheduleEvent, Task, UserProfile } from '../types/workspace';
import { FIELD_LIMITS } from '../utils/validation';
import { computeWorkspaceCompletion } from '../utils/workspaceLogic';
import { AvatarBadge, WaveMeshBackdrop } from './Icons';

interface ProfileViewProps {
  profile: UserProfile;
  authUser: User | null;
  authBusy: boolean;
  isCloudMode: boolean;
  avatarPhotoUrl: string | null;
  hasCustomAvatar: boolean;
  projects: Project[];
  tasks: Task[];
  events: ScheduleEvent[];
  reminders: Reminder[];
  onSaveProfile: (patch: { displayName: string; avatarTone: AvatarTone }) => Promise<void>;
  onUploadAvatar: (file: File) => Promise<void>;
  onRemoveAvatar: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onImportStarter: () => Promise<void>;
  onResetDemo: () => void;
}

const TONE_OPTIONS: { value: AvatarTone; label: string; swatch: string }[] = [
  { value: 'charcoal', label: 'Charcoal', swatch: 'bg-[#292929]' },
  { value: 'slate', label: 'Slate', swatch: 'bg-[#475569]' },
  { value: 'sage', label: 'Sage', swatch: 'bg-[#3D5A50]' },
  { value: 'amber', label: 'Amber', swatch: 'bg-[#8A5A2B]' },
  { value: 'rose', label: 'Rose', swatch: 'bg-[#7A4452]' },
];

export function ProfileView({
  profile,
  authUser,
  authBusy,
  isCloudMode,
  avatarPhotoUrl,
  hasCustomAvatar,
  projects,
  tasks,
  events,
  reminders,
  onSaveProfile,
  onUploadAvatar,
  onRemoveAvatar,
  onSignIn,
  onSignOut,
  onImportStarter,
  onResetDemo,
}: ProfileViewProps) {
  const [name, setName] = useState(profile.displayName);
  const [tone, setTone] = useState<AvatarTone>(profile.avatarTone);
  const [savedNotice, setSavedNotice] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarSaved, setAvatarSaved] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setName(profile.displayName);
    setTone(profile.avatarTone);
  }, [profile.displayName, profile.avatarTone]);

  const stats = computeWorkspaceCompletion(tasks);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onSaveProfile({ displayName: name.trim(), avatarTone: tone });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handlePickFile = () => {
    setAvatarError(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError(null);
    setAvatarBusy(true);
    try {
      await onUploadAvatar(file);
      setAvatarSaved(true);
      window.setTimeout(() => setAvatarSaved(false), 2200);
    } catch (error) {
      setAvatarError(error instanceof Error ? error.message : 'Unable to upload photo.');
    } finally {
      setAvatarBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        aria-label="Upload profile photo file"
        onChange={(e) => void handleFileChange(e)}
        className="hidden"
      />

      {/* Dark Charcoal Profile Summary Banner */}
      <section className="relative overflow-hidden rounded-[32px] bg-[#292929] text-white p-7 sm:p-9 shadow-[0_22px_48px_-24px_rgba(0,0,0,0.58)]">
        <WaveMeshBackdrop variant="header" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="relative shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={handlePickFile}
              disabled={avatarBusy}
              aria-label="Upload profile photo"
              className="group relative rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer disabled:opacity-60"
            >
              <AvatarBadge
                initials={profile.initials}
                tone={tone}
                photoUrl={avatarPhotoUrl}
                alt={profile.displayName}
                size="lg"
                ringClass="ring-2 ring-white/30"
              />
              <span className="absolute inset-0 rounded-full bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Camera className="w-5 h-5 text-white" />
              </span>
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-white text-[#292929] shadow-md inline-flex items-center justify-center"
              >
                <Camera className="w-3.5 h-3.5" strokeWidth={2.2} />
              </span>
            </button>
          </div>

          <div className="flex-1 min-w-0">
            <h1 className="text-[26px] sm:text-[30px] font-bold tracking-tight truncate">
              {profile.displayName}
            </h1>
            <p className="text-sm text-white/75 mt-1">
              {isCloudMode
                ? `Synced to cloud${authUser?.email ? ` · ${authUser.email}` : ''}`
                : 'Local workspace preview · Sign in to sync across devices'}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 mt-3.5">
              <button
                type="button"
                onClick={handlePickFile}
                disabled={avatarBusy}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full bg-white text-[#292929] text-xs font-semibold hover:bg-[#E5EAF2] transition-colors cursor-pointer disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5" strokeWidth={2.2} />
                <span>{avatarBusy ? 'Uploading...' : avatarPhotoUrl ? 'Change photo' : 'Upload photo'}</span>
              </button>
              {hasCustomAvatar && (
                <button
                  type="button"
                  onClick={onRemoveAvatar}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full bg-white/12 text-white text-xs font-semibold hover:bg-white/22 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
              {avatarSaved && (
                <span className="text-xs font-semibold text-white/85">Photo saved on this device</span>
              )}
            </div>
            {avatarError && (
              <p role="alert" className="text-xs font-medium text-[#FCA5A5] mt-2">
                {avatarError}
              </p>
            )}
          </div>
        </div>

        <div className="relative z-10 mt-7 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-white/15 tabular-nums">
          <div>
            <p className="text-xs text-white/65">Projects</p>
            <p className="text-2xl font-bold mt-1">{projects.length}</p>
          </div>
          <div>
            <p className="text-xs text-white/65">Tasks done</p>
            <p className="text-2xl font-bold mt-1">
              {stats.completed}/{stats.total}
            </p>
          </div>
          <div>
            <p className="text-xs text-white/65">Events</p>
            <p className="text-2xl font-bold mt-1">{events.length}</p>
          </div>
          <div>
            <p className="text-xs text-white/65">Reminders</p>
            <p className="text-2xl font-bold mt-1">
              {reminders.filter((r) => !r.dismissed).length}
            </p>
          </div>
        </div>
      </section>

      {/* Edit Personalization Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-[28px] p-6 sm:p-8 shadow-[0_16px_38px_-26px_rgba(25,35,55,0.2)] flex flex-col gap-5"
      >
        <div>
          <h2 className="text-[19px] font-bold text-[#1C1C1E]">Personalize workspace</h2>
          <p className="text-sm text-[#666B73] mt-1">
            Update the name shown in your Orbit Task Manager greeting and fallback initials badge.
          </p>
        </div>

        <div>
          <label htmlFor="profile-name" className="block text-xs font-semibold text-[#666B73] mb-1.5">
            Display name
          </label>
          <input
            id="profile-name"
            type="text"
            required
            maxLength={FIELD_LIMITS.displayNameMax}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-h-[46px] px-4 rounded-2xl bg-[#F4F7FC] text-sm text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#292929]"
          />
        </div>

        <div>
          <span className="block text-xs font-semibold text-[#666B73] mb-2">
            Initials badge tone
          </span>
          <div className="flex flex-wrap gap-2.5">
            {TONE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTone(opt.value)}
                aria-label={`Select ${opt.label} avatar tone`}
                aria-pressed={tone === opt.value}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  tone === opt.value
                    ? 'bg-[#292929] text-white'
                    : 'bg-[#F4F7FC] text-[#1C1C1E] hover:bg-[#E5EAF2]'
                }`}
              >
                <span className={`w-3.5 h-3.5 rounded-full ${opt.swatch} ring-1 ring-white/50`} />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="min-h-[44px] px-6 rounded-full bg-[#292929] text-white text-sm font-semibold hover:bg-[#1a1a1a] transition-colors cursor-pointer"
          >
            Save changes
          </button>
          {savedNotice && (
            <span className="text-xs font-semibold text-[#3D5A50]">Saved</span>
          )}
        </div>
      </form>

      {/* Cloud Sync & Account Card */}
      <section className="bg-white rounded-[28px] p-6 sm:p-8 shadow-[0_16px_38px_-26px_rgba(25,35,55,0.2)] flex flex-col gap-5">
        <div className="flex items-start gap-3.5">
          <span className="w-11 h-11 rounded-2xl bg-[#F2F5FA] text-[#292929] inline-flex items-center justify-center shrink-0">
            <Cloud className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-[19px] font-bold text-[#1C1C1E]">Cloud sync</h2>
            <p className="text-sm text-[#666B73] mt-1 leading-relaxed">
              {isCloudMode
                ? 'Your projects, tasks, schedule events, and reminders are saved securely to your private cloud account. Uploaded profile photos stay stored locally on this device.'
                : 'You are currently using local browser storage. Sign in with Google to save and sync your workspace everywhere.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isCloudMode ? (
            <>
              {projects.length === 0 && tasks.length === 0 && (
                <button
                  type="button"
                  onClick={() => void onImportStarter()}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-[#292929] text-white text-sm font-semibold hover:bg-[#1a1a1a] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Import starter workspace</span>
                </button>
              )}
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void onSignOut()}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-[#F2F5FA] text-[#1C1C1E] text-sm font-semibold hover:bg-[#E5EAF2] transition-colors cursor-pointer disabled:opacity-60"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void onSignIn()}
                className="inline-flex items-center gap-2 min-h-[44px] px-6 rounded-full bg-[#292929] text-white text-sm font-semibold hover:bg-[#1a1a1a] transition-colors cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                <span>{authBusy ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>
              <button
                type="button"
                onClick={onResetDemo}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-[#F2F5FA] text-[#1C1C1E] text-sm font-semibold hover:bg-[#E5EAF2] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset sample data</span>
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
