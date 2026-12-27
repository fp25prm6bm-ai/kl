# BrandLogistics video project: "The Clipping Blueprint" promo

A 35-second vertical (1080×1920, 30 fps) motion-graphics promo built with Remotion.
The finished video is in `../out/clipping-blueprint-promo.mp4`.

## Where things live

| What | File |
|---|---|
| Every caption and its timing, plus scene start and end times | `src/timeline.json` |
| Product name, price, button text, colours | `src/theme.ts` |
| Each scene's animation | `src/scenes/*.tsx` |
| Reusable building blocks (background, captions, figures, cards, pills, ✓/✕ marks, icons) | `src/components/` |
| Original synthesised soundtrack (re-run after changing timings) | `scripts/make_soundtrack.py` → `public/audio/soundtrack.wav` |
| Bundled font (Inter, SIL Open Font License) | `public/fonts/` |

Times are in **frames**: 30 frames = 1 second.

## Commands (run inside this `video` folder)

```bash
npm install                          # first time only
npm run studio                       # live preview in your browser
python3 scripts/make_soundtrack.py   # rebuild the soundtrack after changing timings
npm run render                       # render ../out/clipping-blueprint-promo.mp4
```

`remotion.config.ts` points at the browser installed in the cloud workspace.
On your own computer, delete the `setBrowserExecutable` line and Remotion will download its own browser.
