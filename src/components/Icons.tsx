import {
  Briefcase,
  Code2,
  Compass,
  Gamepad2,
  Layers,
  Palette,
  PieChart,
  Target,
} from 'lucide-react';
import type { AvatarTone, ProjectIcon } from '../types/workspace';

export function OrbitLogoMark({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 128 128"
      fill="none"
      aria-hidden="true"
      className={`${className} shrink-0`}
    >
      <rect width="128" height="128" rx="34" fill="#292929" />
      <circle cx="64" cy="64" r="18" fill="#FFFFFF" />
      <ellipse
        cx="64"
        cy="64"
        rx="40"
        ry="18"
        transform="rotate(-28 64 64)"
        stroke="#FFFFFF"
        strokeWidth="6.5"
        strokeOpacity="0.92"
      />
      <circle cx="96" cy="46" r="8" fill="#E5EAF2" stroke="#292929" strokeWidth="3.5" />
    </svg>
  );
}

export function ProjectIconGlyph({
  icon,
  className = 'w-5 h-5',
}: {
  icon: ProjectIcon;
  className?: string;
}) {
  switch (icon) {
    case 'gamepad':
      return <Gamepad2 className={className} strokeWidth={1.9} />;
    case 'pie':
      return <PieChart className={className} strokeWidth={1.9} />;
    case 'layers':
      return <Layers className={className} strokeWidth={1.9} />;
    case 'compass':
      return <Compass className={className} strokeWidth={1.9} />;
    case 'code':
      return <Code2 className={className} strokeWidth={1.9} />;
    case 'palette':
      return <Palette className={className} strokeWidth={1.9} />;
    case 'briefcase':
      return <Briefcase className={className} strokeWidth={1.9} />;
    case 'target':
      return <Target className={className} strokeWidth={1.9} />;
    default:
      return <Layers className={className} strokeWidth={1.9} />;
  }
}

export const PROJECT_ICON_OPTIONS: { value: ProjectIcon; label: string }[] = [
  { value: 'gamepad', label: 'Gamepad' },
  { value: 'pie', label: 'Chart' },
  { value: 'layers', label: 'Layers' },
  { value: 'compass', label: 'Compass' },
  { value: 'code', label: 'Code' },
  { value: 'palette', label: 'Palette' },
  { value: 'briefcase', label: 'Briefcase' },
  { value: 'target', label: 'Target' },
];

const AVATAR_TONE_CLASSES: Record<AvatarTone, string> = {
  charcoal: 'bg-[#292929] text-white',
  slate: 'bg-[#475569] text-white',
  sage: 'bg-[#3D5A50] text-white',
  amber: 'bg-[#8A5A2B] text-white',
  rose: 'bg-[#7A4452] text-white',
};

export function AvatarBadge({
  initials,
  tone = 'charcoal',
  size = 'md',
  photoUrl,
  alt,
  ringClass = 'ring-2 ring-white/80',
}: {
  initials: string;
  tone?: AvatarTone;
  size?: 'sm' | 'md' | 'lg';
  photoUrl?: string | null;
  alt: string;
  ringClass?: string;
}) {
  const sizeClass =
    size === 'sm'
      ? 'w-9 h-9 text-xs'
      : size === 'lg'
        ? 'w-16 h-16 text-xl'
        : 'w-11 h-11 text-sm';

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        className={`${sizeClass} rounded-full object-cover shrink-0 ${ringClass} bg-[#DCE3EE]`}
      />
    );
  }

  return (
    <span
      aria-label={alt}
      className={`${sizeClass} ${AVATAR_TONE_CLASSES[tone]} ${ringClass} rounded-full inline-flex items-center justify-center font-semibold tracking-tight shrink-0 select-none`}
    >
      {initials.slice(0, 2).toUpperCase()}
    </span>
  );
}

const PARTICIPANT_SWATCHES = [
  'bg-[#E6DCD3] text-[#3B2E22]',
  'bg-[#D9E2EC] text-[#243B53]',
  'bg-[#E3DCEB] text-[#36264A]',
  'bg-[#DCE7DF] text-[#233D2C]',
];

export function ParticipantStack({ participants }: { participants: string[] }) {
  if (participants.length === 0) return null;
  const shown = participants.slice(0, 4);
  const extra = participants.length - shown.length;

  return (
    <div className="flex items-center -space-x-1" aria-label={`Participants: ${participants.join(', ')}`}>
      {shown.map((initials, idx) => (
        <span
          key={`${initials}-${idx}`}
          className={`w-8 h-8 rounded-full inline-flex items-center justify-center text-[10px] font-bold tracking-tight ring-2 ring-[#292929] ${
            PARTICIPANT_SWATCHES[idx % PARTICIPANT_SWATCHES.length]
          }`}
        >
          {initials.slice(0, 2)}
        </span>
      ))}
      {extra > 0 && (
        <span className="w-8 h-8 rounded-full inline-flex items-center justify-center text-[10px] font-semibold bg-white/15 text-white ring-2 ring-[#292929]">
          +{extra}
        </span>
      )}
    </div>
  );
}

/**
 * Subtle organic flowing mesh lines inspired by the reference image's dark charcoal cards.
 */
export function WaveMeshBackdrop({ variant = 'header' }: { variant?: 'header' | 'card' }) {
  const paths =
    variant === 'header'
      ? [
          'M -20 42 C 95 6, 175 112, 295 58 C 415 4, 495 104, 620 48 C 745 -8, 825 88, 960 36',
          'M -20 56 C 95 20, 175 124, 295 72 C 415 20, 495 116, 620 62 C 745 8, 825 102, 960 50',
          'M -20 70 C 95 34, 175 136, 295 86 C 415 36, 495 128, 620 76 C 745 24, 825 116, 960 64',
          'M -20 84 C 95 48, 175 148, 295 100 C 415 52, 495 140, 620 90 C 745 40, 825 130, 960 78',
          'M -20 98 C 95 62, 175 160, 295 114 C 415 68, 495 152, 620 104 C 745 56, 825 144, 960 92',
          'M -20 112 C 95 76, 175 172, 295 128 C 415 84, 495 164, 620 118 C 745 72, 825 158, 960 106',
          'M -20 126 C 95 90, 175 184, 295 142 C 415 100, 495 176, 620 132 C 745 88, 825 172, 960 120',
          'M -20 28 C 110 92, 210 -6, 345 74 C 480 154, 595 12, 740 82 C 840 130, 900 44, 960 22',
          'M -20 44 C 110 108, 210 10, 345 90 C 480 170, 595 28, 740 98 C 840 146, 900 60, 960 38',
          'M -20 60 C 110 124, 210 26, 345 106 C 480 186, 595 44, 740 114 C 840 162, 900 76, 960 54',
          'M -20 76 C 110 140, 210 42, 345 122 C 480 202, 595 60, 740 130 C 840 178, 900 92, 960 70',
          'M -20 92 C 110 156, 210 58, 345 138 C 480 218, 595 76, 740 146 C 840 194, 900 108, 960 86',
        ]
      : [
          'M -20 140 C 70 60, 150 180, 240 92 C 330 4, 380 120, 440 48',
          'M -20 154 C 70 74, 150 194, 240 106 C 330 18, 380 134, 440 62',
          'M -20 168 C 70 88, 150 208, 240 120 C 330 32, 380 148, 440 76',
          'M -20 182 C 70 102, 150 222, 240 134 C 330 46, 380 162, 440 90',
          'M -20 196 C 70 116, 150 236, 240 148 C 330 60, 380 176, 440 104',
          'M -20 126 C 95 162, 165 44, 265 112 C 345 166, 390 88, 440 34',
          'M -20 112 C 95 148, 165 30, 265 98 C 345 152, 390 74, 440 20',
          'M -20 98 C 95 134, 165 16, 265 84 C 345 138, 390 60, 440 6',
        ];

  return (
    <svg
      aria-hidden="true"
      viewBox={variant === 'header' ? '0 0 920 220' : '0 0 420 220'}
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.18]"
    >
      <g fill="none" stroke="#FFFFFF" strokeWidth={variant === 'header' ? 0.9 : 0.8}>
        {paths.map((d, i) => (
          <path key={i} d={d} strokeOpacity={0.32 + (i % 4) * 0.16} />
        ))}
      </g>
    </svg>
  );
}
