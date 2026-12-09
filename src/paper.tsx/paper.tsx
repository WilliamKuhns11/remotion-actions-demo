import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {inkFamily, serifFamily} from './fonts';
import {CANVAS, PaletteId, SAFE} from './spec';

/**
 * The print language. Everything here is a printing-press artefact, not a
 * screen effect: paper stock, a sheet with a torn edge, one ink colour plus a
 * single brass overprint, a halftone screen, grain, and registration marks.
 *
 * The rules these primitives enforce are written down in IDENTITY.md.
 */

export type Stock = {
  paper: string;
  paperDeep: string;
  table: string;
  ink: string;
  inkDeep: string;
  brass: string;
  muted: string;
};

export const STOCKS: Record<PaletteId, Stock> = {
  'maroon-cream': {
    paper: '#F1E5CE',
    paperDeep: '#E4D2B2',
    table: '#BFA983',
    ink: '#7A1F2B',
    inkDeep: '#53131D',
    brass: '#C08A3A',
    muted: 'rgba(83,19,29,0.82)',
  },
  sand: {
    paper: '#E9D6B4',
    paperDeep: '#DCC39B',
    table: '#B49C74',
    ink: '#6B2028',
    inkDeep: '#4A1219',
    brass: '#B07C2E',
    muted: 'rgba(74,18,25,0.82)',
  },
  'cream-maroon': {
    paper: '#6E1B26',
    paperDeep: '#57131C',
    table: '#3A0C12',
    ink: '#F3E7D1',
    inkDeep: '#E0CDAC',
    brass: '#D0A05C',
    muted: 'rgba(243,231,209,0.84)',
  },
  'deep-night': {
    paper: '#241B18',
    paperDeep: '#1A1311',
    table: '#0C0908',
    ink: '#EFE0C6',
    inkDeep: '#D6C2A0',
    brass: '#C9924A',
    muted: 'rgba(239,224,198,0.8)',
  },
};

/* ---------- deterministic noise ---------- */

const mulberry = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** A sheet edge that was cut by a machine that needed adjusting. */
export const decklePath = (w: number, h: number, seed: number, amp: number) => {
  const rand = mulberry(seed);
  const corners: [number, number][] = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
  const parts: string[] = [];
  for (let i = 0; i < 4; i++) {
    const [x1, y1] = corners[i];
    const [x2, y2] = corners[(i + 1) % 4];
    const len = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(6, Math.round(len / 88));
    const nx = (y2 - y1) / len;
    const ny = -(x2 - x1) / len;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const off = (rand() - 0.5) * 2 * amp;
      const x = x1 + (x2 - x1) * t + nx * off;
      const y = y1 + (y2 - y1) * t + ny * off;
      parts.push(`${s === 0 && i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
    }
  }
  return `${parts.join(' ')} Z`;
};

/** A rule drawn by hand, not by a ruler. */
export const roughRulePath = (w: number, seed = 3, amp = 1.6) => {
  const rand = mulberry(seed);
  const steps = 9;
  let d = `M0,${((rand() - 0.5) * amp).toFixed(1)}`;
  for (let i = 1; i <= steps; i++) {
    d += ` L${((w * i) / steps).toFixed(1)},${((rand() - 0.5) * 2 * amp).toFixed(1)}`;
  }
  return d;
};

const GRAIN = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="4" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="320" height="320" filter="url(#g)"/></svg>`
);

/**
 * SVG filters that give ink its edge: type and stamps are pushed around by a
 * pixel or two so nothing lands as a perfect vector shape.
 */
export const InkFilters: React.FC = () => (
  <svg width={0} height={0} style={{position: 'absolute'}}>
    <defs>
      <filter id="ink-bite" x="-30%" y="-30%" width="160%" height="160%">
        <feTurbulence type="fractalNoise" baseFrequency="0.86" numOctaves="3" seed="11" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="1.7" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id="ink-bite-hard" x="-30%" y="-30%" width="160%" height="160%">
        <feTurbulence type="fractalNoise" baseFrequency="0.62" numOctaves="3" seed="23" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
);

/* ---------- motion: ink arrives in passes, never eases ---------- */

export const usePress = () => {
  const frame = useCurrentFrame();
  const {durationInFrames, fps} = useVideoConfig();
  const beat = (fraction: number) => Math.round(durationInFrames * fraction);
  /** One pass of the press: nothing, then a thin first hit, then full ink. */
  const pass = (fraction: number) => {
    const s = beat(fraction);
    if (frame < s) return 0;
    if (frame < s + 1) return 0.45;
    return 1;
  };
  /** Mechanical settle: hard start, two or three frames of movement, no bounce. */
  const settle = (fraction: number, dur = 3) => {
    const s = beat(fraction);
    if (frame < s) return 0;
    return Math.min(1, (frame - s) / dur);
  };
  /** Movement that steps rather than glides, like a sheet fed in stops. */
  const steps = (fraction: number, count = 4) => {
    const s = beat(fraction);
    if (frame < s) return 0;
    const t = Math.min(1, (frame - s) / Math.max(1, durationInFrames - s));
    return Math.ceil(t * count) / count;
  };
  return {frame, fps, beat, pass, settle, steps, durationInFrames};
};

/* ---------- the printed page ---------- */

const RegMark: React.FC<{color: string; size?: number}> = ({color, size = 26}) => (
  <svg width={size} height={size} viewBox="0 0 26 26">
    <line x1="13" y1="0" x2="13" y2="26" stroke={color} strokeWidth="1.4" />
    <line x1="0" y1="13" x2="26" y2="13" stroke={color} strokeWidth="1.4" />
    <circle cx="13" cy="13" r="7.5" fill="none" stroke={color} strokeWidth="1.2" />
  </svg>
);

export const PaperStage: React.FC<{
  stock: Stock;
  inset?: number;
  tilt?: number;
  marks?: boolean;
  sheet?: string;
  screen?: React.ReactNode;
  enter?: number;
  children: React.ReactNode;
}> = ({stock, inset = 30, tilt = -0.32, marks = true, sheet, screen, enter = 1, children}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const drift = frame / Math.max(1, durationInFrames);
  const w = CANVAS.width - inset * 2;
  const h = CANVAS.height - inset * 2;
  const edge = decklePath(w, h, 17, 4.5);
  const shadow = decklePath(w, h, 41, 6.5);
  const rotation = tilt + drift * 0.16;

  return (
    <AbsoluteFill style={{background: stock.table}}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 32% 16%, ${stock.paperDeep} 0%, ${stock.table} 82%)`,
        }}
      />
      <AbsoluteFill
        style={{
          transform: `translate(${inset}px, ${inset}px) rotate(${rotation}deg) scale(${
            1 + (1 - Math.min(1, Math.max(0, enter))) * 0.05
          })`,
          transformOrigin: 'center center',
        }}
      >
        <svg width={w} height={h} style={{position: 'absolute', left: 0, top: 0}}>
          <path d={shadow} fill={stock.inkDeep} opacity={0.16} transform="translate(5,7)" />
          <path d={edge} fill={sheet ?? stock.paper} />
        </svg>
        <AbsoluteFill style={{overflow: 'hidden', borderRadius: 4}}>
          <AbsoluteFill
            style={{
              backgroundImage: `url("data:image/svg+xml,${GRAIN}")`,
              backgroundSize: '320px 320px',
              backgroundPosition: `${(frame * 41) % 320}px ${(frame * 67) % 320}px`,
              opacity: 0.19,
              mixBlendMode: 'multiply',
            }}
          />
        </AbsoluteFill>
        {screen ? (
          <AbsoluteFill style={{overflow: 'hidden'}}>
            <div style={{position: 'absolute', inset: -220, transform: 'rotate(12deg)'}}>{screen}</div>
          </AbsoluteFill>
        ) : null}
        {marks ? (
          <>
            <div style={{position: 'absolute', left: 34, top: 34, opacity: 0.3}}>
              <RegMark color={stock.ink} />
            </div>
            <div style={{position: 'absolute', right: 34, top: 34, opacity: 0.3}}>
              <RegMark color={stock.ink} />
            </div>
            <div style={{position: 'absolute', left: 34, bottom: 34, opacity: 0.3}}>
              <RegMark color={stock.ink} />
            </div>
            <div style={{position: 'absolute', right: 34, bottom: 34, opacity: 0.3}}>
              <RegMark color={stock.ink} />
            </div>
          </>
        ) : null}
        <AbsoluteFill
          style={{
            paddingTop: SAFE.top - inset,
            paddingBottom: SAFE.bottom - inset,
            paddingLeft: SAFE.sides - inset,
            paddingRight: SAFE.sides - inset,
          }}
        >
          <div
            style={{
              width: CANVAS.width - SAFE.sides * 2,
              height: CANVAS.height - SAFE.top - SAFE.bottom,
              display: 'flex',
              flexDirection: 'column',
              direction: 'rtl',
              position: 'relative',
            }}
          >
            {children}
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** The dot screen. Two densities so the ink looks screened, not tinted. */
export const Halftone: React.FC<{
  stock: Stock;
  placement?: 'top' | 'bottom';
  strength?: number;
}> = ({stock, placement = 'top', strength = 1}) => {
  const top = placement === 'top';
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: top ? 0 : undefined,
          bottom: top ? undefined : 0,
          height: 900,
          backgroundImage: `radial-gradient(${stock.ink} 0 2.4px, rgba(0,0,0,0) 2.6px)`,
          backgroundSize: '15px 15px',
          opacity: 0.2 * strength,
          mixBlendMode: 'multiply',
          WebkitMaskImage: `linear-gradient(${top ? 'to bottom' : 'to top'}, rgba(0,0,0,0.95), rgba(0,0,0,0))`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: top ? 420 : undefined,
          bottom: top ? undefined : 420,
          height: 900,
          backgroundImage: `radial-gradient(${stock.ink} 0 1.3px, rgba(0,0,0,0) 1.5px)`,
          backgroundSize: '10px 10px',
          opacity: 0.13 * strength,
          mixBlendMode: 'multiply',
          WebkitMaskImage: `linear-gradient(${top ? 'to bottom' : 'to top'}, rgba(0,0,0,0.9), rgba(0,0,0,0))`,
        }}
      />
    </AbsoluteFill>
  );
};

/** Rubber stamp: double rule, sitting crooked on the sheet. */
export const Stamp: React.FC<{
  stock: Stock;
  label: string;
  line?: string;
  size?: number;
  tilt?: number;
  progress?: number;
}> = ({stock, label, line, size = 54, tilt = 7, progress = 1}) => {
  const settle = Math.min(1, Math.max(0, progress));
  const punch = 1 + (1 - settle) * 0.3;
  return (
    <div
      style={{
        transform: `rotate(${tilt}deg) scale(${punch})`,
        opacity: settle === 0 ? 0 : 1,
        display: 'inline-block',
        filter: 'url(#ink-bite-hard)',
      }}
    >
      <div
        style={{
          border: `5px solid ${stock.ink}`,
          boxShadow: `inset 0 0 0 4px ${stock.paper}, inset 0 0 0 6px ${stock.ink}`,
          padding: '20px 40px 22px',
          display: 'inline-flex',
          flexDirection: 'column',
          alignItems: 'center',
          opacity: 0.86,
        }}
      >
        <span
          style={{
            fontFamily: serifFamily,
            fontWeight: 700,
            fontSize: size,
            lineHeight: 1.55,
            color: stock.ink,
            whiteSpace: 'nowrap',
            display: 'block',
          }}
        >
          {label}
        </span>
        {line ? (
          <span
            style={{
              fontFamily: serifFamily,
              fontWeight: 400,
              fontSize: Math.round(size * 0.5),
              lineHeight: 1.5,
              color: stock.ink,
              opacity: 0.9,
              whiteSpace: 'nowrap',
              display: 'block',
              marginTop: 2,
            }}
          >
            {line}
          </span>
        ) : null}
      </div>
    </div>
  );
};

/** Brass overprint: the second pass through the press, always off-register. */
export const Overprint: React.FC<{
  stock: Stock;
  progress: number;
  offset?: [number, number];
  children: React.ReactNode;
}> = ({stock, progress, offset = [6, -5], children}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      color: stock.brass,
      opacity: progress * 0.55,
      mixBlendMode: 'multiply',
      transform: `translate(${offset[0]}px, ${offset[1]}px)`,
      filter: 'url(#ink-bite)',
      pointerEvents: 'none',
    }}
  >
    {children}
  </div>
);
