# ريبو موشن — Arabic motion graphics on GitHub Actions

A request in ordinary Arabic goes in, an MP4 comes out. No local install, no
server, no API keys, no spending: the whole thing runs on a free GitHub Actions
runner.

```
«بوستر ٧ ثواني أعلن فيه عن إطلاق ريبو»
        ↓  generator/generate.mjs
specs/index.json  (template, palette, timing, the Arabic words)
        ↓  npx remotion render
renders/print-poster-1.mp4
```

The look is the house style, not a style option: **«مطبعة»** — print, not render.
Paper, one ink plus a single brass overprint, halftone screen, torn edges, grain,
a rubber stamp. The rules that keep every video in the same family live in
[`IDENTITY.md`](IDENTITY.md); read that before adding anything.

## How it works

1. **The shell** (`src/Shell.tsx`, `src/fonts.ts`) is fixed for every video:
   1080×1920, the Shorts safe area (nothing important in the top 250px or the
   bottom 380px where YouTube draws its own chrome), the brand colours, the
   background, and Cairo loaded with the Arabic subset.
2. **Templates** decide layout and motion. Two print templates carry the
   identity (`src/print.tsx`, on top of the shared print parts in
   `src/paper.tsx`):
   - `print-poster` — a statement. Up to three words stack one per line, inked
     once in maroon and once in brass, off-register. Announcements, launches.
   - `print-ticket` — a number. One figure on a torn ticket with a perforation,
     a barcode and a serial. Speed, counts, percentages.

   The four earlier screen-style templates (`brand-reveal`, `feature-line`,
   `chat-bubble`, `stat-card` in `src/templates.tsx`) still render old specs and
   are reachable with the word «كلاسيك», but they are no longer the default.
3. **The generator** (`generator/generate.mjs`) reads the request and writes a
   spec: seconds from "٨ ثواني", topic from the words after "عن", and the
   template from the shape of the request — a number in it is a claim, so it
   becomes a ticket; anything else is a statement, so it becomes a poster. It is
   a deterministic reader, not a model: no key, no spend, same request always
   gives the same video.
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
  "id": "print-ticket-2",
  "template": "print-ticket",
  "palette": "sand",
  "seconds": 9,
  "fps": 30,
  "brand": "ريبو",
  "kicker": "بالأرقام",
  "headline": "ريبو بقى أسرع ٣ مرات",
  "subline": "ردود أسرع… من غير ما تستنى",
  "stat": {"value": "٣", "label": "أضعاف أسرع"}
}
```

`palette` picks the stock: `maroon-cream` and `sand` are paper with maroon ink,
`cream-maroon` and `deep-night` are the inverted print.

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
- Secondary Arabic text is set at 0.8 opacity or more: Amiri's hairline joins
  disappear on a light paper below that, and the word starts to look broken.

## Honest limits

The generator picks a template and fills it with the request's words. It does
not write copy: the supporting lines come from a small bank of approved Arabic
lines, and the headline is the topic as the request phrased it. That is a
deliberate ceiling. An open-ended writer would need a model, a key and a budget,
and it would still be the part most likely to produce something generic. Adding
a template (or a line to the bank) is a small, safe change; that is the part
worth growing.
