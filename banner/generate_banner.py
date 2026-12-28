#!/usr/bin/env python3
"""
Animated terminal banner builder (Master Prompt, Phase 1).

Builds dark.svg / light.svg:
  - terminal window "profile.sh --live", 1180x610
  - left: VISUAL.MAP portrait frame (dithered dot portrait from portrait.py)
      * intro layer: 60 interleaved random groups fade in once (~3.2s)
      * loop layer: 94 drift bands translate toward logo-1 centroid while
        fading, then return (14.2s loop)
      * travellers: ~900 dots morph logo1 -> logo2 -> logo3 -> logo1 via
        optimal transport, hidden during the portrait phase
  - right: bold name block, label/value rows, LIVE badge, handle pill

Run: python3 banner/generate_banner.py   (after banner/portrait.py)
"""

import numpy as np
from PIL import Image, ImageDraw
from scipy.optimize import linear_sum_assignment
from scipy.spatial.distance import cdist

W, H = 1180, 610
GRID_W, GRID_H = 300, 340
PITCH = 1.3          # px per grid cell
PH = 1.35            # run height (> PITCH so dense areas stay solid, no row hairlines)
OX, OY = 59, 118     # portrait origin in SVG coords
CHAR_W = 8.4         # px per char at 14px monospace
HANDLE = "starrock7205-pixel"
N_INTRO, N_BANDS, N_TRAV = 60, 94, 900
CHUNK = 4            # dots per animation-labelled chunk (see runs_from_dots)
LOOP = 14.2          # s
INTRO_END = 3.2      # s, loop begins here

INFO_ROWS = [
    ("Origin", "Kurnool, AP / Alampur, Telangana"),
    ("Education", "2nd-Year Intermediate (Class 12)"),
    ("Status", "Building + Learning + Shipping"),
    ("ToolChain", "Kali Linux · Git · AI Studio · Termux"),
    ("Core.Lang", "Python · JavaScript · HTML5 · CSS3 · SQL"),
    ("Core.Frontend", "Single-File Web · PWA"),
    ("Core.Backend", "Django · Workers · MCP · Node/REST"),
    ("Core.Database", "Sheets API · JSON Guardrails · SQLite"),
    ("Core.Infra", "GitHub Pages · Vercel · Cloudflare · Surge"),
    ("Grid.Mail", "starrock7205@gmail.com"),
    ("Grid.Portfolio", "yashwanthkumar.surge.sh"),
    ("Grid.LinkedIn", "/in/b-yashwanth-kumar-162264302"),
    ("Grid.Instagram", "@yashwanth_kumar_az"),
    ("Grid.X", "@finixrk4f"),
    ("Grid.GitHub", "@" + HANDLE),
]

THEMES = {
    # Blue ink on a black card. The portrait is lit by a ramp - cold highlight
    # at the crown, deep navy at the shoulders - with a backlight behind the
    # head so the gaps between dots glow. Texture is a 5% grain over the glass.
    "dark": dict(
        bg1="#000000", bg2="#02060C", panel="#000000", panel2="#000000",
        border="#1E2E46", titlebar="#05080E", edge="#0B1420",
        text="#DCE7F5", muted="#8497B0", faint="#55677D",
        cyan="#4D9BFF", accent="#4D9BFF", purple="#4D9BFF",
        red="#FF6B6B", leader="#2A3A52", grid="rgba(77,155,255,0.05)",
        portrait="#4D9BFF", traveller="#7CB8FF", ok="#22C55E",
        ramp=("#B7EEFF", "#4D9BFF", "#1C4E90", "#0A2440"),
        glow=("#4D9BFF", 0.24), vign=("#000000", 0.7),
        fade=("#000000", 0.94), grain="#FFFFFF", grain_op="0.055",
    ),
    "light": dict(
        bg1="#FFFFFF", bg2="#F4F9FF", panel="#FFFFFF", panel2="#FFFFFF",
        border="#D6E1F0", titlebar="#F4F8FE", edge="#EDF3FB",
        text="#0B1524", muted="#5A6B85", faint="#8CA0B8",
        cyan="#1D4ED8", accent="#1D4ED8", purple="#1D4ED8",
        red="#DC2626", leader="#C3D2E6", grid="rgba(29,78,216,0.05)",
        portrait="#1D4ED8", traveller="#2563EB", ok="#15803D",
        ramp=("#5FB6FF", "#1D4ED8", "#123A8F", "#0B2260"),
        glow=("#1D4ED8", 0.10), vign=("#FFFFFF", 0.9),
        fade=("#FFFFFF", 0.97), grain="#0B1524", grain_op="0.045",
    ),
}

FONT = "'JetBrains Mono','Fira Code','Cascadia Code',Consolas,'DejaVu Sans Mono',monospace"
rng = np.random.default_rng(42)


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


# ---------------------------------------------------------------- logos
def ellipse_mask(cx, cy, rx, ry, ang, shape=(GRID_H, GRID_W)):
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
    ca, sa = np.cos(np.radians(ang)), np.sin(np.radians(ang))
    dx, dy = xx - cx, yy - cy
    u, v = dx * ca + dy * sa, -dx * sa + dy * ca
    return (u / rx) ** 2 + (v / ry) ** 2 <= 1


def ellipse_ring(cx, cy, rx, ry, ang, w):
    """Thin rotated ellipse outline (a stroke of width w), as a bool mask."""
    yy, xx = np.mgrid[0:GRID_H, 0:GRID_W]
    ca, sa = np.cos(np.radians(ang)), np.sin(np.radians(ang))
    dx, dy = xx - cx, yy - cy
    u, v = dx * ca + dy * sa, -dx * sa + dy * ca
    e = np.sqrt((u / rx) ** 2 + (v / ry) ** 2)
    # normalised distance -> roughly constant stroke width around the ellipse
    tol = w / 2 * np.sqrt((u / rx ** 2) ** 2 + (v / ry ** 2) ** 2) / np.maximum(e, 1e-6)
    return np.abs(e - 1) <= tol


def stroke(mask, pts, w):
    """Draw a polyline of width w with round joints onto a bool mask."""
    im = Image.fromarray((mask * 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    d.line([tuple(map(float, p)) for p in pts], fill=255, width=int(round(w)), joint="curve")
    for x, y in pts:
        d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=255)
    return np.asarray(im) > 127


def logo_masks():
    """Three geometric marks as dot masks: </> glyph, atom, rocket.

    All three are drawn thin and large (roughly 200x250 of the 300x340 grid) and
    read as a shape once sampled to ~900 dots. Thick overlapping polygons were
    tried first and every mark collapsed into an unnamed blob at dot size.
    """
    masks = []
    # 1. </> glyph — three separate columns (<, /, >). Overlapping chevrons
    # plus a slash just read as an X, so each part gets its own column.
    m = np.zeros((GRID_H, GRID_W), dtype=bool)
    m = stroke(m, [(121, 102), (76, 170), (121, 238)], 18)      # <
    m = stroke(m, [(179, 102), (224, 170), (179, 238)], 18)     # >
    m = stroke(m, [(176, 94), (124, 246)], 16)                  # /
    masks.append(m)
    # 2. atom — three thin orbits around a nucleus
    cx, cy, rx, ry = 150, 170, 122, 34
    m = np.zeros((GRID_H, GRID_W), dtype=bool)
    for ang in (0, 60, 120):
        m |= ellipse_ring(cx, cy, rx, ry, ang, 7)
    m |= ellipse_mask(cx, cy, 13, 13, 0)
    for ang in (30, 150, 270):                                   # electrons
        a = np.radians(ang)
        m |= ellipse_mask(cx + rx * np.cos(a), cy + ry * np.sin(a), 9, 9, 0)
    masks.append(m)
    # 3. rocket
    im = Image.new("L", (GRID_W, GRID_H), 0)
    d = ImageDraw.Draw(im)
    d.polygon([(150, 48), (122, 120), (108, 236), (192, 236), (178, 120)], fill=255)
    d.polygon([(110, 172), (66, 250), (110, 250)], fill=255)     # left fin
    d.polygon([(190, 172), (234, 250), (190, 250)], fill=255)    # right fin
    d.polygon([(134, 234), (166, 234), (150, 288)], fill=255)    # flame, attached
    d.ellipse([132, 116, 168, 152], fill=0)                      # window
    masks.append(np.asarray(im) > 127)
    return masks


def _hash_noise(shape, salt):
    """Deterministic per-cell noise in [0,1) — jitter that does not depend on
    numpy's RNG state, so regenerating the banner is reproducible."""
    gy, gx = np.mgrid[0:shape[0], 0:shape[1]]
    v = np.sin(gx * 12.9898 + gy * 78.233 + salt * 37.719) * 43758.5453
    return v - np.floor(v)


def _lattice_points(mask, cell, salt):
    """Jittered lattice of points that fall inside `mask`."""
    j = _hash_noise(mask.shape, salt)
    xx = np.arange(cell / 2, GRID_W, cell)
    yy = np.arange(cell / 2, GRID_H, cell)
    gx, gy = np.meshgrid(xx, yy)
    jj = j[:gy.shape[0], :gx.shape[1]]
    gx = gx + (jj - 0.5) * cell * 0.7
    gy = gy + (jj[::-1, ::-1] - 0.5) * cell * 0.7
    pts = np.stack([gx.ravel(), gy.ravel()], axis=1)
    ix = np.clip(pts[:, 0].astype(int), 0, GRID_W - 1)
    iy = np.clip(pts[:, 1].astype(int), 0, GRID_H - 1)
    return pts[mask[iy, ix]]


def sample_points(mask, n, salt=1):
    """Evenly spread n points over a mask.

    Uniform random sampling (the obvious choice) leaves clumps and gaps, so the
    mark looks like a dust cloud rather than a logo. Instead, binary-search the
    spacing of a jittered lattice until it yields at least n points, then thin
    the surplus out at random. Each mark needs its own spacing because a thin
    orbit outline covers far less area than a solid rocket body.
    """
    lo, hi = 0.8, 40.0
    for _ in range(30):
        cell = (lo + hi) / 2
        if len(_lattice_points(mask, cell, salt)) < n:
            hi = cell
        else:
            lo = cell
    pts = _lattice_points(mask, lo, salt)
    if len(pts) > n:
        keep = np.random.default_rng(0).choice(len(pts), n, replace=False)
        pts = pts[np.sort(keep)]
    if len(pts) < n:                    # tiny mark: duplicate with jitter
        extra = pts[np.random.default_rng(1).choice(len(pts), n - len(pts))]
        extra = extra + np.random.default_rng(2).normal(0, lo / 4, extra.shape)
        pts = np.vstack([pts, extra])
    return pts.astype(float)


def transport(p, q):
    """Optimal transport: for each p[i], the matched q point."""
    D = cdist(p, q)
    r, c = linear_sum_assignment(D)
    out = np.empty_like(q)
    out[r] = q[c]
    return out


# ---------------------------------------------------------------- grouping
def grouped_paths(labels):
    """labels: int[H,W], 0 = empty. Returns {group: path data} of horizontal
    runs drawn as stroked segments (butt caps = crisp dots).

    Coordinates are emitted in tenths of a pixel, relative to the portrait
    origin, because every path sits inside
    <g transform="translate(OX,OY) scale(0.1)">. Relative moves keep the data
    ~3x smaller than absolute rect subpaths (GitHub pages get slow when an SVG
    is multi-megabyte), and integer tenths mean no rounding drift."""
    Hh, Ww = labels.shape
    paths = {}
    last = {}          # group -> (end_x, end_y) in tenths
    for y in range(Hh):
        row = labels[y]
        yc = int(round((y * PITCH + PH / 2) * 10))
        x = 0
        while x < Ww:
            lab = row[x]
            if lab == 0:
                x += 1
                continue
            x0 = x
            while x < Ww and row[x] == lab:
                x += 1
            xa, xb = int(round(x0 * PITCH * 10)), int(round(x * PITCH * 10))
            w = xb - xa
            if w <= 0:
                continue
            g = int(lab)
            lst = paths.setdefault(g, [])
            if g in last:
                ex, ey = last[g]
                lst.append(f"m{xa - ex} {yc - ey}h{w}")
            else:
                lst.append(f"M{xa} {yc}h{w}")
            last[g] = (xb, yc)
    return {k: "".join(v) for k, v in paths.items()}


def runs_from_dots(dots, chunk=CHUNK):
    """Horizontal runs of adjacent dots -> [(y, x0, x1)], each cut into chunks of
    at most `chunk` dots.

    The chunks are the unit that shares an animation label. Labelling per dot
    gives the most even fade-in but costs one SVG segment per dot (the light
    portrait alone becomes >1 MB); labelling per whole run is tiny but uneven.
    CHUNK=4 keeps fade-in evenness under the 0.1 target at about half the bytes.
    """
    Hh, Ww = dots.shape
    runs = []
    for y in range(Hh):
        row = dots[y]
        x = 0
        while x < Ww:
            if not row[x]:
                x += 1
                continue
            x0 = x
            while x < Ww and row[x]:
                x += 1
            for a in range(x0, x, chunk):
                runs.append((y, a, min(a + chunk, x)))
    return runs


def paint(labels, runs, values):
    """Write one label per run into the grid."""
    for (y, x0, x1), v in zip(runs, values):
        labels[y, x0:x1] = v
    return labels


def evenness_metric(labels, dots):
    """L1 distance between each intro group's 10x10 density map and the
    overall density map (0 = perfectly even, 1 = disjoint)."""
    cells = 10
    Hh, Ww = dots.shape
    overall = np.zeros((cells, cells))
    for cy in range(cells):
        for cx in range(cells):
            overall[cy, cx] = dots[cy * Hh // cells:(cy + 1) * Hh // cells,
                                   cx * Ww // cells:(cx + 1) * Ww // cells].sum()
    overall /= overall.sum()
    vals = []
    for g in np.unique(labels[labels > 0]):
        m = np.zeros((cells, cells))
        gm = labels == g
        for cy in range(cells):
            for cx in range(cells):
                m[cy, cx] = gm[cy * Hh // cells:(cy + 1) * Hh // cells,
                               cx * Ww // cells:(cx + 1) * Ww // cells].sum()
        if m.sum() == 0:
            continue
        m /= m.sum()
        vals.append(np.abs(m - overall).sum() / 2)
    return float(np.mean(vals))


def straightness_metric(labels):
    """Mean std of band-boundary row across columns (straight bands -> ~0,
    noisy/organic bands -> large). Normalised by grid height."""
    Hh, Ww = labels.shape
    stds = []
    for y in range(Hh - 1):
        boundary = labels[y] != labels[y + 1]
        if boundary.sum() > Ww * 0.3:  # a real horizontal boundary
            # boundary row position varies per column only via label changes;
            # use label value spread as proxy for waviness
            stds.append(np.std(labels[y][boundary]))
    return float(np.mean(stds)) if stds else 0.0


# ---------------------------------------------------------------- svg parts
def build(theme_name, dots, intro_labels, band_labels, bands, travellers):
    t = THEMES[theme_name]
    parts = []
    a = parts.append

    a(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">')
    a("<defs>")
    a(f'<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">'
      f'<stop offset="0" stop-color="{t["bg1"]}"/><stop offset="1" stop-color="{t["bg2"]}"/></linearGradient>')

    # portrait light ramp, drawn in the portrait's own tenths-of-a-pixel space
    ymax = GRID_H * PITCH * 10
    r0, r1, r2, r3 = t["ramp"]
    a(f'<linearGradient id="ramp" gradientUnits="userSpaceOnUse" '
      f'x1="0" y1="0" x2="0" y2="{ymax:.0f}">'
      f'<stop offset="0" stop-color="{r0}"/><stop offset="0.34" stop-color="{r1}"/>'
      f'<stop offset="0.62" stop-color="{r2}"/><stop offset="1" stop-color="{r3}"/></linearGradient>')

    # backlight behind the head: shows through the gaps between dots.
    # Transparent stops reuse the same hue - interpolating to black at zero
    # alpha is what produced a grey halo on the light theme.
    gc, go = t["glow"]
    a('<radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">'
      f'<stop offset="0" stop-color="{gc}" stop-opacity="{go}"/>'
      f'<stop offset="0.5" stop-color="{gc}" stop-opacity="{go * 0.4:.3f}"/>'
      f'<stop offset="1" stop-color="{gc}" stop-opacity="0"/></radialGradient>')

    # corner vignette + shoulder fade: darkens the frame edges so the dots sit
    # in space instead of floating on a flat fill
    vc, vo = t["vign"]
    fc, fo = t["fade"]
    a('<radialGradient id="vign" cx="0.5" cy="0.44" r="0.78">'
      f'<stop offset="0.42" stop-color="{vc}" stop-opacity="0"/>'
      f'<stop offset="1" stop-color="{vc}" stop-opacity="{vo}"/></radialGradient>')
    a(f'<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">'
      f'<stop offset="0" stop-color="{fc}" stop-opacity="0"/>'
      f'<stop offset="0.6" stop-color="{fc}" stop-opacity="0"/>'
      f'<stop offset="1" stop-color="{fc}" stop-opacity="{fo}"/></linearGradient>')

    # film grain: one 6px tile, repeated - cheap and it kills the plastic look
    a(f'<pattern id="grain" width="6" height="6" patternUnits="userSpaceOnUse">'
      f'<circle cx="1" cy="1.5" r="0.45" fill="{t["grain"]}" opacity="{t["grain_op"]}"/>'
      f'<circle cx="4" cy="4.2" r="0.35" fill="{t["grain"]}" opacity="{float(t["grain_op"]) * 0.7:.3f}"/>'
      f'<circle cx="5.4" cy="0.9" r="0.28" fill="{t["grain"]}" opacity="{float(t["grain_op"]) * 0.5:.3f}"/>'
      '</pattern>')
    a("</defs>")
    a(f'<rect width="{W}" height="{H}" fill="url(#bg)"/>')

    # terminal window
    a(f'<rect x="20" y="20" width="1140" height="570" rx="16" fill="{t["panel"]}" '
      f'stroke="{t["border"]}" stroke-width="2"/>')
    # inner hairline: makes the frame read as thick glass rather than a line
    a(f'<rect x="24.5" y="24.5" width="1131" height="561" rx="12" fill="none" '
      f'stroke="{t["edge"]}" stroke-width="1"/>')
    a(f'<path d="M20 36 a16 16 0 0 1 16 -16 h1108 a16 16 0 0 1 16 16 v10 h-1140 z" fill="{t["titlebar"]}"/>')
    a(f'<line x1="20" y1="66" x2="1160" y2="66" stroke="{t["border"]}" stroke-width="1"/>')
    for cx, col in [(48, "#FF5F57"), (70, "#FEBC2E"), (92, "#28C840")]:
        a(f'<circle cx="{cx}" cy="43" r="6" fill="{col}"/>')
    a(f'<text x="116" y="48" font-family="{FONT}" font-size="13" fill="{t["muted"]}">profile.sh --live</text>')

    # LIVE badge
    a(f'<g><circle cx="1064" cy="43" r="5" fill="{t["red"]}">'
      f'<animate attributeName="r" values="5;7;5" dur="1.6s" repeatCount="indefinite"/>'
      f'<animate attributeName="opacity" values="1;0.5;1" dur="1.6s" repeatCount="indefinite"/></circle>'
      f'<text x="1076" y="48" font-family="{FONT}" font-size="12" font-weight="bold" '
      f'fill="{t["red"]}" letter-spacing="2">LIVE</text></g>')

    # ---- left: VISUAL.MAP portrait frame --------------------------------
    a(f'<rect x="44" y="86" width="420" height="484" rx="12" fill="{t["panel2"]}" '
      f'stroke="{t["border"]}" stroke-width="1"/>')
    # one hairline between the halves: the split is structural, not tonal
    a(f'<line x1="472" y1="86" x2="472" y2="570" stroke="{t["border"]}" stroke-width="1"/>')
    a(f'<text x="64" y="110" font-family="{FONT}" font-size="13" font-weight="bold" '
      f'fill="{t["cyan"]}" letter-spacing="2">VISUAL.MAP</text>')
    a(f'<rect x="{OX - 6}" y="{OY - 6}" width="{GRID_W * PITCH + 12}" height="{GRID_H * PITCH + 12}" '
      f'rx="8" fill="none" stroke="{t["border"]}" stroke-width="1"/>')

    # backlight sits under the dots, so the air between them glows
    a(f'<ellipse cx="254" cy="250" rx="150" ry="165" fill="url(#glow)"/>')

    # portrait dot layers live in a tenths-of-a-pixel space (see grouped_paths)
    # stroke="url(#ramp)" gives the portrait depth: bright crown, navy shoulders
    a(f'<g transform="translate({OX},{OY}) scale(0.1)" fill="none" '
      f'stroke="url(#ramp)" stroke-width="{PH * 10:.1f}" stroke-linecap="butt" '
      f'shape-rendering="crispEdges">')

    # intro layer: 60 interleaved random groups, fade in once, out at handoff
    intro_paths = grouped_paths(intro_labels)
    for i, g in enumerate(sorted(intro_paths)):
        begin = i * (2.0 / N_INTRO)
        a(f'<path d="{intro_paths[g]}" opacity="0">'
          f'<animate attributeName="opacity" from="0" to="1" dur="0.4s" begin="{begin:.3f}s" fill="freeze"/>'
          f'<animate attributeName="opacity" from="1" to="0" dur="0.4s" begin="{INTRO_END}s" fill="freeze"/>'
          f"</path>")

    # loop layer: drift bands
    band_paths = grouped_paths(band_labels)
    kt = "0;0.2113;0.3028;0.9085;1"
    for g in sorted(band_paths):
        dx, dy = bands[g]
        a(f'<path d="{band_paths[g]}" opacity="0">'
          f'<animate attributeName="opacity" values="1;1;0;0;1" keyTimes="{kt}" '
          f'dur="{LOOP}s" begin="{INTRO_END}s" repeatCount="indefinite"/>'
          f'<animateTransform attributeName="transform" type="translate" '
          f'values="0 0;0 0;{dx * 10:.0f} {dy * 10:.0f};{dx * 10:.0f} {dy * 10:.0f};0 0" '
          f'keyTimes="{kt}" dur="{LOOP}s" begin="{INTRO_END}s" repeatCount="indefinite"/>'
          f"</path>")
    a("</g>")

    # vignette and shoulder fade: depth over the dots, clipped to the frame
    a(f'<rect x="50" y="92" width="408" height="472" rx="8" fill="url(#vign)"/>')
    a(f'<rect x="50" y="92" width="408" height="472" rx="8" fill="url(#fade)"/>')

    # travellers: morph logo1 -> logo2 -> logo3 -> logo1
    tkt = "0;0.3028;0.4437;0.5352;0.6761;0.7676;0.9085;1"
    a(f'<g opacity="0"><animate attributeName="opacity" values="0;0;1;1;0" '
      f'keyTimes="0;0.2113;0.3028;0.9085;1" dur="{LOOP}s" begin="{INTRO_END}s" '
      f'repeatCount="indefinite"/>')
    for p0, p1, p2, p3 in travellers:
        def pt(p):
            return f"{OX + p[0] * PITCH:.1f} {OY + p[1] * PITCH:.1f}"

        c0 = pt(p0)
        moves = []
        for p in (p0, p1, p2, p3, p0):
            c = pt(p)
            moves.append(f"{float(c.split()[0]) - float(c0.split()[0]):.1f} "
                         f"{float(c.split()[1]) - float(c0.split()[1]):.1f}")
        # carve the 8-keyframe step list out of the 5 stops
        m1, m2, m3, _m0 = moves[1], moves[2], moves[3], moves[4]
        vals = f"0 0;0 0;{m1};{m1};{m2};{m2};{m3};0 0"
        a(f'<circle cx="{c0.split()[0]}" cy="{c0.split()[1]}" r="1.5" fill="{t["traveller"]}">'
          f'<animateTransform attributeName="transform" type="translate" values="{vals}" '
          f'keyTimes="{tkt}" dur="{LOOP}s" begin="{INTRO_END}s" repeatCount="indefinite"/>'
          f"</circle>")
    a("</g>")

    # ---- right: name block + detail rows --------------------------------
    # No dotted leaders: at README scale they read as a smear of slashes, so
    # the structure comes from a bold name block, a rule, and label/value
    # columns instead.
    rx, rw = 484, 652
    right_edge = rx + rw - 24
    a(f'<text x="{right_edge}" y="110" font-family="{FONT}" font-size="11" font-weight="bold" '
      f'fill="{t["faint"]}" letter-spacing="2.6" text-anchor="end">SYSTEM.INFO</text>')

    a(f'<text x="{rx}" y="126" font-family="{FONT}" font-size="27" font-weight="bold" '
      f'letter-spacing="0.4" fill="{t["text"]}">Boya Yashwanth Kumar</text>')
    a(f'<text x="{rx}" y="150" font-family="{FONT}" font-size="14" font-weight="bold" '
      f'fill="{t["cyan"]}">AI Builder · Solo Founder of Ustaad · Google Student Ambassador</text>')
    a(f'<line x1="{rx}" y1="166" x2="{right_edge}" y2="166" stroke="{t["border"]}" '
      f'stroke-width="1.5"/>')

    y = 192
    for label, value in INFO_ROWS:
        value_w = len(value) * CHAR_W
        a(f'<text x="{rx}" y="{y}" font-family="{FONT}" font-size="11" font-weight="bold" '
          f'fill="{t["muted"]}" letter-spacing="1.5">{esc(label.upper())}</text>'
          f'<text x="{right_edge}" y="{y}" font-family="{FONT}" font-size="14" font-weight="bold" '
          f'fill="{t["text"]}" text-anchor="end" textLength="{value_w:.0f}" '
          f'lengthAdjust="spacingAndGlyphs">{esc(value)}</text>')
        y += 22
    y += 6
    a(f'<line x1="{rx}" y1="{y}" x2="{right_edge}" y2="{y}" stroke="{t["border"]}" stroke-width="1"/>')
    pill_y = y + 12
    pill_text = "@" + HANDLE
    pill_w = len(pill_text) * CHAR_W + 32
    a(f'<rect x="{right_edge - pill_w:.0f}" y="{pill_y}" width="{pill_w:.0f}" height="30" rx="15" '
      f'fill="none" stroke="{t["accent"]}" stroke-width="1.5"/>'
      f'<text x="{right_edge:.0f}" y="{pill_y + 20}" font-family="{FONT}" font-size="14" '
      f'font-weight="bold" fill="{t["accent"]}" text-anchor="end">{esc(pill_text)}</text>'
      f'<circle cx="{rx + 5}" cy="{pill_y + 15}" r="4" fill="{t["ok"]}"/>'
      f'<text x="{rx + 18}" y="{pill_y + 20}" font-family="{FONT}" font-size="12" '
      f'fill="{t["faint"]}">all systems operational</text>')

    a(f'<rect x="20" y="20" width="1140" height="570" rx="16" fill="url(#grain)"/>')

    a("</svg>")
    return "\n".join(parts)


def main():
    masks = logo_masks()
    logos = [sample_points(m, N_TRAV) for m in masks]
    print("logo point counts:", [len(p) for p in logos])

    # optimal transport chains
    m12 = transport(logos[0], logos[1])   # logo1 -> logo2
    m23 = transport(logos[1], logos[2])   # logo2 -> logo3
    m31 = transport(logos[2], logos[0])   # logo3 -> logo1
    # traveller i: A[i] -> m12[i] -> m23[match of m12[i] in B] -> m31[...]
    # recover indices: m12[i] is a point in B; find its index via exact match
    def index_of(points, target):
        d = ((points - target) ** 2).sum(axis=1)
        return int(np.argmin(d))
    travellers = []
    for i in range(len(logos[0])):
        p1 = m12[i]
        j = index_of(logos[1], p1)
        p2 = m23[j]
        k = index_of(logos[2], p2)
        p3 = m31[k]
        travellers.append((logos[0][i], p1, p2, p3))
    centroid1 = logos[0].mean(axis=0)  # grid coords

    for name in ("dark", "light"):
        dots = np.load(f"banner/portrait_{name}.npy")
        ys, xs = np.where(dots)
        pts = np.stack([xs, ys], axis=1).astype(float)

        # sparse portraits can afford per-dot labels (they stay small anyway);
        # dense ones chunk so the file does not balloon
        chunk = 1 if dots.sum() < 20000 else CHUNK
        runs = runs_from_dots(dots, chunk)
        ry = np.array([r[0] for r in runs])
        rx = np.array([(r[1] + r[2] - 1) / 2 for r in runs])   # run midpoints

        # intro groups: every group must be spread evenly over the portrait, so
        # the dots "rain in" everywhere instead of sweeping like a wipe. Plain
        # random assignment leaves clumps; instead, split the grid into 10x10
        # cells and deal groups round-robin inside each cell, with a per-cell
        # rotation so neighbouring cells don't fade in as blocks. Labels go on
        # whole runs (see runs_from_dots).
        cells = 10
        cid = (np.clip((ry * cells) // GRID_H, 0, cells - 1) * cells
               + np.clip((rx * cells) // GRID_W, 0, cells - 1))
        grp = np.empty(len(runs), dtype=int)
        order = np.lexsort(((rx.astype(np.int64) * 7) ^ (ry.astype(np.int64) * 13), cid))
        for c in range(cells * cells):
            idx = order[cid[order] == c]
            if len(idx) == 0:
                continue
            grp[idx] = ((np.arange(len(idx)) + (c * 37) % N_INTRO) % N_INTRO) + 1
        intro = paint(np.zeros(dots.shape, dtype=int), runs, grp)

        # drift bands: per-run noise (sigma 4) before grouping -> organic edges
        noisy_y = ry + rng.normal(0, 4, size=len(ry))
        band_ids = np.clip((noisy_y / (GRID_H / N_BANDS)).astype(int), 0, N_BANDS - 1) + 1
        band = paint(np.zeros(dots.shape, dtype=int), runs, band_ids)

        # per-band drift: 42% toward logo-1 centroid
        ys, xs = np.where(dots)
        pts = np.stack([xs, ys], axis=1).astype(float)
        band_dots = band[ys, xs]
        bands = {}
        for g in np.unique(band_ids):
            c = pts[band_dots == g].mean(axis=0)
            d = (centroid1 - c) * 0.42
            bands[int(g)] = (d[0] * PITCH, d[1] * PITCH)

        ev = evenness_metric(intro, dots)
        st = straightness_metric(band)
        print(f"{name}: dots={dots.sum()} evenness={ev:.3f} (target <0.1) "
              f"band-waviness={st:.2f} (organic if >>0)")

        svg = build(name, dots, intro, band, bands, travellers)
        with open(f"{name}.svg", "w", encoding="utf-8") as f:
            f.write(svg)
        print(f"{name}.svg: {len(svg) / 1024:.0f} KB")


if __name__ == "__main__":
    main()
