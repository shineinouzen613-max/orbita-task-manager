import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Project, ScheduleEvent, UserProfile } from '../types/workspace';
import {
  addDays,
  buildWeekStrip,
  formatLongDate,
  formatTime12h,
  getDayLabelHeading,
  getEventsForDate,
  projectNameById,
} from '../utils/workspaceLogic';
import { AvatarBadge, ParticipantStack, WaveMeshBackdrop } from './Icons';

interface ScheduleTimelinePanelProps {
  profile: UserProfile;
  photoUrl?: string | null;
  projects: Project[];
  events: ScheduleEvent[];
  selectedDate: string;
  todayIso: string;
  compact?: boolean;
  onSelectDate: (isoDate: string) => void;
  onToggleEvent: (eventId: string) => void;
  onEditEvent?: (event: ScheduleEvent) => void;
  onDeleteEvent?: (eventId: string) => void;
  onCreateEvent: (defaultDate: string) => void;
  onOpenProfile?: () => void;
  onExpandSchedule?: () => void;
}

export function ScheduleTimelinePanel({
  profile,
  photoUrl,
  projects,
  events,
  selectedDate,
  todayIso,
  compact = false,
  onSelectDate,
  onToggleEvent,
  onEditEvent,
  onDeleteEvent,
  onCreateEvent,
  onOpenProfile,
  onExpandSchedule,
}: ScheduleTimelinePanelProps) {
  const weekDays = buildWeekStrip(selectedDate, todayIso);
  const dayEvents = getEventsForDate(events, selectedDate);
  const heading = getDayLabelHeading(selectedDate, todayIso);

  return (
    <section
      aria-label="Daily schedule timeline"
      className={`bg-white rounded-[32px] shadow-[0_18px_45px_-28px_rgba(25,35,55,0.20)] flex flex-col ${
        compact ? 'p-6 xl:p-7 h-full' : 'p-6 sm:p-8 lg:p-9 min-h-[calc(100vh-48px)]'
      }`}
    >
      {/* Top Date & Profile Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-[#8C929C] tabular-nums">
            {formatLongDate(selectedDate)}
          </p>
          <div className="flex items-baseline gap-3 mt-1">
            <h2
              className={`${
                compact ? 'text-[26px]' : 'text-[30px] sm:text-[34px]'
              } font-bold tracking-tight text-[#1C1C1E] leading-tight`}
            >
              {heading}
            </h2>
            {selectedDate !== todayIso && (
              <button
                type="button"
                onClick={() => onSelectDate(todayIso)}
                className="text-xs font-semibold text-[#666B73] hover:text-[#1C1C1E] underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                Today
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!compact && (
            <button
              type="button"
              onClick={() => onCreateEvent(selectedDate)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full bg-[#292929] text-white text-xs sm:text-sm font-semibold hover:bg-[#1a1a1a] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" strokeWidth={2.2} />
              <span>Add event</span>
            </button>
          )}
          {onOpenProfile && !compact && (
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Open profile"
              className="lg:hidden rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292929] cursor-pointer"
            >
              <AvatarBadge
                initials={profile.initials}
                tone={profile.avatarTone}
                photoUrl={photoUrl}
                alt={profile.displayName}
                size="md"
                ringClass="ring-2 ring-[#E5EAF2]"
              />
            </button>
          )}
        </div>
      </div>

      {/* Horizontal 7-day Selector Strip */}
      <div className="mt-6 flex items-center gap-1">
        {!compact && (
          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, -7))}
            aria-label="Previous week"
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full text-[#8C929C] hover:bg-[#F2F5FA] hover:text-[#1C1C1E] transition-colors shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        <div
          className="grid grid-cols-7 gap-1 flex-1"
          role="tablist"
          aria-label="Week dates"
        >
          {weekDays.map((day) => {
            const isSelected = day.isoDate === selectedDate;
            return (
              <button
                key={day.isoDate}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={`${day.weekdayLong}, ${formatLongDate(day.isoDate)}`}
                onClick={() => onSelectDate(day.isoDate)}
                className={`mx-auto w-full max-w-[58px] flex flex-col items-center justify-center py-2.5 min-h-[70px] rounded-full transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292929] ${
                  isSelected
                    ? 'bg-[#292929] text-white shadow-[0_12px_24px_-12px_rgba(0,0,0,0.45)]'
                    : 'text-[#8C929C] hover:bg-[#F2F5FA] hover:text-[#1C1C1E]'
                }`}
              >
                <span
                  className={`text-[12px] font-semibold tabular-nums ${
                    isSelected ? 'text-white' : 'text-[#666B73]'
                  }`}
                >
                  {day.dayNumber}
                </span>
                <span
                  className={`text-[11px] mt-1 font-medium ${
                    isSelected ? 'text-white/90' : 'text-[#9CA3AF]'
                  }`}
                >
                  {day.weekdayShort}
                </span>
                <span
                  className={`mt-1.5 w-1.5 h-1.5 rounded-full ${
                    isSelected
                      ? 'bg-white'
                      : day.isToday
                        ? 'bg-[#292929]'
                        : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {!compact && (
          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, 7))}
            aria-label="Next week"
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full text-[#8C929C] hover:bg-[#F2F5FA] hover:text-[#1C1C1E] transition-colors shrink-0 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Timeline Events */}
      <div className="mt-7 flex-1 flex flex-col">
        {dayEvents.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4 rounded-[26px] bg-[#F6F8FC]">
            <p className="text-base font-semibold text-[#1C1C1E]">No events scheduled</p>
            <p className="text-sm text-[#666B73] mt-1.5 max-w-[260px]">
              Keep your day clear or add a meeting, focus block, or review.
            </p>
            <button
              type="button"
              onClick={() => onCreateEvent(selectedDate)}
              className="mt-5 inline-flex items-center gap-1.5 min-h-[42px] px-5 rounded-full bg-[#292929] text-white text-sm font-semibold hover:bg-[#1a1a1a] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2.2} />
              <span>Schedule event</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col">
            {dayEvents.map((event, idx) => {
              const isLast = idx === dayEvents.length - 1;
              const isFeatured = event.featured || idx === 0;
              const linkedProject = event.projectId
                ? projectNameById(projects, event.projectId)
                : '';

              return (
                <div
                  key={event.id}
                  className="grid grid-cols-[26px_minmax(0,1fr)] gap-4 items-stretch"
                >
                  {/* Vertical Timeline Node (interactive toggle) + Connector Rail */}
                  <div className="flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => onToggleEvent(event.id)}
                      aria-label={
                        event.completed
                          ? `Mark ${event.title} incomplete`
                          : `Mark ${event.title} completed`
                      }
                      aria-pressed={event.completed}
                      className="mt-1 w-6 h-6 -mx-1 rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292929]"
                    >
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center transition-colors ${
                          isFeatured
                            ? event.completed
                              ? 'border-[1.5px] border-[#292929] bg-[#292929]'
                              : 'border-[1.5px] border-[#292929] bg-white'
                            : event.completed
                              ? 'border-[1.5px] border-[#292929] bg-[#292929]'
                              : 'border-[1.5px] border-[#292929]/75 bg-white hover:border-[#292929]'
                        }`}
                      >
                        {isFeatured && !event.completed && (
                          <span className="w-2 h-2 rounded-full bg-[#292929]" />
                        )}
                        {event.completed && (
                          <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
                        )}
                      </span>
                    </button>
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className="w-[1.5px] flex-1 bg-[#292929]/20 my-1.5 min-h-[28px]"
                      />
                    )}
                  </div>

                  {/* Event Card / Row */}
                  <div className={isLast ? 'pb-1' : 'pb-6'}>
                    {isFeatured ? (
                      <div className="relative overflow-hidden rounded-[26px] bg-[#292929] text-white p-5 sm:p-6 shadow-[0_18px_36px_-22px_rgba(0,0,0,0.6)]">
                        <WaveMeshBackdrop variant="card" />
                        <div className="relative z-10 flex flex-col gap-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3
                                className={`text-[18px] font-bold tracking-tight truncate ${
                                  event.completed ? 'text-white/75 line-through' : 'text-white'
                                }`}
                              >
                                {event.title}
                              </h3>
                              {event.description && (
                                <p className="text-[13px] text-white/75 leading-relaxed mt-1 line-clamp-2">
                                  {event.description}
                                </p>
                              )}
                            </div>
                            <span className="text-[12px] font-medium text-white/80 tabular-nums whitespace-nowrap shrink-0 mt-0.5">
                              {formatTime12h(event.startTime)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-3 pt-2">
                            <div className="flex items-center gap-3 min-w-0">
                              <ParticipantStack participants={event.participants} />
                              {linkedProject && event.participants.length === 0 && (
                                <span className="text-xs text-white/65 truncate">
                                  {linkedProject}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {onEditEvent && (
                                <button
                                  type="button"
                                  onClick={() => onEditEvent(event)}
                                  aria-label={`Edit event ${event.title}`}
                                  className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-white/75 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {!compact && onDeleteEvent && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteEvent(event.id)}
                                  aria-label={`Delete event ${event.title}`}
                                  className="w-8 h-8 rounded-xl inline-flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onToggleEvent(event.id)}
                                aria-label={
                                  event.completed
                                    ? `Mark ${event.title} incomplete`
                                    : `Mark ${event.title} completed`
                                }
                                aria-pressed={event.completed}
                                className={`w-9 h-9 rounded-xl inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                                  event.completed
                                    ? 'bg-white text-[#292929]'
                                    : 'bg-white/12 border border-white/35 text-white hover:bg-white/25'
                                }`}
                              >
                                <Check className="w-4 h-4" strokeWidth={2.8} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="group flex items-start justify-between gap-3 pt-0.5 rounded-2xl transition-colors">
                        <button
                          type="button"
                          onClick={() => (onEditEvent ? onEditEvent(event) : onToggleEvent(event.id))}
                          className="text-left min-w-0 flex-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292929] rounded-xl"
                        >
                          <h3
                            className={`text-[16px] font-bold tracking-tight transition-colors ${
                              event.completed
                                ? 'line-through text-[#8C929C]'
                                : 'text-[#1C1C1E] group-hover:text-[#292929]'
                            }`}
                          >
                            {event.title}
                          </h3>
                          {event.description && (
                            <p className="text-[13px] text-[#8C929C] leading-relaxed mt-1 line-clamp-2">
                              {event.description}
                            </p>
                          )}
                          {(linkedProject || event.endTime) && (
                            <p className="text-[12px] text-[#9CA3AF] mt-1.5 tabular-nums">
                              {formatTime12h(event.startTime)} – {formatTime12h(event.endTime)}
                              {linkedProject ? ` · ${linkedProject}` : ''}
                            </p>
                          )}
                        </button>

                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span className="text-[12px] font-medium text-[#8C929C] tabular-nums whitespace-nowrap">
                            {formatTime12h(event.startTime)}
                          </span>
                          {!compact && (onEditEvent || onDeleteEvent) && (
                            <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100 transition-opacity">
                              {onEditEvent && (
                                <button
                                  type="button"
                                  onClick={() => onEditEvent(event)}
                                  aria-label={`Edit event ${event.title}`}
                                  className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#8C929C] hover:text-[#1C1C1E] hover:bg-[#F2F5FA] transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {onDeleteEvent && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteEvent(event.id)}
                                  aria-label={`Delete event ${event.title}`}
                                  className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#8C929C] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer link on compact companion card */}
      {compact && (
        <div className="pt-4 mt-2 border-t border-[#EDF1F7] flex items-center justify-between">
          <button
            type="button"
            onClick={() => onCreateEvent(selectedDate)}
            className="text-xs font-semibold text-[#1C1C1E] hover:text-[#666B73] inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add event</span>
          </button>
          {onExpandSchedule && (
            <button
              type="button"
              onClick={onExpandSchedule}
              className="text-xs font-semibold text-[#666B73] hover:text-[#1C1C1E] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Open full schedule</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
