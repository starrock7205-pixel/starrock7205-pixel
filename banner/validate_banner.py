#!/usr/bin/env python3
"""
Self-check for dark.svg / light.svg.

There is no SVG rasteriser in this toolchain, so instead of eyeballing a
preview this script reads the generated files back and re-derives the dot grid
from the path data, then compares it with the .npy portrait that produced it.
It also checks the animation timing tables (values/keyTimes must have the same
number of entries) and GitHub's practical size ceiling.

Run: python3 banner/validate_banner.py
"""

import re
import sys
import xml.etree.ElementTree as ET

import numpy as np

from generate_banner import GRID_H, GRID_W, OX, OY, PH, PITCH

NS = "{http://www.w3.org/2000/svg}"
SIZE_CAP_KB = 1024          # keep each theme comfortably under 1 MB


def parse_runs(d):
    """Parse the subset of path data we emit: M/m then h runs (tenths of a px)."""
    toks = re.findall(r"[MmHh]|-?\d+", d)
    i, x, y, out = 0, 0, 0, []
    while i < len(toks):
        c = toks[i]
        if c in "Mm":
            dx, dy = int(toks[i + 1]), int(toks[i + 2])
            i += 3
            x, y = (x + dx, y + dy) if c == "m" else (dx, dy)
        elif c in "Hh":
            w = int(toks[i + 1])
            i += 2
            out.append((x, x + w, y))
            x += w
        else:
            raise ValueError(f"unexpected token {c!r} in path data")
    return out


def check_animations(svg_text):
    """Every <animate>/<animateTransform> must have len(values) == len(keyTimes)."""
    n = 0
    for tag in ("animate", "animateTransform"):
        for m in re.finditer(rf"<{tag}\b([^>]*)>", svg_text):
            attrs = dict(re.findall(r'([\w:-]+)="([^"]*)"', m.group(1)))
            vals = attrs.get("values")
            kt = attrs.get("keyTimes")
            if vals and kt and ";" in vals:
                if len(vals.split(";")) != len(kt.split(";")):
                    raise AssertionError(
                        f"{tag} values/keyTimes mismatch: {vals[:40]}... vs {kt}")
            if "dur" not in attrs or "repeatCount" not in attrs and "fill" not in attrs:
                raise AssertionError(f"{tag} missing dur/repeatCount: {m.group(1)[:80]}")
            n += 1
    return n


def check(theme):
    path = f"{theme}.svg"
    text = open(path, encoding="utf-8").read()
    root = ET.fromstring(text)                      # well-formedness

    size_kb = len(text.encode()) / 1024
    assert size_kb < SIZE_CAP_KB, f"{path} is {size_kb:.0f} KB (cap {SIZE_CAP_KB} KB)"

    groups = [g for g in root.iter(f"{NS}g")
              if g.get("transform") == f"translate({OX},{OY}) scale(0.1)"]
    assert len(groups) == 1, f"expected one dot group, found {len(groups)}"
    assert groups[0].get("stroke-width") == f"{PH * 10:.1f}"

    cov = np.zeros((GRID_H, GRID_W), dtype=bool)
    segs = 0
    for p in groups[0].findall(f"{NS}path"):
        for xa, xb, yc in parse_runs(p.get("d")):
            row = (yc / 10 - PH / 2) / PITCH
            c0, c1 = (xa / 10) / PITCH, (xb / 10) / PITCH
            assert abs(row - round(row)) < 0.25, f"row drift {row}"
            assert c1 > c0, f"empty run at {xa}"
            cov[int(round(row)), int(round(c0)):int(round(c1))] = True
            segs += 1

    want = np.load(f"banner/portrait_{theme}.npy")
    assert np.array_equal(cov, want), (
        f"{path} dot grid differs from portrait_{theme}.npy "
        f"({(cov ^ want).sum()} cells)")

    anims = check_animations(text)
    paths = len(groups[0].findall(f"{NS}path"))
    travellers = len(re.findall(r'<circle[^>]*r="1\.5"', text))  # traveller radius
    print(f"{theme}.svg  {size_kb:6.0f} KB  dots={int(want.sum()):6d}  "
          f"segments={segs:6d}  layers={paths:3d}  animations={anims:5d}  "
          f"travellers={travellers:4d}  OK")


def main():
    for theme in ("dark", "light"):
        check(theme)
    print("\nboth banners valid")


if __name__ == "__main__":
    sys.exit(main())
