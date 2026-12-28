# Banner pipeline

The two banners at the repo root (`dark.svg`, `light.svg`) are generated, not
hand-written. This folder holds the sources and the tooling.

```
photo.png ──▶ portrait.py ──▶ portrait_dark.npy ──┐
              (segment,      portrait_light.npy  ├──▶ generate_banner.py ──▶ ../dark.svg
               crop,         mask.npy            ┘        (SVG + animation)    ../light.svg
               dither)                                                    │
                                                                          ▼
                                                          validate_banner.py (self-check)
                                                                          │
                                                                          ▼
                                                                     preview.png
```

| file | role |
|---|---|
| `photo.png` | source photo (head and shoulders, plain backdrop) |
| `portrait.py` | subject segmentation, head-and-shoulders crop, tone work, 300×340 dither |
| `portrait_dark.npy` | dot grid for dark mode — dots = lit subject, background removed |
| `portrait_light.npy` | dot grid for light mode — dots = dark parts, background kept |
| `mask.npy` | subject mask at grid resolution |
| `generate_banner.py` | builds both SVGs: chrome, `SYSTEM.INFO`, intro fade, drift bands, travellers |
| `validate_banner.py` | re-derives the dot grid from the emitted SVG and diffs it against the `.npy` |
| `preview.png` | the four loop states in both themes, rendered from the shipped SVGs |

Palette is blue ink on a black card (dark theme) and on white (light theme):
`#4D9BFF` / `#7CB8FF` on `#000000`, and `#1D4ED8` / `#2563EB` on `#FFFFFF`.

The portrait has depth rather than one flat colour: the dot layers are stroked
with `url(#ramp)`, a four-stop gradient in the portrait's own coordinate space
(`#B7EEFF` crown → `#4D9BFF` face → `#1C4E90` → `#0A2440` shoulders). A
`radialGradient` backlight sits *under* the dots so the air between them glows,
and a corner vignette plus a shoulder fade sit *over* them so the body sinks into
shadow. A 6px `pattern` tile of 5% dots lays film grain across the whole card.
Both halves of the terminal share one surface colour — left and right are the
same material, split by a single hairline rather than a lighter panel. The info
panel leads with the name as a bold block, then plain label/value rows; the
dotted leaders were dropped because at README scale they read as a smear of
slashes.

Rebuild everything:

```bash
python3 banner/portrait.py          # photo -> .npy grids (+ /tmp previews)
python3 banner/generate_banner.py   # .npy grids -> dark.svg, light.svg
python3 banner/validate_banner.py   # asserts the SVGs match the grids, sizes, timings
```

## Animation

14.2 s loop. A one-shot intro (0 – 3.2 s) fades the portrait in as 60 interleaved
groups, then the loop takes over:

| time | what happens |
|---|---|
| 3.0 – 4.3 s | handoff to 94 drift bands (per-band translate + fade) |
| 4.3 – 12.9 s | bands fade out; 900 travellers morph `</>` → atom → rocket |
| 12.9 – 14.2 s | portrait returns, loop restarts |

## Notes from tuning (things that looked wrong first)

- **Rows must overlap the pitch.** Dots are 1.3 px apart; drawing them 1.15 px
  tall left a hairline between every row, which read as horizontal moiré bands in
  the light theme's solid areas. `PH` is now 1.35.
- **The dot paths are stroked runs in tenths of a pixel** with relative moves,
  inside one `<g transform="translate(OX,OY) scale(0.1)">`. Rects-absolute cost
  ~31 chars per run, this costs ~14: 2591 KB → 665 KB for the light theme.
- **Label 4-dot chunks, not single dots.** One SVG segment per dot gives a
  perfectly even fade-in but doubles the file; whole-run labels are tiny but
  visibly blotchy. `CHUNK = 4` keeps evenness under 0.1 (target from the
  master prompt) at half the bytes.
- **Floyd–Steinberg in both themes.** An ordered (Bayer) screen was tried for
  the light theme — its dots clump into long runs, so the file got smaller — and
  dropped: it is chunky and loses facial detail, which is exactly what the master
  prompt lists under "approaches that already failed". File size is the lesser
  evil; both banners are ~640 KB anyway.
- **Dark mode gets a midtone lift** (`gamma 0.72` before dithering). At neutral
  tone this photo's black shirt drops the portrait to ~11.8k dots and the face
  reads sparse next to the prompt's "full density (~17k dots)"; the lift lands at
  ~14.6k with the shoulders readable, without the skull-like look of a hard
  contrast boost.
- **No background lattice or floating particles.** An early build decorated the
  empty panel areas with a dot pattern and drifting cyan dots; the spec asks for a
  terminal window with chrome only ("no grid lines, scanlines, glitch bars"), so
  both are gone.
- **Marks are drawn thin and large.** Thick polygons plus a slash collapsed into
  an "X" at dot resolution, so `</>` is three separate columns and the atom uses
  thin orbit outlines. Travellers are sampled on a jittered lattice, not
  uniformly at random, or the mark reads as a dust cloud.
