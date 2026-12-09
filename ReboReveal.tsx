import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Cairo';

// Font is fetched at render time by @remotion/google-fonts, which blocks the
// frame until the Arabic glyphs are actually loaded. Without this the headless
// Chrome on a CI runner has no Arabic font and renders empty boxes.
const {fontFamily} = loadFont('normal', {
  weights: ['700', '900'],
  subsets: ['arabic'],
});

const BEIGE_TOP = '#F8F1E6';
const BEIGE_BOTTOM = '#EADBC4';
const MAROON = '#7A1F2B';
const MAROON_DEEP = '#53131D';
const CREAM = '#FCF6ED';

const Rings: React.FC<{frame: number}> = ({frame}) => {
  const scale = 1 + frame * 0.0006;
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
      {[760, 1040, 1320, 1600].map((size, i) => (
        <div
          key={size}
          style={{
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: '50%',
            border: '1.5px solid rgba(122, 31, 43, 0.07)',
            transform: `scale(${scale + i * 0.004})`,
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

export const ReboReveal: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const card = spring({frame: frame - 6, fps, config: {damping: 17, mass: 0.9, stiffness: 90}});
  const word = spring({frame: frame - 14, fps, config: {damping: 15, mass: 0.8, stiffness: 70}});
  const tag = spring({frame: frame - 58, fps, config: {damping: 20, mass: 0.9, stiffness: 80}});
  const rule = spring({frame: frame - 74, fps, config: {damping: 22, stiffness: 55}});
  const date = spring({frame: frame - 112, fps, config: {damping: 20, stiffness: 70}});
  const dots = [0, 1, 2].map((i) =>
    spring({frame: frame - (44 + i * 6), fps, config: {damping: 15, stiffness: 95}})
  );
  const pulse = (i: number) =>
    0.55 + 0.35 * Math.sin((frame / fps) * Math.PI * 1.5 - i * 0.8);

  const drift = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(170deg, ${BEIGE_TOP} 0%, ${BEIGE_BOTTOM} 100%)`,
      }}
    >
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at 22% 12%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 55%)',
        }}
      />
      <Rings frame={frame} />

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          transform: `scale(${1 + drift * 0.018}) translateY(${drift * -14}px)`,
        }}
      >
        <div
          style={{
            width: 760,
            height: 760,
            borderRadius: 215,
            background: MAROON,
            boxShadow: '0 44px 96px rgba(83, 19, 29, 0.26)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            overflow: 'hidden',
            opacity: card,
            transform: `scale(${0.9 + card * 0.1}) rotate(${(1 - card) * -2.2}deg)`,
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              paddingBottom: 0,
            }}
          >
            <div
              style={{
                padding: '0 40px',
                clipPath: `inset(0% 0% ${(1 - word) * 100}% 0%)`,
                transform: `translateY(${(1 - word) * 90}px)`,
              }}
            >
              <span
                style={{
                  fontFamily,
                  fontWeight: 900,
                  fontSize: 300,
                  lineHeight: 1.05,
                  color: CREAM,
                  display: 'block',
                  direction: 'rtl',
                }}
              >
                ريبو
              </span>
            </div>
            <div style={{display: 'flex', gap: 20, marginTop: 96}}>
              {dots.map((d, i) => (
                <div
                  key={i}
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: '50%',
                    background: CREAM,
                    opacity: d * pulse(i),
                    transform: `scale(${0.6 + d * 0.4})`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: 96,
            opacity: tag,
            transform: `translateY(${(1 - tag) * 36}px)`,
          }}
        >
          <span
            style={{
              fontFamily,
              fontWeight: 700,
              fontSize: 78,
              lineHeight: 1.4,
              color: MAROON_DEEP,
              direction: 'rtl',
              display: 'block',
            }}
          >
            ذكاء بإحساس بشري
          </span>
        </div>

        <div
          style={{
            marginTop: 52,
            width: 280,
            height: 3,
            background: MAROON,
            opacity: 0.35 * rule,
            transform: `scaleX(${rule})`,
            transformOrigin: 'right center',
          }}
        />

        <div
          style={{
            marginTop: 44,
            opacity: 0.6 * date,
            transform: `translateY(${(1 - date) * 24}px)`,
          }}
        >
          <span
            style={{
              fontFamily,
              fontWeight: 700,
              fontSize: 46,
              color: MAROON_DEEP,
              direction: 'rtl',
              display: 'block',
            }}
          >
            بداية ٢٠٢٧
          </span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
