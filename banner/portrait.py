#!/usr/bin/env python3
"""
Portrait pipeline for the GitHub profile banner (Master Prompt, Phase 1).

photo.png -> crop head+shoulders -> 300x340 grid -> autocontrast + 1.3x
contrast + unsharp mask -> 1-bit dither: Floyd-Steinberg (dark mode) / ordered halftone (light mode).

Outputs (source of truth, kept in git):
  banner/portrait_dark.npy   bool[340,300]  dots ON = lit subject (bg segmented out)
  banner/portrait_light.npy  bool[340,300]  dots ON = dark parts (bg kept)
  banner/mask.npy            bool[340,300]  subject mask at grid resolution
  /tmp/portrait_dark.png, /tmp/portrait_light.png  previews

Run: python3 banner/portrait.py
"""

import numpy as np
from PIL import Image, ImageOps, ImageEnhance, ImageFilter
from scipy import ndimage

GRID_W, GRID_H = 300, 340
ASPECT = GRID_W / GRID_H  # 0.882


def segment_subject(rgb):
    """Background = plain backdrop. Threshold on colour distance from the
    top-strip reference, then binary closing, fill holes, keep largest
    component (PDF spec)."""
    a = rgb.astype(np.int16)
    ref = a[:30, :, :].reshape(-1, 3).mean(axis=0)  # top strip is backdrop
    dist = np.sqrt(((a - ref) ** 2).sum(axis=2))
    mask = dist > 55
    mask = ndimage.binary_closing(mask, structure=np.ones((9, 9)))
    mask = ndimage.binary_fill_holes(mask)
    lab, n = ndimage.label(mask)
    if n > 1:
        sizes = ndimage.sum(mask, lab, range(1, n + 1))
        mask = lab == (1 + int(np.argmax(sizes)))
    return mask


def crop_box(mask):
    """Head-and-shoulders crop: subject bbox + margin, fitted to grid aspect."""
    ys, xs = np.where(mask)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    # frame the head: use upper 72% of the subject height, centred on the face
    h = (y1 - y0) * 0.78
    w = h * ASPECT
    x0c, x1c = cx - w / 2, cx + w / 2
    y0c, y1c = cy - h * 0.62, cy + h * 0.38  # bias upward: face sits high
    H, W = mask.shape
    x0c = max(0, min(W - w, x0c)); y0c = max(0, min(H - h, y0c))
    return (int(x0c), int(y0c), int(x0c + w), int(y0c + h))


def floyd_steinberg(gray, serpentine=True):
    """1-bit Floyd-Steinberg dither, serpentine scan order. Returns bool array
    where True = dot drawn (density proportional to brightness)."""
    f = gray.astype(np.float64) / 255.0
    h, w = f.shape
    out = np.zeros((h, w), dtype=bool)
    for y in range(h):
        xs = range(w) if (y % 2 == 0 or not serpentine) else range(w - 1, -1, -1)
        for x in xs:
            old = f[y, x]
            new = 1.0 if old > 0.5 else 0.0
            out[y, x] = new > 0.5
            err = old - new
            if y % 2 == 0 or not serpentine:
                if x + 1 < w: f[y, x + 1] += err * 7 / 16
                if y + 1 < h:
                    if x > 0: f[y + 1, x - 1] += err * 3 / 16
                    f[y + 1, x] += err * 5 / 16
                    if x + 1 < w: f[y + 1, x + 1] += err * 1 / 16
            else:
                if x > 0: f[y, x - 1] += err * 7 / 16
                if y + 1 < h:
                    if x + 1 < w: f[y + 1, x + 1] += err * 3 / 16
                    f[y + 1, x] += err * 5 / 16
                    if x > 0: f[y + 1, x - 1] += err * 1 / 16
    return out


def bayer_matrix(n=8):
    """Recursive Bayer threshold matrix, values 0..n*n-1."""
    m = np.array([[0, 2], [3, 1]], dtype=np.int64)
    while m.shape[0] < n:
        m = np.block([[4 * m, 4 * m + 2], [4 * m + 3, 4 * m + 1]])
    return m


BAYER = bayer_matrix(8) / 64.0


def ordered_dither(gray, rotate=False, gamma=1.0):
    """1-bit ordered (Bayer 8x8) dither. Looks like a halftone screen rather
    than noise, and — crucially for the SVG — its dots clump into long runs, so
    the light banner stays ~10x smaller than a Floyd-Steinberg equivalent.

    rotate=True samples the screen on the 45-degree lattice (u=x+y, v=x-y).
    It was tried for de-moire and rejected: at this 1.3 px pitch the diagonal
    lattice posterises mid-tones and the face loses its shading. The moire seen
    in the first light builds came from the SVG side (rows shorter than the dot
    pitch left hairlines between them), not from the screen — see PH in
    generate_banner.py. gamma > 1 pushes the darkest areas to solid.
    """
    h, w = gray.shape
    y = np.arange(h)[:, None]
    x = np.arange(w)[None, :]
    if rotate:
        tile = BAYER[(x + y) % 8, (x - y) % 8]
    else:
        tile = BAYER[y % 8, x % 8]
    return (gray / 255.0) ** gamma > tile


def render_preview(dots, path, scale=3, fg=(167, 139, 250), bg=(10, 16, 31)):
    h, w = dots.shape
    img = np.zeros((h * scale, w * scale, 3), dtype=np.uint8)
    img[:, :] = bg
    img[np.repeat(np.repeat(dots, scale, axis=0), scale, axis=1)] = fg
    Image.fromarray(img).save(path)


def main():
    img = Image.open("banner/photo.png").convert("RGB")
    rgb = np.asarray(img)
    mask_full = segment_subject(rgb)
    box = crop_box(mask_full)
    print("crop box:", box)

    crop = img.crop(box)
    crop.save("/tmp/crop_preview.png")
    grid = crop.resize((GRID_W, GRID_H), Image.LANCZOS)
    grid = ImageOps.autocontrast(grid, cutoff=1)
    grid = ImageEnhance.Contrast(grid).enhance(1.3)
    grid = grid.filter(ImageFilter.UnsharpMask(radius=3, percent=140, threshold=2))

    lum = np.asarray(grid.convert("L")).astype(np.float64)
    mask = np.asarray(Image.fromarray((mask_full[box[1]:box[3], box[0]:box[2]] * 255).astype(np.uint8))
                      .resize((GRID_W, GRID_H), Image.NEAREST)) > 127

    # dark mode: dots draw the lit subject, background segmented out
    dark_density = lum * mask
    dark = floyd_steinberg(dark_density)
    dark &= mask  # hard-clear error-diffusion bleed at the mask edge

    # light mode: keep background, dots draw the dark parts
    light = ordered_dither(255.0 - lum)

    np.save("banner/portrait_dark.npy", dark)
    np.save("banner/portrait_light.npy", light)
    np.save("banner/mask.npy", mask)
    render_preview(dark, "/tmp/portrait_dark.png")
    render_preview(light, "/tmp/portrait_light.png", fg=(124, 58, 237), bg=(248, 250, 252))
    print(f"dark dots:  {dark.sum()} / {dark.size}")
    print(f"light dots: {light.sum()} / {light.size}")
    print("saved banner/portrait_dark.npy, portrait_light.npy, mask.npy")


if __name__ == "__main__":
    main()
