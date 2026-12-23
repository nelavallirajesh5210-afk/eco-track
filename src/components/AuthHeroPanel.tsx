import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BarChart3, Leaf, Lock } from 'lucide-react';
import { APP_IMAGES } from '../assets/images';

export function EcoBrandMark({ light = true, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <div className="group flex items-center gap-2.5 shrink-0 cursor-default select-none">
      <div
        className={`flex items-center justify-center shrink-0 transition-transform duration-300 ease-out group-hover:scale-105 ${
          compact ? 'w-7 h-7' : 'w-8 h-8'
        }`}
      >
        <svg
          width={compact ? 24 : 30}
          height={compact ? 24 : 30}
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="drop-shadow-[0_0_12px_rgba(148,242,84,0.55)] transition-transform duration-500 ease-out group-hover:rotate-[6deg]"
        >
          {/* Main bright lime leaf */}
          <path
            d="M27.2 5.4c-8.2-.4-14.6 4-16.4 12.2-.3 1.4-.4 2.7-.2 3.8 1.2.1 2.6-.1 4.1-.5 7.7-2.2 12.2-7.8 12.5-15.5Z"
            fill="url(#ecoLeafMain)"
          />
          {/* Smaller left sprout leaf */}
          <path
            d="M5.2 12.4c4.9-.1 8.5 2.4 9.5 7.2-4.8.3-8.4-2.1-9.5-7.2Z"
            fill="#66DB4C"
          />
          {/* Crisp central vein + stem */}
          <path
            d="M7.5 25.5c3.5-4.3 9-9.5 16.3-14.9"
            stroke={light ? '#F2FFE4' : '#0A2518'}
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="ecoLeafMain" x1="10" y1="21" x2="27" y2="5" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#58D647" />
              <stop offset="55%" stopColor="#9AF54D" />
              <stop offset="100%" stopColor="#D3FF75" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      <span
        className={`font-display font-bold tracking-tight transition-colors ${
          compact ? 'text-[17px]' : 'text-[21px]'
        } ${light ? 'text-white' : 'text-[#102018] dark:text-[#EDF4EF]'}`}
      >
        EcoTrack
      </span>
    </div>
  );
}

export function EcoSmallLeafIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M20.2 4.2c-6-.3-10.8 2.9-12.1 9-.2 1-.3 2-.1 2.8.9.1 1.9 0 3-.4 5.7-1.6 9-5.7 9.2-11.4Z"
        fill="currentColor"
      />
      <path
        d="M4.2 9.4c3.5-.1 6.1 1.7 6.8 5.2-3.4.2-6-1.6-6.8-5.2Z"
        fill="currentColor"
        opacity="0.78"
      />
      <path
        d="M5.5 19.2c2.7-3.2 6.7-7 12.1-10.9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.95"
      />
    </svg>
  );
}

const HEADLINE_WORDS = ['Clarity', 'over', 'every', 'trip,', 'meal,', 'and'];

const PILLARS = [
  {
    title: '3 pillars',
    subtitle: 'Transport, food, power',
    Icon: Leaf,
  },
  {
    title: 'DEFRA/EPA',
    subtitle: 'Reference factors',
    Icon: BarChart3,
  },
  {
    title: 'Private',
    subtitle: 'Isolated per account',
    Icon: Lock,
  },
] as const;

// 10 falling emerald leaves at varied speeds, scales, and wind sway (first 4 visible on mobile)
const FALLING_LEAVES: Array<{
  left: string;
  size: number;
  dur: string;
  delay: string;
  sway: string;
  scale: number;
  opacity: number;
  color: string;
  variant: 'a' | 'b';
  mobile?: boolean;
}> = [
  { left: '12%', size: 15, dur: '17s', delay: '-2s', sway: '46px', scale: 0.95, opacity: 0.85, color: '#84E84A', variant: 'a', mobile: true },
  { left: '28%', size: 12, dur: '21s', delay: '-9s', sway: '-38px', scale: 0.85, opacity: 0.72, color: '#398A46', variant: 'b' },
  { left: '43%', size: 14, dur: '15s', delay: '-5s', sway: '52px', scale: 1.05, opacity: 0.88, color: '#58B654', variant: 'a', mobile: true },
  { left: '54%', size: 11, dur: '23s', delay: '-14s', sway: '-44px', scale: 0.8, opacity: 0.65, color: '#2F7A3E', variant: 'b' },
  { left: '66%', size: 16, dur: '18s', delay: '-7s', sway: '36px', scale: 1.0, opacity: 0.8, color: '#9AF55A', variant: 'a', mobile: true },
  { left: '78%', size: 13, dur: '20s', delay: '-11s', sway: '-50px', scale: 0.92, opacity: 0.75, color: '#61C953', variant: 'b' },
  { left: '89%', size: 14, dur: '16.5s', delay: '-3s', sway: '-34px', scale: 0.9, opacity: 0.82, color: '#8DF056', variant: 'a', mobile: true },
  { left: '20%', size: 11, dur: '24s', delay: '-17s', sway: '32px', scale: 0.78, opacity: 0.6, color: '#A9F76F', variant: 'b' },
  { left: '61%', size: 12, dur: '19s', delay: '-12s', sway: '42px', scale: 0.86, opacity: 0.7, color: '#479C4A', variant: 'a' },
  { left: '35%', size: 15, dur: '22s', delay: '-1s', sway: '-46px', scale: 0.96, opacity: 0.76, color: '#78DC4C', variant: 'b' },
];

// 10 subtle glowing forest fireflies
const FIREFLIES: Array<{
  left: string;
  top: string;
  size: number;
  dur: string;
  delay: string;
  dx: string;
  warm?: boolean;
}> = [
  { left: '8%', top: '74%', size: 3.2, dur: '9.5s', delay: '0s', dx: '12px' },
  { left: '19%', top: '62%', size: 2.6, dur: '11.4s', delay: '2.1s', dx: '-10px', warm: true },
  { left: '31%', top: '82%', size: 3.0, dur: '8.9s', delay: '3.6s', dx: '14px' },
  { left: '46%', top: '66%', size: 2.4, dur: '12.2s', delay: '1.1s', dx: '-9px', warm: true },
  { left: '57%', top: '48%', size: 2.8, dur: '10.6s', delay: '4.3s', dx: '10px' },
  { left: '64%', top: '78%', size: 3.2, dur: '9.8s', delay: '2.8s', dx: '-12px', warm: true },
  { left: '75%', top: '54%', size: 2.2, dur: '13.1s', delay: '5.2s', dx: '9px' },
  { left: '92%', top: '68%', size: 3.0, dur: '10.2s', delay: '3.2s', dx: '-11px', warm: true },
  { left: '95%', top: '38%', size: 2.5, dur: '11.8s', delay: '6.1s', dx: '-8px' },
  { left: '40%', top: '28%', size: 2.4, dur: '12.8s', delay: '4.8s', dx: '12px' },
];

export function AuthForestBackdrop({
  paused,
  darkMode,
  children,
}: {
  paused: boolean;
  darkMode: boolean;
  children: React.ReactNode;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
      if (e.matches && rootRef.current) {
        rootRef.current.style.setProperty('--px', '0px');
        rootRef.current.style.setProperty('--py', '0px');
      }
    };
    mq.addEventListener('change', onChange);
    return () => {
      mq.removeEventListener('change', onChange);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (paused || reducedMotionRef.current || e.pointerType !== 'mouse') return;
      const el = rootRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;

      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        el.style.setProperty('--px', `${(-nx * 14).toFixed(2)}px`);
        el.style.setProperty('--py', `${(-ny * 10).toFixed(2)}px`);
      });
    },
    [paused],
  );

  const handlePointerLeave = useCallback(() => {
    const el = rootRef.current;
    if (!el) return;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    el.style.setProperty('--px', '0px');
    el.style.setProperty('--py', '0px');
  }, []);

  return (
    <div
      ref={rootRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative min-h-screen w-full overflow-x-clip bg-[#071911] text-white ${
        paused ? 'auth-paused' : ''
      }`}
      style={{ '--px': '0px', '--py': '0px' } as React.CSSProperties}
    >
      {/* Fixed full-bleed atmospheric forest layers behind all content */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        {/* Layer 0: Deep emerald sanctuary fallback gradient */}
        <div
          className="absolute inset-0"
          style={{
            background: darkMode
              ? 'radial-gradient(ellipse at 25% 15%, #164930 0%, #092116 45%, #040D09 100%)'
              : 'radial-gradient(ellipse at 28% 18%, #226B46 0%, #103A27 46%, #061810 100%)',
          }}
        />

        {/* Layer 1: Massive Ancient Tree full-bleed matte painting with slow Ken Burns + parallax */}
        {!imgFailed && (
          <div
            className="absolute -inset-6 eco-parallax-layer"
            style={{ '--depth': 0.9 } as React.CSSProperties}
          >
            <img
              src={APP_IMAGES.ancientForest}
              alt="Massive ancient emerald tree in a sunlit misty forest"
              referrerPolicy="no-referrer"
              decoding="async"
              onError={() => setImgFailed(true)}
              className={`w-full h-full object-cover object-[58%_center] lg:object-[54%_center] eco-ken-burns transition-[opacity,filter] duration-500 ${
                darkMode ? 'opacity-78 brightness-[0.86] contrast-[1.06]' : 'opacity-92 brightness-[1.0] contrast-[1.02]'
              }`}
            />
          </div>
        )}

        {/* Layer 2: Gentle swaying upper-canopy & branch breeze depth overlay */}
        <div className="absolute -inset-8 eco-canopy-breeze opacity-45">
          <div
            className="w-full h-full"
            style={{
              background:
                'radial-gradient(ellipse 46% 34% at 68% 0%, rgba(16, 56, 36, 0.55) 0%, transparent 72%), radial-gradient(ellipse 36% 26% at 14% 0%, rgba(188, 245, 110, 0.16) 0%, transparent 68%)',
            }}
          />
        </div>

        {/* Layer 3: Subtle animated diagonal sunlight rays from upper-left canopy */}
        <div
          className="absolute inset-0 overflow-hidden eco-parallax-layer"
          style={{ '--depth': 0.5 } as React.CSSProperties}
        >
          <div
            className="eco-ray-a absolute -top-[28%] left-[-2%] w-[36%] h-[155%]"
            style={{
              background: darkMode
                ? 'radial-gradient(ellipse 40% 88% at 50% 8%, rgba(190,242,102,0.22) 0%, rgba(92,204,132,0.09) 46%, transparent 76%)'
                : 'radial-gradient(ellipse 42% 88% at 50% 8%, rgba(220,252,140,0.34) 0%, rgba(122,224,154,0.14) 46%, transparent 76%)',
            }}
          />
          <div
            className="eco-ray-b absolute -top-[34%] left-[22%] w-[28%] h-[160%]"
            style={{
              background: darkMode
                ? 'radial-gradient(ellipse 38% 85% at 50% 6%, rgba(176,240,120,0.16) 0%, rgba(76,175,112,0.06) 46%, transparent 74%)'
                : 'radial-gradient(ellipse 40% 85% at 50% 6%, rgba(214,248,150,0.24) 0%, rgba(76,175,112,0.10) 46%, transparent 74%)',
            }}
          />
        </div>

        {/* Layer 4: Soft drifting emerald valley fog */}
        <div
          className="absolute inset-0 overflow-hidden eco-parallax-layer"
          style={{ '--depth': 1.15 } as React.CSSProperties}
        >
          <div
            className="eco-mist-a absolute left-[-15%] right-[-15%] bottom-[6%] h-[42%]"
            style={{
              background:
                'radial-gradient(ellipse 58% 52% at 42% 62%, rgba(178,232,196,0.20) 0%, rgba(96,176,132,0.07) 48%, transparent 78%)',
            }}
          />
          <div
            className="eco-mist-b absolute left-[-15%] right-[-15%] top-[28%] h-[34%]"
            style={{
              background:
                'radial-gradient(ellipse 52% 46% at 52% 52%, rgba(205,244,216,0.14) 0%, rgba(76,175,112,0.04) 52%, transparent 80%)',
            }}
          />
        </div>

        {/* Layer 5: Balanced editorial readability scrim (keeps giant tree vivid through the right glass card) */}
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background: darkMode
              ? 'linear-gradient(96deg, rgba(4,18,11,0.78) 0%, rgba(6,24,15,0.48) 44%, rgba(5,20,12,0.34) 70%, rgba(4,15,10,0.56) 100%), linear-gradient(180deg, rgba(5,20,12,0.42) 0%, rgba(5,18,12,0.12) 45%, rgba(3,12,8,0.68) 100%)'
              : 'linear-gradient(96deg, rgba(6,24,15,0.68) 0%, rgba(8,30,19,0.38) 44%, rgba(7,26,16,0.22) 70%, rgba(5,20,12,0.42) 100%), linear-gradient(180deg, rgba(6,24,15,0.32) 0%, rgba(6,22,14,0.08) 45%, rgba(4,16,10,0.58) 100%)',
          }}
        />

        {/* Layer 6: Subtle falling emerald leaves (rest offscreen above top edge) */}
        <div className="absolute inset-0 overflow-hidden">
          {FALLING_LEAVES.map((leaf, idx) => (
            <span
              key={idx}
              className={`${leaf.variant === 'a' ? 'eco-leaf-fall-a' : 'eco-leaf-fall-b'} ${
                leaf.mobile ? 'block' : 'hidden sm:block'
              } absolute -top-12 opacity-0`}
              style={
                {
                  left: leaf.left,
                  width: `${leaf.size}px`,
                  height: `${leaf.size}px`,
                  '--leaf-dur': leaf.dur,
                  '--leaf-delay': leaf.delay,
                  '--leaf-sway': leaf.sway,
                  '--leaf-scale': leaf.scale,
                  '--leaf-opacity': leaf.opacity,
                } as React.CSSProperties
              }
            >
              <svg viewBox="0 0 24 24" fill="none" className="w-full h-full drop-shadow-[0_2px_6px_rgba(0,0,0,0.3)]">
                <path
                  d="M20.5 3.5C13 3.2 6.8 6.8 5.2 14.5c-.2 1.1-.2 2.2.1 3.1 1 .1 2.2-.1 3.4-.5 6.8-2.2 11.5-6.9 11.8-13.6Z"
                  fill={leaf.color}
                />
                <path
                  d="M6.2 17.5C9.4 13.7 13.5 9.8 18.8 5.7"
                  stroke="#E7FFD0"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  opacity="0.65"
                />
              </svg>
            </span>
          ))}
        </div>

        {/* Layer 7: Subtle floating fireflies / glowing forest particles */}
        <div
          className="hidden sm:block absolute inset-0 overflow-hidden eco-parallax-layer"
          style={{ '--depth': 1.45 } as React.CSSProperties}
        >
          {FIREFLIES.map((dot, idx) => (
            <span
              key={idx}
              className="eco-firefly absolute rounded-full"
              style={
                {
                  left: dot.left,
                  top: dot.top,
                  width: `${dot.size * 3.4}px`,
                  height: `${dot.size * 3.4}px`,
                  background: dot.warm
                    ? 'radial-gradient(circle, rgba(226,255,148,0.95) 0%, rgba(182,244,92,0.32) 38%, transparent 72%)'
                    : 'radial-gradient(circle, rgba(167,248,196,0.92) 0%, rgba(76,195,122,0.28) 40%, transparent 72%)',
                  '--ff-dur': dot.dur,
                  '--ff-delay': dot.delay,
                  '--ff-dx': dot.dx,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        {/* Layer 8: Soft swaying foreground corner foliage shadow accent (desktop only) */}
        <div
          className="hidden lg:block eco-leaf-sway absolute -bottom-8 -left-8 w-56 h-36 opacity-55"
          style={{
            background:
              'radial-gradient(ellipse 68% 60% at 15% 95%, rgba(8,36,20,0.92) 0%, rgba(18,74,38,0.42) 50%, transparent 80%)',
          }}
        />
      </div>

      {/* Foreground Page Content */}
      <div className="relative z-10 min-h-screen w-full flex flex-col">{children}</div>
    </div>
  );
}

export function AuthHeroHeader() {
  return (
    <div className="flex items-center gap-3.5 sm:gap-5 pr-14 eco-logo-reveal" style={{ animationDelay: '60ms' }}>
      <EcoBrandMark light />
      <span className="hidden sm:block h-5 w-px bg-white/25 shrink-0" aria-hidden="true" />
      <span
        className="hidden sm:inline-flex items-center gap-2 text-[11px] sm:text-[12px] font-semibold text-white/92 tracking-[0.14em] uppercase"
      >
        <EcoSmallLeafIcon className="w-3.5 h-3.5 text-[#98F54E] drop-shadow-[0_0_8px_rgba(152,245,78,0.65)] shrink-0" />
        <span>Carbon Intelligence</span>
      </span>
    </div>
  );
}

export function AuthHeroPillars({ className = '' }: { className?: string }) {
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 ${className}`}>
      {PILLARS.map(({ title, subtitle, Icon }, idx) => (
        <div
          key={title}
          className="eco-fade-up group flex items-center gap-2.5 px-3 py-2.5 rounded-2xl bg-[#0B2618]/50 backdrop-blur-md border border-white/18 hover:border-[#9AF55A]/45 hover:bg-[#0D2E1D]/62 shadow-[0_10px_28px_-14px_rgba(0,0,0,0.55)] transition-all duration-300"
          style={{ animationDelay: `${840 + idx * 90}ms` }}
        >
          <div className="w-8 h-8 rounded-xl bg-[#9AF55A]/14 border border-[#9AF55A]/28 flex items-center justify-center shrink-0 text-[#9AF55A] group-hover:scale-105 transition-transform duration-300">
            <Icon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-[13.5px] font-semibold text-white leading-tight whitespace-nowrap">
              {title}
            </div>
            <div className="text-[11px] text-white/78 leading-tight mt-0.5 whitespace-nowrap">
              {subtitle}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AuthHeroContent() {
  return (
    <div className="max-w-[640px] space-y-4 sm:space-y-5 lg:space-y-6">
      <h2
        className="font-display text-[32px] sm:text-[44px] xl:text-[52px] font-semibold leading-[1.08] tracking-[-0.025em] text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.35)] text-balance"
        aria-label="Clarity over every trip, meal, and kilowatt."
      >
        {HEADLINE_WORDS.map((word, index) => (
          <React.Fragment key={`${word}-${index}`}>
            <span className="inline-block overflow-hidden align-bottom pb-[0.08em] -mb-[0.08em]">
              <span
                className="eco-word-reveal"
                style={{ animationDelay: `${220 + index * 65}ms` }}
                aria-hidden="true"
              >
                {word}
              </span>
            </span>{' '}
          </React.Fragment>
        ))}
        <span className="inline-block overflow-hidden align-bottom pb-[0.08em] -mb-[0.08em] pr-1">
          <span
            className="eco-word-reveal italic font-semibold text-[#A4F75D] drop-shadow-[0_0_24px_rgba(154,245,84,0.42)]"
            style={{ animationDelay: `${220 + HEADLINE_WORDS.length * 65}ms` }}
            aria-hidden="true"
          >
            kilowatt.
          </span>
        </span>
      </h2>

      <p
        className="eco-fade-up text-[14px] sm:text-[15.5px] text-white/88 leading-relaxed max-w-[50ch] drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
        style={{ animationDelay: '700ms' }}
      >
        Track daily activities, manage rolling carbon budgets, and monitor long-term progress in a private workspace powered by Cloud Firestore.
      </p>

      {/* Three Glassmorphic Pillar Cards (shown inline on tablet/desktop; placed below login card on phones) */}
      <AuthHeroPillars className="hidden sm:grid" />
    </div>
  );
}

export function AuthHeroFooter() {
  return (
    <div
      className="eco-fade-up inline-flex items-center gap-2 text-[12px] text-white/78"
      style={{ animationDelay: '1080ms' }}
    >
      <EcoSmallLeafIcon className="w-4 h-4 text-[#9AF55A] drop-shadow-[0_0_8px_rgba(154,245,90,0.5)] shrink-0" />
      <span>EcoTrack · Smart Carbon Footprint Tracker</span>
    </div>
  );
}
