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
| `preview.png` | static frame of both themes (dark above, light below) |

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
- **Ordered dither only for light mode.** Floyd–Steinberg dots are noise, so its
  runs are short and the file balloons once the portrait is dense. The 45°
  rotated screen was tried and rejected — it posterises mid-tones and the face
  loses its shading.
- **Marks are drawn thin and large.** Thick polygons plus a slash collapsed into
  an "X" at dot resolution, so `</>` is three separate columns and the atom uses
  thin orbit outlines. Travellers are sampled on a jittered lattice, not
  uniformly at random, or the mark reads as a dust cloud.
