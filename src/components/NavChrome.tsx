import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Bell, CalendarDays, CheckSquare, Home, Plus, User } from 'lucide-react';
import type { AppView } from '../types/workspace';
import { AvatarBadge, OrbitLogoMark } from './Icons';

interface NavChromeProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenCreate: () => void;
  activeReminderCount: number;
  pendingTaskCount: number;
  profileName?: string;
  profileInitials?: string;
  profileTone?: 'charcoal' | 'slate' | 'sage' | 'amber' | 'rose';
  avatarPhotoUrl?: string | null;
}

const DOCK_ITEMS: { view: AppView; label: string; icon: typeof Home }[] = [
  { view: 'dashboard', label: 'Home', icon: Home },
  { view: 'schedule', label: 'Schedule', icon: CalendarDays },
  { view: 'tasks', label: 'Tasks', icon: CheckSquare },
  { view: 'reminders', label: 'Alerts', icon: Bell },
  { view: 'profile', label: 'Profile', icon: User },
];

interface PillMetrics {
  left: number;
  width: number;
  ready: boolean;
}

/**
 * Frosted glass floating pill dock inspired by the third navigation bar in the user's video:
 * smooth spring sliding capsule, expanding active label, tap + pointer-drag scrubbing,
 * paired with a detached circular floating action button.
 */
function AnimatedGlassPillDock({
  activeView,
  onNavigate,
  onOpenCreate,
  pendingTaskCount,
  activeReminderCount,
  compact = false,
}: {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenCreate: () => void;
  pendingTaskCount: number;
  activeReminderCount: number;
  compact?: boolean;
}) {
  const normalizedView: AppView = activeView === 'project' ? 'dashboard' : activeView;
  const trackRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const draggingRef = useRef(false);
  const didDragMoveRef = useRef(false);
  const pointerStartXRef = useRef(0);

  const [hoveredView, setHoveredView] = useState<AppView | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pill, setPill] = useState<PillMetrics>({ left: 6, width: 88, ready: false });

  const targetView = hoveredView ?? normalizedView;

  const measureActive = useCallback((view: AppView) => {
    const track = trackRef.current;
    const btn = buttonRefs.current[view];
    if (!track || !btn) return;
    const trackRect = track.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    setPill({
      left: btnRect.left - trackRect.left,
      width: btnRect.width,
      ready: true,
    });
  }, []);

  useLayoutEffect(() => {
    measureActive(targetView);
    const raf = window.requestAnimationFrame(() => measureActive(targetView));
    const timer = window.setTimeout(() => measureActive(targetView), 295);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [targetView, compact, measureActive]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const handleResize = () => measureActive(targetView);
    const ro = new ResizeObserver(handleResize);
    ro.observe(track);
    window.addEventListener('resize', handleResize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [targetView, measureActive]);

  const findViewAtClientX = (clientX: number): AppView | null => {
    let closest: AppView | null = null;
    let bestDist = Infinity;
    for (const item of DOCK_ITEMS) {
      const btn = buttonRefs.current[item.view];
      if (!btn) continue;
      const rect = btn.getBoundingClientRect();
      if (clientX >= rect.left && clientX <= rect.right) {
        return item.view;
      }
      const center = rect.left + rect.width / 2;
      const dist = Math.abs(clientX - center);
      if (dist < bestDist) {
        bestDist = dist;
        closest = item.view;
      }
    }
    return closest;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    draggingRef.current = true;
    didDragMoveRef.current = false;
    pointerStartXRef.current = e.clientX;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    if (!didDragMoveRef.current && Math.abs(e.clientX - pointerStartXRef.current) > 8) {
      didDragMoveRef.current = true;
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic events
      }
    }
    if (didDragMoveRef.current) {
      const hit = findViewAtClientX(e.clientX);
      if (hit && hit !== hoveredView) {
        setHoveredView(hit);
      }
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const wasDrag = didDragMoveRef.current;
    draggingRef.current = false;
    setIsDragging(false);

    if (wasDrag) {
      try {
        e.currentTarget.releasePointerCapture?.(e.pointerId);
      } catch {
        // Ignore release errors
      }
      const hit = findViewAtClientX(e.clientX) ?? hoveredView;
      if (hit && hit !== normalizedView) {
        onNavigate(hit);
      }
      // Reset after click phase so drag release doesn't double-trigger button click
      window.setTimeout(() => {
        didDragMoveRef.current = false;
      }, 0);
    } else {
      didDragMoveRef.current = false;
    }
    setHoveredView(null);
  };

  return (
    <div className="flex items-center gap-2.5 sm:gap-3">
      {/* Frosted glass pill container */}
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className={`glass-dock relative inline-flex items-center rounded-full touch-none select-none ${
          compact ? 'p-1.5 gap-0.5' : 'p-1.5 gap-1'
        }`}
        role="navigation"
        aria-label={compact ? 'Mobile navigation' : 'Primary navigation'}
      >
        {/* Sliding morph glass capsule indicator */}
        <span
          aria-hidden="true"
          data-dragging={isDragging ? 'true' : 'false'}
          style={{
            transform: `translate3d(${pill.left}px, 0, 0)`,
            width: `${pill.width}px`,
            opacity: pill.ready ? 1 : 0,
          }}
          className={`glass-pill-indicator pointer-events-none absolute top-1.5 bottom-1.5 left-0 rounded-full ${
            isDragging ? 'scale-y-[1.06]' : ''
          }`}
        />

        {DOCK_ITEMS.map(({ view, label, icon: Icon }) => {
          const isCurrent = targetView === view;
          const isSelected = normalizedView === view;
          const badgeCount =
            view === 'tasks' ? pendingTaskCount : view === 'reminders' ? activeReminderCount : 0;

          return (
            <button
              key={view}
              ref={(el) => {
                buttonRefs.current[view] = el;
              }}
              type="button"
              aria-label={label === 'Alerts' ? 'Reminders' : label === 'Home' ? 'Dashboard' : label}
              aria-current={isSelected ? 'page' : undefined}
              onClick={() => {
                if (!didDragMoveRef.current) {
                  onNavigate(view);
                }
              }}
              className={`relative z-10 inline-flex items-center justify-center rounded-full transition-transform duration-150 active:scale-[0.93] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292929] ${
                compact ? 'min-h-[44px] px-3' : 'min-h-[44px] px-3.5'
              } ${
                isCurrent ? 'text-[#1C1C1E]' : 'text-[#666B73] hover:text-[#1C1C1E]'
              }`}
            >
              <span className="relative inline-flex items-center justify-center">
                <Icon
                  className={compact ? 'w-[19px] h-[19px] shrink-0' : 'w-[18px] h-[18px] shrink-0'}
                  strokeWidth={isCurrent ? 2.35 : 1.85}
                />
                {!isCurrent && badgeCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-[#292929]"
                  />
                )}
              </span>
              <span
                aria-hidden={!isCurrent}
                className="glass-tab-label overflow-hidden"
                data-expanded={isCurrent ? 'true' : 'false'}
              >
                <span className="text-[13px] font-semibold tracking-tight whitespace-nowrap overflow-hidden">
                  {label}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Detached circular floating action button matching video's 3rd bar */}
      <button
        type="button"
        onClick={onOpenCreate}
        aria-label="Create new item"
        title={
          pendingTaskCount > 0
            ? `Create new item (${pendingTaskCount} active tasks)`
            : 'Create new item'
        }
        className={`glass-action-circle relative inline-flex items-center justify-center rounded-full text-white shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#292929] ${
          compact ? 'w-[54px] h-[54px]' : 'w-[52px] h-[52px]'
        }`}
      >
        <Plus className="w-[22px] h-[22px]" strokeWidth={2.3} />
        {pendingTaskCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 min-w-[19px] h-[19px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold tabular-nums inline-flex items-center justify-center ring-2 ring-[#E5EAF2]"
          >
            {pendingTaskCount > 99 ? '99+' : pendingTaskCount}
          </span>
        )}
      </button>
    </div>
  );
}

export function DesktopTopDock({
  activeView,
  onNavigate,
  onOpenCreate,
  activeReminderCount,
  pendingTaskCount,
  profileName = 'Profile',
  profileInitials = 'EL',
  profileTone = 'charcoal',
  avatarPhotoUrl,
}: NavChromeProps) {
  return (
    <header className="hidden lg:flex items-center justify-between gap-6 w-full py-1">
      {/* Brand mark & wordmark */}
      <button
        type="button"
        onClick={() => onNavigate('dashboard')}
        aria-label="Orbit Task Manager Home"
        className="inline-flex items-center gap-3 rounded-2xl py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292929] cursor-pointer shrink-0 group"
      >
        <OrbitLogoMark className="w-10 h-10 transition-transform duration-300 group-hover:rotate-[18deg]" />
        <span className="text-[18px] font-bold tracking-tight text-[#1C1C1E] whitespace-nowrap">
          Orbit Task Manager
        </span>
      </button>

      {/* Center animated frosted glass pill dock + detached create button */}
      <AnimatedGlassPillDock
        activeView={activeView}
        onNavigate={onNavigate}
        onOpenCreate={onOpenCreate}
        pendingTaskCount={pendingTaskCount}
        activeReminderCount={activeReminderCount}
      />

      {/* Right quick profile avatar */}
      <button
        type="button"
        onClick={() => onNavigate('profile')}
        aria-label="Open profile settings"
        className="inline-flex items-center gap-2.5 rounded-full p-1 pr-3 bg-white/75 backdrop-blur-md border border-white/85 shadow-[0_10px_24px_-14px_rgba(25,35,55,0.2)] hover:bg-white transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292929]"
      >
        <AvatarBadge
          initials={profileInitials}
          tone={profileTone}
          photoUrl={avatarPhotoUrl}
          alt={profileName}
          size="sm"
          ringClass="ring-1 ring-[#E5EAF2]"
        />
        <span className="text-xs font-semibold text-[#1C1C1E] whitespace-nowrap max-w-[110px] truncate">
          {profileName}
        </span>
      </button>
    </header>
  );
}

export function MobileBottomDock({
  activeView,
  onNavigate,
  onOpenCreate,
  activeReminderCount,
  pendingTaskCount,
}: Omit<NavChromeProps, 'profileName' | 'profileInitials' | 'profileTone' | 'avatarPhotoUrl'>) {
  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 px-3 pb-[max(env(safe-area-inset-bottom),12px)] pt-1 pointer-events-none flex justify-center">
      <div className="pointer-events-auto max-w-full">
        <AnimatedGlassPillDock
          activeView={activeView}
          onNavigate={onNavigate}
          onOpenCreate={onOpenCreate}
          pendingTaskCount={pendingTaskCount}
          activeReminderCount={activeReminderCount}
          compact
        />
      </div>
    </div>
  );
}
