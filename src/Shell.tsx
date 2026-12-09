import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {fontFamily} from './fonts';
import {CANVAS, Palette, SAFE} from './spec';

const Rings: React.FC<{color: string; frame: number}> = ({color, frame}) => {
  const drift = 1 + frame * 0.0006;
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
      {[820, 1120, 1420, 1720].map((size, i) => (
        <div
          key={size}
          style={{
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: '50%',
            border: `1.5px solid ${color}`,
            transform: `scale(${drift + i * 0.004})`,
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

/**
 * The fixed part of every video: background, brand glow, the Shorts safe area
 * and the brand lockup. Templates only draw inside the safe box.
 */
export const Shell: React.FC<{
  palette: Palette;
  rings?: boolean;
  children: React.ReactNode;
}> = ({palette, rings = true, children}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const drift = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{background: `linear-gradient(170deg, ${palette.bg[0]} 0%, ${palette.bg[1]} 100%)`}}
    >
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 24% 12%, ${palette.glow} 0%, rgba(255,255,255,0) 58%)`,
        }}
      />
      {rings ? (
        <div style={{opacity: 0.16}}>
          <Rings color={palette.muted} frame={frame} />
        </div>
      ) : null}
      <AbsoluteFill
        style={{
          paddingTop: SAFE.top,
          paddingBottom: SAFE.bottom,
          paddingLeft: SAFE.sides,
          paddingRight: SAFE.sides,
          transform: `scale(${1 + drift * 0.016}) translateY(${drift * -12}px)`,
        }}
      >
        <div
          style={{
            width: CANVAS.width - SAFE.sides * 2,
            height: CANVAS.height - SAFE.top - SAFE.bottom,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            direction: 'rtl',
          }}
        >
          {children}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const BrandLockup: React.FC<{
  palette: Palette;
  brand: string;
  note?: string;
  progress: number;
}> = ({palette, brand, note, progress}) => (
  <div
    style={{
      position: 'absolute',
      bottom: SAFE.bottom - 120,
      right: SAFE.sides,
      left: SAFE.sides,
      display: 'flex',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      opacity: progress,
      direction: 'rtl',
    }}
  >
    <span
      style={{
        fontFamily,
        fontWeight: 900,
        fontSize: 40,
        color: palette.ink,
        letterSpacing: 0,
      }}
    >
      {brand}
    </span>
    {note ? (
      <span style={{fontFamily, fontWeight: 700, fontSize: 32, color: palette.muted}}>
        {note}
      </span>
    ) : null}
  </div>
);
