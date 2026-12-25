import { useEffect, useState } from 'react';

type SplashPhase = 'fill' | 'hold' | 'wave-in' | 'wave-out';

export interface SplashScreenProps {
  onFinish: () => void;
}

const HOLD_AT_MS = 920;
const WAVE_IN_AT_MS = 1120;
const WAVE_OUT_AT_MS = 1640;
const DONE_AT_MS = 2240;

export function shouldSkipSplash(): boolean {
  if (typeof window === 'undefined') return true;
  if (new URLSearchParams(window.location.search).get('autostart') === '1') {
    return true;
  }
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return true;
  }
  return false;
}

/** Three-period seamless wave path spanning -128..256 horizontally for looping logo fill */
const LOGO_WAVE_PATH =
  'M -128 18 Q -96 4 -64 18 T 0 18 T 64 18 T 128 18 T 192 18 T 256 18 L 256 190 L -128 190 Z';

/** Organic wave crest for the full-screen clearing wave (top edge) */
const FULL_WAVE_TOP_PATH =
  'M 0 58 C 190 8, 390 98, 640 46 C 890 -6, 1140 88, 1440 36 L 1440 120 L 0 120 Z';

/** Trailing organic wave crest for the full-screen clearing wave (bottom edge) */
const FULL_WAVE_BOTTOM_PATH =
  'M 0 0 L 1440 0 L 1440 52 C 1220 104, 960 12, 700 66 C 440 116, 210 22, 0 74 Z';

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [phase, setPhase] = useState<SplashPhase>('fill');

  useEffect(() => {
    const holdTimer = window.setTimeout(() => setPhase('hold'), HOLD_AT_MS);
    const waveInTimer = window.setTimeout(() => setPhase('wave-in'), WAVE_IN_AT_MS);
    const waveOutTimer = window.setTimeout(() => setPhase('wave-out'), WAVE_OUT_AT_MS);
    const doneTimer = window.setTimeout(onFinish, DONE_AT_MS);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onFinish();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(holdTimer);
      window.clearTimeout(waveInTimer);
      window.clearTimeout(waveOutTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onFinish]);

  const showWhiteBackdrop = phase !== 'wave-out';
  const waveTransform =
    phase === 'wave-out'
      ? 'translate3d(0, calc(-100vh - 130px), 0)'
      : phase === 'wave-in'
        ? 'translate3d(0, 0, 0)'
        : 'translate3d(0, calc(100vh + 130px), 0)';

  const waveTransition =
    phase === 'wave-out'
      ? 'transform 580ms cubic-bezier(0.22, 1, 0.36, 1)'
      : phase === 'wave-in'
        ? 'transform 500ms cubic-bezier(0.42, 0, 0.22, 1)'
        : 'none';

  return (
    <div
      data-testid="orbit-splash"
      data-phase={phase}
      onClick={onFinish}
      role="status"
      aria-live="polite"
      aria-label="Opening Orbit Task Manager"
      className={`fixed inset-0 z-[120] overflow-hidden select-none ${
        phase === 'wave-out' ? 'pointer-events-none' : 'cursor-pointer'
      }`}
    >
      {/* Crisp white launch canvas hosting the liquid-filling Orbit mark (removed silently while covered by the dark wave) */}
      {showWhiteBackdrop && (
        <div className="absolute inset-0 bg-[#FFFFFF] flex flex-col items-center justify-center px-6">
          <div
            className={`flex flex-col items-center text-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              phase === 'hold' ? 'scale-[1.03]' : 'scale-100'
            }`}
          >
            {/* Orbit rounded-square liquid vessel */}
            <div className="relative w-[96px] h-[96px] sm:w-[108px] sm:h-[108px] rounded-[26px] sm:rounded-[29px] shadow-[0_18px_40px_-20px_rgba(25,35,55,0.28)]">
              <svg
                viewBox="0 0 128 128"
                fill="none"
                aria-hidden="true"
                className="w-full h-full block"
              >
                <defs>
                  <clipPath id="orbit-splash-vessel">
                    <rect width="128" height="128" rx="34" />
                  </clipPath>
                  <mask id="orbit-liquid-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128">
                    <rect width="128" height="128" fill="#000000" />
                    <g className="splash-liquid-rise">
                      <g className="splash-wave-scroll">
                        <path d={LOGO_WAVE_PATH} fill="#FFFFFF" />
                      </g>
                    </g>
                  </mask>
                </defs>

                {/* Clipped interior */}
                <g clipPath="url(#orbit-splash-vessel)">
                  <rect width="128" height="128" fill="#F4F6FA" />

                  {/* Ghosted Orbit emblem visible above the waterline */}
                  <g opacity="0.22">
                    <circle cx="64" cy="64" r="18" fill="#292929" />
                    <ellipse
                      cx="64"
                      cy="64"
                      rx="40"
                      ry="18"
                      transform="rotate(-28 64 64)"
                      stroke="#292929"
                      strokeWidth="6.5"
                    />
                    <circle cx="96" cy="46" r="8" fill="#292929" />
                  </g>

                  {/* Rising charcoal liquid with soft trailing highlight wave + foreground wave */}
                  <g className="splash-liquid-rise">
                    <g className="splash-wave-scroll-back" opacity="0.45">
                      <path d={LOGO_WAVE_PATH} fill="#525760" transform="translate(-32 -6)" />
                    </g>
                    <g className="splash-wave-scroll">
                      <path d={LOGO_WAVE_PATH} fill="#292929" />
                    </g>
                  </g>

                  {/* Crisp white Orbit emblem revealed pixel-perfectly beneath the waterline */}
                  <g mask="url(#orbit-liquid-mask)">
                    <circle cx="64" cy="64" r="18" fill="#FFFFFF" />
                    <ellipse
                      cx="64"
                      cy="64"
                      rx="40"
                      ry="18"
                      transform="rotate(-28 64 64)"
                      stroke="#FFFFFF"
                      strokeWidth="6.5"
                      strokeOpacity="0.96"
                    />
                    <circle cx="96" cy="46" r="8" fill="#E5EAF2" stroke="#292929" strokeWidth="3.5" />
                  </g>
                </g>

                {/* Crisp vessel border */}
                <rect
                  x="1.5"
                  y="1.5"
                  width="125"
                  height="125"
                  rx="32.5"
                  stroke="#DCE2EC"
                  strokeWidth="3"
                />
              </svg>
            </div>

            {/* Brand wordmark fading in cleanly beneath the filling logo */}
            <h1
              className={`mt-5 text-[28px] sm:text-[32px] font-bold tracking-[0.16em] text-[#1C1C1E] leading-none pl-[0.16em] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                phase === 'fill' ? 'splash-wordmark-fade' : 'opacity-100 translate-y-0'
              }`}
            >
              ORBIT
            </h1>
            <p
              className={`mt-2 text-[12px] sm:text-[13px] font-medium tracking-[0.06em] uppercase text-[#666B73] transition-all duration-500 delay-100 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                phase === 'fill' ? 'splash-wordmark-fade' : 'opacity-100 translate-y-0'
              }`}
            >
              Task Manager
            </p>
          </div>
        </div>
      )}

      {/* Full-screen liquid wave curtain that sweeps up to clear the splash straight into the app UI */}
      <div
        aria-hidden="true"
        style={{ transform: waveTransform, transition: waveTransition }}
        className="fixed inset-x-0 top-0 h-screen will-change-transform bg-[#292929]"
      >
        <svg
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="absolute inset-x-0 -top-[98px] w-full h-[100px] block"
        >
          <path d={FULL_WAVE_TOP_PATH} fill="#292929" />
        </svg>
        <svg
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="absolute inset-x-0 -bottom-[98px] w-full h-[100px] block"
        >
          <path d={FULL_WAVE_BOTTOM_PATH} fill="#292929" />
        </svg>
      </div>
    </div>
  );
}
