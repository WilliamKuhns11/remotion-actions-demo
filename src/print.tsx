import React from 'react';
import {displayFamily, fontFamily, serifFamily} from './fonts';
import {
  Halftone,
  InkFilters,
  PaperStage,
  STOCKS,
  Stamp,
  decklePath,
  roughRulePath,
  usePress,
  type Stock,
} from './paper';
import {CANVAS, PaletteId, SAFE, Spec, emWidth, layoutText} from './spec';

const BOX_W = CANVAS.width - SAFE.sides * 2;

const stockOf = (palette: PaletteId) => STOCKS[palette] ?? STOCKS['maroon-cream'];

// Lalezar is condensed: measured at 0.35em per Arabic character at 200px.
// 0.40 keeps a safety margin.
const displayEm = (text: string) =>
  [...text].reduce((w, ch) => w + (ch === ' ' ? 0.3 : 0.4), 0);

/**
 * Poster lettering. Up to three words stack one per line at a single size, so
 * the type can actually get big; longer copy wraps as normal. Either way the
 * block is fitted to both the width and the height it is allowed to take.
 */
const posterLayout = (
  text: string,
  opts: {maxWidth: number; maxHeight: number; maxSize: number; minSize: number}
) => {
  const {maxWidth, maxHeight, maxSize, minSize} = opts;
  const words = text.trim().split(/\s+/).filter(Boolean);
  const fit = (lines: string[]) => {
    const widest = Math.max(...lines.map(displayEm), 0.1);
    const byWidth = (maxWidth * 0.96) / widest;
    const byHeight = maxHeight / (lines.length * 1.4);
    return Math.max(minSize, Math.min(maxSize, Math.floor(Math.min(byWidth, byHeight))));
  };
  if (words.length > 0 && words.length <= 3) {
    return {lines: words, fontSize: fit(words)};
  }
  const wrapped = layoutText(text, {maxWidth, maxLines: 3, maxSize, minSize});
  return {lines: wrapped.lines, fontSize: Math.min(wrapped.fontSize, fit(wrapped.lines))};
};

/** Hard press-pass reveal: no fade, no bounce, no ease tail. */
const Land: React.FC<{
  progress: number;
  rise?: number;
  tilt?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({progress, rise = 0, tilt = 0, children, style}) => {
  const t = Math.min(1, progress);
  return (
    <div
      style={{
        opacity: progress > 0 ? 1 : 0,
        transform: `translateY(${(1 - t) * rise}px) rotate(${(1 - t) * tilt}deg)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** One line of poster type with its brass pass sitting off-register behind it. */
const InkedLine: React.FC<{
  line: string;
  fontSize: number;
  stock: Stock;
  ink: number;
  brass: number;
  shift: number;
}> = ({line, fontSize, stock, ink, brass, shift}) => (
  <div style={{position: 'relative', whiteSpace: 'nowrap'}}>
    {brass > 0 ? (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          color: stock.brass,
          opacity: brass * 0.92,
          mixBlendMode: 'multiply',
          transform: 'translate(8px, -6px) rotate(0.3deg)',
          fontFamily: displayFamily,
          fontWeight: 400,
          fontSize,
          lineHeight: 1.4,
          whiteSpace: 'nowrap',
        }}
      >
        {line}
      </div>
    ) : null}
    <div
      style={{
        fontFamily: displayFamily,
        fontWeight: 400,
        fontSize,
        lineHeight: 1.4,
        color: stock.ink,
        opacity: ink,
        transform: `translateY(${(1 - shift) * 14}px)`,
        filter: 'url(#ink-bite)',
        WebkitTextStroke: `${Math.max(1, Math.round(fontSize * 0.008))}px ${stock.ink}`,
        whiteSpace: 'nowrap',
      }}
    >
      {line}
    </div>
  </div>
);

/* 5. Print poster: the statement, set in big Arabic lettering on paper. */
export const PrintPoster: React.FC<{spec: Spec; palette?: unknown}> = ({spec}) => {
  const stock = stockOf(spec.palette);
  const {pass, settle, steps} = usePress();
  const hero = posterLayout(spec.headline, {
    maxWidth: BOX_W,
    maxHeight: 780,
    maxSize: 330,
    minSize: 74,
  });
  const sub = spec.subline
    ? layoutText(spec.subline, {maxWidth: BOX_W - 30, maxLines: 2, maxSize: 54, minSize: 34})
    : null;
  const ruleW = 360;
  const rule = roughRulePath(ruleW, 9);
  const printed = steps(0.44, 5);
  const stamp = settle(0.62, 3);

  return (
    <>
      <InkFilters />
      <PaperStage
        stock={stock}
        tilt={-0.34}
        inset={30}
        enter={settle(0, 4)}
        screen={<Halftone stock={stock} placement="top" strength={1} />}
      >
        <Land progress={pass(0)} style={{height: '100%', display: 'flex', flexDirection: 'column'}}>
          {/* kicker: a strip of ink, slightly crooked */}
          <div
            style={{
              transform: 'rotate(-1.4deg)',
              transformOrigin: 'right center',
              alignSelf: 'flex-start',
              flexShrink: 0,
            }}
          >
            <Land progress={pass(0.07)} rise={14} tilt={-1}>
              <div
                style={{
                  background: stock.ink,
                  height: 108,
                  display: 'flex',
                  alignItems: 'center',
                  paddingLeft: 32,
                  paddingRight: 32,
                }}
              >
                <span
                  style={{
                    fontFamily: serifFamily,
                    fontWeight: 700,
                    fontSize: 40,
                    lineHeight: 1.45,
                    color: stock.paper,
                    whiteSpace: 'nowrap',
                    display: 'block',
                  }}
                >
                  {spec.kicker ?? spec.brand}
                </span>
              </div>
            </Land>
          </div>

          <div style={{marginTop: 34, direction: 'rtl', textAlign: 'right'}}>
            {hero.lines.map((line, i) => (
              <InkedLine
                key={i}
                line={line}
                fontSize={hero.fontSize}
                stock={stock}
                ink={pass(0.16 + i * 0.07)}
                brass={pass(0.21 + i * 0.07)}
                shift={settle(0.16 + i * 0.07, 3)}
              />
            ))}
          </div>

          <div style={{flex: 1, minHeight: 30}} />

          {/* rule printed in five stops */}
          <div style={{width: ruleW, height: 8, marginBottom: 30, alignSelf: 'flex-start', flexShrink: 0}}>
            <svg width={ruleW * printed} height={8} viewBox={`0 0 ${ruleW} 8`} style={{display: 'block'}}>
              <path d={rule} fill="none" stroke={stock.ink} strokeWidth="5.5" strokeLinecap="round" />
            </svg>
          </div>

          {sub ? (
            <Land progress={pass(0.5)} rise={16} style={{maxWidth: BOX_W - 20, marginBottom: 44, flexShrink: 0}}>
              {sub.lines.map((l, i) => (
                <div
                  key={i}
                  style={{
                    fontFamily: serifFamily,
                    fontWeight: 700,
                    fontSize: sub.fontSize,
                    lineHeight: 1.6,
                    color: stock.muted,
                    direction: 'rtl',
                    textAlign: 'right',
                  }}
                >
                  {l}
                </div>
              ))}
            </Land>
          ) : null}

          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              flexShrink: 0,
            }}
          >
            <Land progress={pass(0.72)} rise={10} style={{direction: 'rtl', paddingBottom: 4}}>
              <div
                style={{
                  fontFamily: serifFamily,
                  fontWeight: 700,
                  fontSize: 56,
                  color: stock.ink,
                  lineHeight: 1.45,
                }}
              >
                {spec.brand}
              </div>
              {spec.note ? (
                <div
                  style={{
                    fontFamily: serifFamily,
                    fontWeight: 400,
                    fontSize: 30,
                    color: stock.muted,
                    lineHeight: 1.5,
                  }}
                >
                  {spec.note}
                </div>
              ) : null}
            </Land>
            <Stamp stock={stock} label={spec.brand} line={spec.note ?? 'طبعة أولى'} size={58} tilt={6.5} progress={stamp} />
          </div>
        </Land>
      </PaperStage>
    </>
  );
};

/* 6. Print ticket: numbers only. One figure, one claim, torn off a roll. */
export const PrintTicket: React.FC<{spec: Spec; palette?: unknown}> = ({spec}) => {
  const stock = stockOf(spec.palette);
  const {pass, settle, steps} = usePress();
  const stat = spec.stat ?? {value: '', label: spec.headline};
  const value = layoutText(stat.value, {maxWidth: BOX_W - 190, maxLines: 1, maxSize: 380, minSize: 150});
  const label = layoutText(stat.label, {maxWidth: BOX_W - 130, maxLines: 2, maxSize: 96, minSize: 46});
  const sub = spec.subline
    ? layoutText(spec.subline, {maxWidth: BOX_W - 150, maxLines: 2, maxSize: 46, minSize: 30})
    : null;

  const cardW = BOX_W - 16;
  const cardH = 1252;
  const enter = settle(0, 3);
  const perf = steps(0.18, 4);
  const numScale = settle(0.26, 3);
  const bars = Array.from({length: 22}, (_, i) => 3 + Math.round(((i * 37) % 13) / 2));

  return (
    <>
      <InkFilters />
      <PaperStage
        stock={stock}
        sheet={stock.paperDeep}
        tilt={0.2}
        inset={26}
        screen={<Halftone stock={stock} placement="bottom" strength={0.85} />}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: enter > 0 ? 1 : 0,
            transform: `translateY(${(1 - enter) * 44}px)`,
          }}
        >
          <svg width={cardW} height={cardH} style={{position: 'absolute', left: 8, top: 16}}>
            <path
              d={decklePath(cardW, cardH, 7, 5)}
              fill={stock.ink}
              opacity={0.14}
              transform="translate(5,7)"
            />
            <path d={decklePath(cardW, cardH, 13, 5)} fill={stock.paper} />
          </svg>

          <div
            style={{
              position: 'absolute',
              left: 8 + 44,
              top: 16 + 46,
              width: cardW - 88,
              height: cardH - 92,
              display: 'flex',
              flexDirection: 'column',
              direction: 'rtl',
            }}
          >
            <Land
              progress={pass(0.1)}
              rise={10}
              style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}
            >
              <span style={{fontFamily: serifFamily, fontWeight: 700, fontSize: 56, color: stock.ink, lineHeight: 1.5}}>
                {spec.brand}
              </span>
              <span style={{fontFamily: serifFamily, fontWeight: 400, fontSize: 32, color: stock.muted, lineHeight: 1.5}}>
                {spec.kicker ?? 'تذكرة'}
              </span>
            </Land>

            {/* perforation, punched in stops */}
            <div style={{marginTop: 18, position: 'relative', height: 34}}>
              <div
                style={{
                  position: 'absolute',
                  left: -44,
                  right: -44,
                  top: 15,
                  height: 3,
                  backgroundImage: `repeating-linear-gradient(to left, ${stock.ink} 0 14px, rgba(0,0,0,0) 14px 28px)`,
                  opacity: 0.5,
                  transform: `scaleX(${perf})`,
                  transformOrigin: 'right center',
                }}
              />
              {[-44, 0].map((side, i) => (
                <div
                  key={i}
                  style={{
                    position: 'absolute',
                    top: 0,
                    [i === 0 ? 'right' : 'left']: side - 17,
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    background: stock.paperDeep,
                    boxShadow: `inset 0 0 0 2.5px ${stock.ink}`,
                    opacity: perf > 0 ? 0.85 : 0,
                  }}
                />
              ))}
            </div>

            {/* the figure: ink pass first, then the brass pass lands off-register */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div style={{position: 'relative'}}>
                {pass(0.36) > 0 ? (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      color: stock.brass,
                      opacity: pass(0.36) * 0.92,
                      mixBlendMode: 'multiply',
                      transform: 'translate(8px, -5px) rotate(0.3deg)',
                      fontFamily,
                      fontWeight: 900,
                      fontSize: value.fontSize,
                      lineHeight: 1.1,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {value.lines[0]}
                  </div>
                ) : null}
                <div
                  style={{
                    fontFamily,
                    fontWeight: 900,
                    fontSize: value.fontSize,
                    lineHeight: 1.1,
                    color: stock.ink,
                    whiteSpace: 'nowrap',
                    opacity: pass(0.26),
                    transform: `scale(${1.14 - numScale * 0.14})`,
                    filter: 'url(#ink-bite)',
                  }}
                >
                  {value.lines[0]}
                </div>
              </div>

              <Land progress={pass(0.44)} rise={14} style={{marginTop: 20, textAlign: 'center'}}>
                {label.lines.map((l, i) => (
                  <div
                    key={i}
                    style={{
                      fontFamily: displayFamily,
                      fontWeight: 400,
                      fontSize: label.fontSize,
                      lineHeight: 1.4,
                      color: stock.ink,
                    }}
                  >
                    {l}
                  </div>
                ))}
              </Land>

              {sub ? (
                <Land progress={pass(0.52)} rise={12} style={{marginTop: 24, textAlign: 'center'}}>
                  {sub.lines.map((l, i) => (
                    <div
                      key={i}
                      style={{
                        fontFamily: serifFamily,
                        fontWeight: 700,
                        fontSize: sub.fontSize,
                        lineHeight: 1.6,
                        color: stock.muted,
                      }}
                    >
                      {l}
                    </div>
                  ))}
                </Land>
              ) : null}
            </div>

            {/* footer: torn edge rule, barcode, serial */}
            <div>
              <div
                style={{
                  height: 4,
                  background: stock.ink,
                  opacity: 0.55,
                  transform: `scaleX(${steps(0.62, 4)})`,
                  transformOrigin: 'right center',
                }}
              />
              <div
                style={{
                  marginTop: 20,
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{display: 'flex', flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 78}}>
                  {bars.map((w, i) => (
                    <div
                      key={i}
                      style={{
                        width: w,
                        height: 34 + ((i * 29) % 42),
                        background: stock.ink,
                        opacity: pass(0.68 + i * 0.005) * 0.85,
                      }}
                    />
                  ))}
                </div>
                <span style={{fontFamily: serifFamily, fontWeight: 400, fontSize: 28, color: stock.muted, lineHeight: 1.5}}>
                  {spec.note ?? 'طبعة ٠١'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </PaperStage>
    </>
  );
};

export const PRINT_TEMPLATES = {PrintPoster, PrintTicket};
export type PrintTemplateId = keyof typeof PRINT_TEMPLATES;
