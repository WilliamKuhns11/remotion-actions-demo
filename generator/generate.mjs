#!/usr/bin/env node
// Arabic request -> video spec. No API keys, no model calls, no spending:
// a small deterministic reader that picks a template, a palette and the timing
// from the words in the request, then fills the template with those words.
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SPEC_FILE = join(ROOT, 'specs', 'index.json');

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toLatin = (s) => s.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));

// Matching-only normalisation. The text that ends up on screen is never changed.
const fold = (s) =>
  toLatin(s)
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

const CATEGORIES = [
  {id: 'memory', re: /ذاكره|يفتكر|افتكر|يتذكر|مش ناسي|ناسي|بيفتكر|يفتكرك/, template: 'chat-bubble'},
  {id: 'speed', re: /سرعه|اسرع|سريع|لحظه|فورا|من غير ما تستني|في ثانيه/, template: 'stat-card'},
  {id: 'voice', re: /صوت|يتكلم|كلام|بصوته|نبره/, template: 'feature-line'},
  {id: 'launch', re: /اطلاق|جديد|نسخه|بدايه|قريب|قريبا|2027/, template: 'brand-reveal'},
];

const SUBLINES = {
  memory: 'يفتكر اللي قلته… من أسبوعين',
  speed: 'ردود أسرع… من غير ما تستنى',
  voice: 'بصوته… وبإحساس بشري',
  launch: 'ذكاء بإحساس بشري',
  general: 'ريبو… صاحبك في الرغي بالمصري',
};

const KICKERS = {
  memory: 'ذاكرة ريبو',
  speed: 'أسرع',
  voice: 'صوت ريبو',
  launch: 'قريباً',
  general: 'ريبو',
};

// The print language is the house style now: a statement becomes a poster, a
// number becomes a ticket. The four earlier screen-style templates stay in the
// repo for old specs and for anyone who explicitly asks for them.
const LEGACY_RE = /كلاسيك|القديم|قديمه|القالب القديم|ستايل قديم/;

const DEFAULT_PALETTE = {
  'brand-reveal': 'maroon-cream',
  'feature-line': 'maroon-cream',
  'chat-bubble': 'cream-maroon',
  'stat-card': 'sand',
  'print-poster': 'maroon-cream',
  'print-ticket': 'sand',
};

const pickPalette = (norm, template) => {
  if (/ليل|داكن|اسود|فخم|هدوء/.test(norm)) return 'deep-night';
  if (/صحرا|دافي|دافئ|ترابي|طيني/.test(norm)) return 'sand';
  if (/فاتح|ابيض|نهار|بيج/.test(norm)) return 'maroon-cream';
  return DEFAULT_PALETTE[template];
};

const pickSeconds = (norm) => {
  const m = norm.match(/(\d+)\s*(ثانيه|ثواني|ثوان|sec)/);
  if (m) return clamp(Number(m[1]), 5, 12);
  return 8;
};

// The topic is what the request says the video is about: the words after "عن".
const pickTopic = (raw) => {
  const cleaned = raw
    .replace(/[.،!؟]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const after = cleaned.match(/(?:عن|بخصوص|حول|يقول إن|يقول ان|ان|إن)\s+(.+)$/);
  let topic = after ? after[1] : cleaned;
  // Drop a trailing brand mention only when something is left to say. "إطلاق
  // ريبو" keeps its brand; "ميزة الذاكرة في ريبو" does not need the tail.
  const cut = (t, re) => {
    const next = t.replace(re, '').trim();
    return next.split(/\s+/).length >= 2 ? next : t;
  };
  topic = cut(topic, /\s+في\s+ريبو\s*$/);
  topic = cut(topic, /\s+ريبو\s*$/);
  topic = topic.replace(/^(ميزه|ميزة)\s+/, 'ميزة ').trim();
  return topic || cleaned;
};

const toArabicDigits = (s) => s.replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);

const cleanLabel = (topic) => {
  const t = topic
    .replace(/ريبو/g, '')
    .replace(/[0-9٠-٩]+\s*مر(ه|ات)/g, '')
    .replace(/[0-9٠-٩]+\s*(?:%|٪|بالميه)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return t || topic;
};

const pickStat = (norm, topic) => {
  const times = norm.match(/(\d+)\s*مر(ه|ات)/);
  if (times) {
    const adj = cleanLabel(topic).replace(/^بقى\s+/, '');
    return {value: toArabicDigits(times[1]), label: `أضعاف ${adj}`};
  }
  const pct = norm.match(/(\d+)\s*(?:%|٪|بالميه)/);
  if (pct) return {value: `٪${toArabicDigits(pct[1])}`, label: cleanLabel(topic)};
  const plain = norm.match(/(\d+)\s*(ثانيه|دقيقه|ساعه)/);
  if (plain) return {value: toArabicDigits(plain[1]), label: cleanLabel(topic)};
  return null;
};

export const parseRequest = (request, index = 1) => {
  const norm = fold(request);
  const category = CATEGORIES.find((c) => c.re.test(norm));
  const topic = pickTopic(request);

  // A number in the request is a claim, and a claim gets the ticket. Anything
  // else is a statement, and a statement gets the poster.
  const stat = pickStat(norm, topic);
  const legacy = LEGACY_RE.test(norm);
  let template = legacy
    ? (category ? category.template : 'feature-line')
    : stat
      ? 'print-ticket'
      : 'print-poster';
  if (legacy && template === 'stat-card' && !stat) template = 'feature-line';

  const seconds = pickSeconds(norm);
  const palette = pickPalette(norm, template);
  const note = /2027|بدايه/.test(norm) ? 'بداية ٢٠٢٧' : undefined;
  const kicker =
    template === 'print-ticket'
      ? 'بالأرقام'
      : KICKERS[category ? category.id : 'general'];

  return {
    id: `${template}-${index}`,
    request,
    template,
    palette,
    seconds,
    fps: 30,
    brand: 'ريبو',
    kicker,
    headline: topic,
    subline: SUBLINES[category ? category.id : 'general'],
    ...(note ? {note} : {}),
    ...(stat ? {stat} : {}),
  };
};

const main = () => {
  const args = process.argv.slice(2);
  const append = args.includes('--append');
  const request = args.filter((a) => !a.startsWith('--')).join(' ').trim();
  if (!request) {
    console.error('usage: node generator/generate.mjs "الطلب بالعربي" [--append]');
    process.exit(1);
  }

  const existing = existsSync(SPEC_FILE) ? JSON.parse(readFileSync(SPEC_FILE, 'utf8')) : [];
  const kept = append ? existing : [];
  const spec = parseRequest(request, kept.length + 1);
  const next = [...kept, spec];

  writeFileSync(SPEC_FILE, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({written: SPEC_FILE, spec}, null, 2));
};

if (process.argv[1] && process.argv[1].endsWith('generate.mjs')) main();
