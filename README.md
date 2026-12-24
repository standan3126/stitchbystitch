# Stitch by Stitch

A calm cross-stitch game for GameHub. **Kind: Cozy** (nothing to lose; every slip can be unpicked).

Two ways to sew every pattern:

- **Printed.** The picture is on the cloth. Tap a square, drag a row, or hold and the needle carries on.
- **Counted.** Blank cloth and a paper chart. Up through one hole, down through another. Crosses can lie
  the wrong way, land in the wrong square or be the wrong color, and nothing says so until you tap
  **Look over** ("the back of the book" in GameHub's PATTERNS.md).

**What a score is** (contract rule 14): counted pieces are scored out of 100 when finished
(`js/score.js`). Points come off for crosses lying the wrong way, missed or half-made crosses, wrong
colors, miscounts, missed backstitch or beads, twisted thread, pencil left on the cloth, and using much more
thread than the same stitches needed. Every loss says what, where and how to do better. The look of the back
never counts, and neither does unpicking. Printed pieces have no score. Also kept: crosses sewn, pieces
finished, floss used, and counted pieces that were perfect without being checked.

## Files

| File | What it does |
|---|---|
| `js/work.js` | The rules: legs, crosses, thread lengths, unpicking, checking, saving. No screen code |
| `js/stage.js` | The cloth on screen: drawing, zoom, touches, needle animation |
| `js/materials.js` | Aida, floss, needles, beads, hoops and skeins, all drawn in code |
| `js/sfx.js` | Thread pull, needle, scissors, beads, pen, water, iron (into the toolbox's Game sounds) |
| `js/bench.js` | Cutting, threading and knotting by hand |
| `js/chartview.js` | The paper chart with the highlighter |
| `js/score.js` | The score, its reasons, and how much thread a thrifty stitcher would need |
| `js/lesson.js` | The optional hands-on lesson |
| `js/finishing.js` | Washing and pressing: only cloth not touched before fills the bar |
| `js/photo.js` | Photo to pattern, on the phone only |
| `js/main.js` | Every page, and the glue |
| `js/dmc.js` | The 489 flosses |
| `js/patterns.js` | The charts. **Made by a tool; don't edit** |
| `tools/designs.mjs` | The drawings behind the charts. Edit these, then `npm run patterns` |

## Try it, test it

The hub folder must sit beside this one as `../hub` (or set `HUB_DIR`).

```
npm install
npx playwright install chromium   # once
npm run serve                     # http://localhost:4197/stitchbystitch/
npm test
```

## Adding a pattern

Add a drawing to `tools/designs.mjs` (1 unit = 1 stitch, `{321}` = DMC 321, `{3325+3756}` = one strand of
each), run `npm run patterns`, then `npm test`. Add new ones **at the end**, with
`need`: how many finished pieces open it (0 = open from the start).
