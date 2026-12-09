export type TemplateId =
  | 'brand-reveal'
  | 'feature-line'
  | 'chat-bubble'
  | 'stat-card'
  | 'print-poster'
  | 'print-ticket';
export type PaletteId = 'maroon-cream' | 'cream-maroon' | 'deep-night' | 'sand';

export type Spec = {
  id: string;
  request: string;
  template: TemplateId;
  palette: PaletteId;
  seconds: number;
  fps: number;
  brand: string;
  kicker?: string;
  headline: string;
  subline?: string;
  note?: string;
  stat?: {value: string; label: string};
};

export type Palette = {
  bg: [string, string];
  ink: string;
  accent: string;
  onAccent: string;
  muted: string;
  glow: string;
};

export const PALETTES: Record<PaletteId, Palette> = {
  'maroon-cream': {
    bg: ['#F8F1E6', '#EADBC4'],
    ink: '#53131D',
    accent: '#7A1F2B',
    onAccent: '#FCF6ED',
    muted: 'rgba(83,19,29,0.58)',
    glow: 'rgba(255,255,255,0.55)',
  },
  'cream-maroon': {
    bg: ['#7A1F2B', '#4E1019'],
    ink: '#FCF6ED',
    accent: '#F0E0C8',
    onAccent: '#53131D',
    muted: 'rgba(252,246,237,0.66)',
    glow: 'rgba(255,236,214,0.16)',
  },
  'deep-night': {
    bg: ['#141110', '#241917'],
    ink: '#F7EAD8',
    accent: '#C98F72',
    onAccent: '#1A1110',
    muted: 'rgba(247,234,216,0.62)',
    glow: 'rgba(201,143,114,0.18)',
  },
  sand: {
    bg: ['#F4E8D4', '#E2CDAD'],
    ink: '#45291E',
    accent: '#8C4A2F',
    onAccent: '#FBF3E6',
    muted: 'rgba(69,41,30,0.56)',
    glow: 'rgba(255,255,255,0.5)',
  },
};

// Shorts safe zone: YouTube draws its own chrome over the top and bottom.
export const SAFE = {top: 250, bottom: 380, sides: 96};
export const CANVAS = {width: 1080, height: 1920};

// Measured on Cairo Black with Arabic text: the average advance is much
// wider than a Latin estimate, so this is deliberately conservative.
const CHAR_EM = 0.68;
const SPACE_EM = 0.3;

export const emWidth = (s: string) =>
  [...s].reduce((w, ch) => w + (ch === ' ' ? SPACE_EM : CHAR_EM), 0);

/**
 * Wrap Arabic text into at most `maxLines` lines inside `maxWidth` and pick the
 * largest font size that fits. Arabic is never split inside a word, never
 * letter-spaced, and never broken per glyph: lines are the only break unit.
 */
export const layoutText = (
  text: string,
  opts: {maxWidth: number; maxLines: number; maxSize: number; minSize: number}
): {lines: string[]; fontSize: number; overflow: boolean} => {
  const {maxWidth, maxLines, maxSize, minSize} = opts;
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (emWidth(next) * minSize <= maxWidth || !current) {
      current = next;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);

  let used = lines;
  let overflow = false;
  if (used.length > maxLines) {
    used = used.slice(0, maxLines);
    overflow = true;
  }
  const widest = Math.max(...used.map(emWidth), 0.1);
  const safeWidth = maxWidth * 0.94;
  const size = Math.max(minSize, Math.min(maxSize, Math.floor(safeWidth / widest)));
  if (size <= minSize && widest * minSize > maxWidth) overflow = true;
  return {lines: used, fontSize: size, overflow};
};
