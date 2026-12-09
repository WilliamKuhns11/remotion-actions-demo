# ريبو موشن — Arabic motion graphics on GitHub Actions

A request in ordinary Arabic goes in, an MP4 comes out. No local install, no
server, no API keys, no spending: the whole thing runs on a free GitHub Actions
runner.

```
«فيديو ٨ ثواني أعلن فيه عن ميزة الذاكرة في ريبو»
        ↓  generator/generate.mjs
specs/index.json  (template, palette, timing, the Arabic words)
        ↓  npx remotion render
renders/chat-bubble-1.mp4
```

## How it works

1. **The shell** (`src/Shell.tsx`, `src/fonts.ts`) is fixed for every video:
   1080×1920, the Shorts safe area (nothing important in the top 250px or the
   bottom 380px where YouTube draws its own chrome), the brand colours, the
   background, and Cairo loaded with the Arabic subset.
2. **Templates** (`src/templates.tsx`) decide layout and motion. Four of them:
   - `brand-reveal` — the mark card, the word rising, typing dots. Announcements.
   - `feature-line` — kicker, headline lines rising one by one, accent wipe.
   - `chat-bubble` — the message arrives, then the answer. Chat-shaped topics.
   - `stat-card` — one big number, one claim. Speed, counts, percentages.
3. **The generator** (`generator/generate.mjs`) reads the request and writes a
   spec: seconds from "٨ ثواني", topic from the words after "عن", template from
   the topic (ذاكرة → chat-bubble, سرعة → stat-card, إطلاق → brand-reveal), a
   palette, and the copy. It is a deterministic reader, not a model: no key, no
   spend, same request always gives the same video.
4. **The workflow** renders every spec in `specs/index.json`, uploads the MP4s
   as artifacts, and commits them back to `renders/`.

## Use it

From the Actions tab: **Render motion graphic → Run workflow**, type the request
in Arabic, run. That is the whole loop. The result lands in the run's artifacts
and in `renders/`.

Or by hand:

```bash
node generator/generate.mjs "فيديو ٨ ثواني أعلن فيه عن ميزة الذاكرة في ريبو"
npm install && npm run studio     # live preview
```

## The spec

```json
{
  "id": "chat-bubble-1",
  "template": "chat-bubble",
  "palette": "cream-maroon",
  "seconds": 8,
  "fps": 30,
  "brand": "ريبو",
  "kicker": "ذاكرة ريبو",
  "headline": "ميزة الذاكرة",
  "subline": "يفتكر اللي قلته… من أسبوعين"
}
```

## Arabic rules baked in (this is what usually breaks)

- A bare CI runner has no Arabic font, so every letter renders as an empty box.
  Cairo is loaded through `@remotion/google-fonts`, which blocks the frame until
  the glyphs exist.
- Arabic is set as whole words inside `direction: rtl`. Nothing is split, styled
  or animated letter by letter, and there is no `letterSpacing`: all three break
  the cursive joins and the word stops being a word.
- Line breaks only happen between words, and every template fits its text with
  `layoutText` (in `src/spec.ts`), which picks a font size that fits the box.
  Long text shrinks instead of overflowing.

## Honest limits

The generator picks a template and fills it with the request's words. It does
not write copy: the supporting lines come from a small bank of approved Arabic
lines, and the headline is the topic as the request phrased it. That is a
deliberate ceiling. An open-ended writer would need a model, a key and a budget,
and it would still be the part most likely to produce something generic. Adding
a template (or a line to the bank) is a small, safe change; that is the part
worth growing.
