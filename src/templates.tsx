import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {fontFamily} from './fonts';
import {BrandLockup, Shell} from './Shell';
import {CANVAS, Palette, SAFE, Spec, layoutText} from './spec';

const BOX_W = CANVAS.width - SAFE.sides * 2;

const useBeats = () => {
  const {durationInFrames, fps} = useVideoConfig();
  const at = (fraction: number) => Math.round(durationInFrames * fraction);
  const rise = (fraction: number, config = {damping: 16, stiffness: 90, mass: 0.9}) =>
    spring({frame: useCurrentFrame() - at(fraction), fps, config});
  return {at, rise, fps, durationInFrames};
};

const MaskLine: React.FC<{progress: number; children: React.ReactNode}> = ({progress, children}) => (
  <div style={{overflow: 'hidden', paddingBottom: 6}}>
    <div style={{transform: `translateY(${(1 - progress) * 100}%)`}}>{children}</div>
  </div>
);

const Headline: React.FC<{
  text: string;
  palette: Palette;
  size: number;
  maxLines: number;
  align?: 'right' | 'center';
}> = ({text, palette, size, maxLines, align = 'right'}) => {
  const {lines, fontSize} = layoutText(text, {
    maxWidth: BOX_W,
    maxLines,
    maxSize: size,
    minSize: Math.round(size * 0.45),
  });
  return (
    <div style={{textAlign: align, direction: 'rtl'}}>
      {lines.map((line, i) => (
        <div
          key={i}
          style={{
            fontFamily,
            fontWeight: 900,
            fontSize,
            lineHeight: 1.28,
            color: palette.ink,
          }}
        >
          {line}
        </div>
      ))}
    </div>
  );
};

/* 1. Brand reveal: the mark card, then the message under it. Announcements. */
export const BrandReveal: React.FC<{spec: Spec; palette: Palette}> = ({spec, palette}) => {
  const {rise} = useBeats();
  const card = rise(0.02, {damping: 17, stiffness: 90, mass: 0.9});
  const word = rise(0.08, {damping: 15, stiffness: 70, mass: 0.8});
  const line = rise(0.26, {damping: 18, stiffness: 80});
  const sub = rise(0.4, {damping: 20, stiffness: 80});
  const rule = rise(0.5, {damping: 22, stiffness: 55});
  const lockup = rise(0.6, {damping: 20, stiffness: 60});
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const dots = [0, 1, 2].map((i) => rise(0.2 + i * 0.025, {damping: 15, stiffness: 95}));
  const pulse = (i: number) => 0.55 + 0.35 * Math.sin((frame / fps) * Math.PI * 1.5 - i * 0.8);
  const mark = layoutText(spec.brand, {maxWidth: 600, maxLines: 1, maxSize: 300, minSize: 140});
  const head = layoutText(spec.headline, {maxWidth: BOX_W, maxLines: 2, maxSize: 76, minSize: 44});

  return (
    <Shell palette={palette}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <div
          style={{
            width: 700,
            height: 700,
            borderRadius: 200,
            background: palette.accent,
            boxShadow: `0 44px 96px ${palette.bg[1]}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            overflow: 'hidden',
            opacity: card,
            transform: `scale(${0.9 + card * 0.1}) rotate(${(1 - card) * -2.2}deg)`,
          }}
        >
          <MaskLine progress={word}>
            <span
              style={{
                fontFamily,
                fontWeight: 900,
                fontSize: mark.fontSize,
                lineHeight: 1.3,
                color: palette.onAccent,
                display: 'block',
                direction: 'rtl',
                whiteSpace: 'nowrap',
              }}
            >
              {mark.lines[0]}
            </span>
          </MaskLine>
          <div style={{display: 'flex', gap: 20, marginTop: 34}}>
            {dots.map((d, i) => (
              <div
                key={i}
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: palette.onAccent,
                  opacity: d * pulse(i),
                  transform: `scale(${0.6 + d * 0.4})`,
                }}
              />
            ))}
          </div>
        </div>

        <div style={{marginTop: 64, opacity: line, transform: `translateY(${(1 - line) * 30}px)`, textAlign: 'center'}}>
          {head.lines.map((l, i) => (
            <div
              key={i}
              style={{fontFamily, fontWeight: 900, fontSize: head.fontSize, lineHeight: 1.3, color: palette.ink}}
            >
              {l}
            </div>
          ))}
        </div>

        {spec.subline ? (
          <div style={{marginTop: 34, opacity: sub, transform: `translateY(${(1 - sub) * 24}px)`, textAlign: 'center'}}>
            <span style={{fontFamily, fontWeight: 700, fontSize: 50, color: palette.muted, direction: 'rtl'}}>
              {spec.subline}
            </span>
          </div>
        ) : null}
        <div
          style={{
            marginTop: 50,
            width: 240,
            height: 3,
            background: palette.accent,
            opacity: 0.4 * rule,
            transform: `scaleX(${rule})`,
            transformOrigin: 'right center',
          }}
        />
      </div>
      <BrandLockup palette={palette} brand={spec.brand} note={spec.note} progress={lockup} />
    </Shell>
  );
};

/* 2. Feature line: kicker, headline lines rising one by one, accent wipe. */
export const FeatureLine: React.FC<{spec: Spec; palette: Palette}> = ({spec, palette}) => {
  const {rise} = useBeats();
  const kicker = rise(0.02, {damping: 18, stiffness: 100});
  const bar = rise(0.12, {damping: 24, stiffness: 50});
  const sub = rise(0.38, {damping: 20, stiffness: 80});
  const lockup = rise(0.5, {damping: 20, stiffness: 60});
  const {lines, fontSize} = layoutText(spec.headline, {
    maxWidth: BOX_W,
    maxLines: 3,
    maxSize: 150,
    minSize: 84,
  });

  return (
    <Shell palette={palette}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-end'}}>
        <div
          style={{
            opacity: kicker,
            transform: `translateY(${(1 - kicker) * 24}px)`,
            background: palette.accent,
            borderRadius: 999,
            padding: '18px 40px',
            marginBottom: 54,
          }}
        >
          <span style={{fontFamily, fontWeight: 900, fontSize: 40, color: palette.onAccent}}>
            {spec.kicker ?? spec.brand}
          </span>
        </div>
        <div style={{direction: 'rtl', textAlign: 'right'}}>
          {lines.map((line, i) => (
            <MaskLine key={i} progress={rise(0.16 + i * 0.08, {damping: 18, stiffness: 70})}>
              <span
                style={{
                  fontFamily,
                  fontWeight: 900,
                  fontSize,
                  lineHeight: 1.3,
                  color: palette.ink,
                  display: 'block',
                }}
              >
                {line}
              </span>
            </MaskLine>
          ))}
        </div>
        <div
          style={{
            marginTop: 44,
            width: 240,
            height: 8,
            borderRadius: 8,
            background: palette.accent,
            transform: `scaleX(${bar})`,
            transformOrigin: 'right center',
          }}
        />
        {spec.subline ? (
          <div
            style={{
              marginTop: 48,
              maxWidth: BOX_W - 40,
              opacity: sub,
              transform: `translateY(${(1 - sub) * 30}px)`,
            }}
          >
            <span style={{fontFamily, fontWeight: 700, fontSize: 54, lineHeight: 1.5, color: palette.muted}}>
              {spec.subline}
            </span>
          </div>
        ) : null}
      </div>
      <BrandLockup palette={palette} brand={spec.brand} note={spec.note} progress={lockup} />
    </Shell>
  );
};

/* 3. Chat bubble: the message arrives, then the answer. Chat-shaped topics. */
export const ChatBubble: React.FC<{spec: Spec; palette: Palette}> = ({spec, palette}) => {
  const {rise} = useBeats();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const bubble = rise(0.06, {damping: 15, stiffness: 80});
  const textIn = rise(0.26, {damping: 18, stiffness: 90});
  const reply = rise(0.5, {damping: 15, stiffness: 85});
  const lockup = rise(0.62, {damping: 20, stiffness: 60});
  const kicker = rise(0.0, {damping: 18, stiffness: 100});
  const {lines, fontSize} = layoutText(spec.headline, {
    maxWidth: 640,
    maxLines: 2,
    maxSize: 108,
    minSize: 60,
  });

  return (
    <Shell palette={palette} rings={false}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-start'}}>
        <div
          style={{
            alignSelf: 'flex-start',
            marginBottom: 44,
            padding: '14px 34px',
            borderRadius: 999,
            border: `2px solid ${palette.muted}`,
            opacity: kicker,
            transform: `translateY(${(1 - kicker) * 18}px)`,
          }}
        >
          <span style={{fontFamily, fontWeight: 900, fontSize: 34, color: palette.muted}}>
            {spec.kicker ?? spec.brand}
          </span>
        </div>
        <div
          style={{
            alignSelf: 'flex-start',
            background: palette.ink,
            color: palette.bg[0],
            borderRadius: '64px 64px 64px 14px',
            padding: '56px 60px',
            maxWidth: 740,
            opacity: bubble,
            transform: `translateX(${(1 - bubble) * 120}px) scale(${0.92 + bubble * 0.08})`,
            boxShadow: `0 30px 70px rgba(0,0,0,0.18)`,
          }}
        >
          <div style={{direction: 'rtl', textAlign: 'right'}}>
            {lines.map((line, i) => (
              <div
                key={i}
                style={{
                  fontFamily,
                  fontWeight: 700,
                  fontSize,
                  lineHeight: 1.5,
                  color: palette.bg[0],
                  opacity: interpolate(frame, [0, 1], [0, 1]) * textIn,
                  transform: `translateY(${(1 - textIn) * 16}px)`,
                }}
              >
                {line}
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            alignSelf: 'flex-start',
            marginTop: 40,
            background: palette.accent,
            borderRadius: '64px 64px 14px 64px',
            padding: '40px 52px',
            maxWidth: 888,
            opacity: reply,
            transform: `translateX(${(1 - reply) * 120}px)`,
          }}
        >
          <span
            style={{
              fontFamily,
              fontWeight: 900,
              fontSize: 52,
              lineHeight: 1.5,
              color: palette.onAccent,
              direction: 'rtl',
            }}
          >
            {spec.subline ?? spec.brand}
          </span>
        </div>

        <div style={{display: 'flex', gap: 14, marginTop: 34, marginRight: 12, opacity: reply * 0.7}}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                width: 16,
                height: 16,
                borderRadius: '50%',
                background: palette.ink,
                opacity: 0.35 + 0.5 * Math.max(0, Math.sin((frame / fps) * 3 - i * 0.9)),
              }}
            />
          ))}
        </div>
      </div>
      <BrandLockup palette={palette} brand={spec.brand} note={spec.note} progress={lockup} />
    </Shell>
  );
};

/* 4. Stat card: one number, one claim. Speed, counts, percentages. */
export const StatCard: React.FC<{spec: Spec; palette: Palette}> = ({spec, palette}) => {
  const {rise} = useBeats();
  const value = rise(0.05, {damping: 13, stiffness: 90, mass: 0.9});
  const label = rise(0.2, {damping: 18, stiffness: 85});
  const bar = rise(0.32, {damping: 22, stiffness: 55});
  const sub = rise(0.42, {damping: 20, stiffness: 80});
  const lockup = rise(0.55, {damping: 20, stiffness: 60});
  const stat = spec.stat ?? {value: '', label: spec.headline};
  const fitted = layoutText(stat.value, {maxWidth: 880, maxLines: 1, maxSize: 360, minSize: 110});
  const labelFit = layoutText(stat.label, {maxWidth: 820, maxLines: 2, maxSize: 84, minSize: 44});

  return (
    <Shell palette={palette} rings={false}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center'}}>
        <div
          style={{
            fontFamily,
            fontWeight: 900,
            fontSize: fitted.fontSize,
            lineHeight: 1.15,
            color: palette.accent,
            whiteSpace: 'nowrap',
            transform: `scale(${0.72 + value * 0.28})`,
            opacity: value,
          }}
        >
          {fitted.lines[0] ?? stat.value}
        </div>
        <div style={{marginTop: 24, opacity: label, transform: `translateY(${(1 - label) * 24}px)`, textAlign: 'center'}}>
          {labelFit.lines.map((l, i) => (
            <div
              key={i}
              style={{fontFamily, fontWeight: 900, fontSize: labelFit.fontSize, lineHeight: 1.35, color: palette.ink}}
            >
              {l}
            </div>
          ))}
        </div>
        <div
          style={{
            marginTop: 40,
            width: 260,
            height: 8,
            borderRadius: 8,
            background: palette.accent,
            transform: `scaleX(${bar})`,
          }}
        />
        {spec.subline ? (
          <div style={{marginTop: 44, maxWidth: 760, opacity: sub, transform: `translateY(${(1 - sub) * 24}px)`}}>
            <span style={{fontFamily, fontWeight: 700, fontSize: 54, lineHeight: 1.5, color: palette.muted, direction: 'rtl'}}>
              {spec.subline}
            </span>
          </div>
        ) : null}
      </div>
      <BrandLockup palette={palette} brand={spec.brand} note={spec.note} progress={lockup} />
    </Shell>
  );
};

export const TEMPLATES = {BrandReveal, FeatureLine, ChatBubble, StatCard};
