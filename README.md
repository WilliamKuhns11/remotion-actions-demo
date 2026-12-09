# Remotion on GitHub Actions — Arabic motion graphic

Renders a 6–8 second, 1080×1920 vertical Arabic motion graphic with
[Remotion](https://remotion.dev) on a free GitHub Actions runner. No local
install, no server, no API keys. The MP4 comes out twice:

- as a downloadable **artifact** of the workflow run, and
- committed to `renders/rebo-reveal.mp4`, so it is playable from the repo.

## What it renders

`ReboReveal.tsx` — the Rebo mark on a beige/maroon card, an Arabic tagline,
a hairline rule and the launch line, with a slow camera drift.

Everything is code: type, colour, timing. Change the strings in
`ReboReveal.tsx`, push, and a new MP4 is ready in about two minutes.

## Arabic notes (the part that usually breaks)

- The font is loaded with `@remotion/google-fonts/Cairo`, which blocks the
  frame until the Arabic glyphs are loaded. A bare CI runner has no Arabic
  font installed, so without this every letter renders as an empty box.
- Arabic text is set as whole words inside `direction: rtl` blocks. Never
  animate or style Arabic letter by letter, and never add `letterSpacing`:
  both break the cursive joins and the word stops being a word.
- Chrome does the shaping, so the joins and the RTL order come out correct
  as long as a font that has Arabic glyphs is available at render time.

## Files

| File | What it is |
| --- | --- |
| `index.tsx` | Registers the composition (`ReboReveal`, 1080×1920, 30fps, 240 frames) |
| `ReboReveal.tsx` | The whole animation |
| `.github/workflows/render.yml` | Install → render → artifact → commit |
| `package.json` / `package-lock.json` | Pinned Remotion 4.0.549 and React 18 |

## Run it locally (optional)

```bash
npm ci
npm run studio     # live preview
npm run render     # writes out/rebo-reveal.mp4
```

## Cost

Public repo + standard `ubuntu-latest` runner: the render is a couple of
minutes of the free monthly Actions allowance.
