#!/usr/bin/env python3
"""
Animated terminal banner generator for the GitHub profile.

Run:  python3 banner/generate_banner.py
Output: dark.svg and light.svg in the repo root.

To change what the banner says, edit INFO_ROWS / CODE_LINES / SKILLS below
and re-run this script. The SVGs are the build output, this file is the source.
"""

import math

W, H = 1180, 610
CHAR_W = 8.4  # px per character at 14px monospace (used for dotted leaders)

HANDLE = "starrock7205-pixel"

# --- Content (edit these) ---------------------------------------------------
INFO_ROWS = [
    ("Subject", "Boya Yashwanth Kumar"),
    ("Role", "AI Builder · Solo Founder, Ustaad"),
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
    ("Grid.GitHub", "@" + HANDLE),
]

CODE_LINES = [
    ("$", "whoami", "cmd"),
    (">", "Boya Yashwanth Kumar", "out"),
    ("$", "cat mission.txt", "cmd"),
    (">", "AI Security & Agents", "out"),
    ("$", "git push origin main", "cmd"),
    (">", "shipping daily", "out"),
]

SKILLS = [
    ("Python", 85),
    ("JavaScript", 75),
    ("Django", 70),
]

# --- Themes -----------------------------------------------------------------
THEMES = {
    "dark": dict(
        bg1="#0A101F", bg2="#0D1830", panel="#0B1424", panel2="#0E1A30",
        border="#1E3A4C", titlebar="#0D1B2E",
        text="#E2E8F0", muted="#94A3B8", faint="#64748B",
        cyan="#22D3EE", cyan_dark="#0891B2", accent="#10B981",
        purple="#A78BFA", red="#F87171", dot="#334155",
        leader="#475569", grid="rgba(34,211,238,0.05)",
        bar_bg="#1E293B", code_cmd="#22D3EE", code_out="#A78BFA",
    ),
    "light": dict(
        bg1="#F8FAFC", bg2="#EFF6FF", panel="#FFFFFF", panel2="#F1F5F9",
        border="#CBD5E1", titlebar="#F1F5F9",
        text="#0F172A", muted="#475569", faint="#94A3B8",
        cyan="#0891B2", cyan_dark="#0E7490", accent="#059669",
        purple="#7C3AED", red="#DC2626", dot="#CBD5E1",
        leader="#94A3B8", grid="rgba(8,145,178,0.06)",
        bar_bg="#E2E8F0", code_cmd="#0891B2", code_out="#7C3AED",
    ),
}

FONT = "'JetBrains Mono','Fira Code','Cascadia Code',Consolas,'DejaVu Sans Mono',monospace"


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def dotted_leader(x1, x2, y, color):
    """Dots between x1 and x2 at height y."""
    dots = []
    x = x1
    while x <= x2:
        dots.append(f'<circle cx="{x:.1f}" cy="{y}" r="1.3" fill="{color}" opacity="0.55"/>')
        x += 7
    return "".join(dots)


def build(theme_name):
    t = THEMES[theme_name]
    parts = []
    a = parts.append

    a(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">')
    a("<defs>")
    a(f'<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">'
      f'<stop offset="0" stop-color="{t["bg1"]}"/><stop offset="1" stop-color="{t["bg2"]}"/></linearGradient>')
    a(f'<pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse">'
      f'<circle cx="2" cy="2" r="1.2" fill="{t["grid"]}"/></pattern>')
    a("</defs>")

    # background
    a(f'<rect width="{W}" height="{H}" fill="url(#bg)"/>')
    a(f'<rect width="{W}" height="{H}" fill="url(#grid)"/>')

    # floating particles
    particles = [(120, 90, 14, 9), (1050, 120, 18, 11), (980, 520, 12, 8),
                 (200, 540, 16, 10), (620, 70, 10, 7), (560, 560, 13, 9),
                 (1120, 300, 11, 8), (60, 320, 12, 9)]
    for i, (px, py, r, dur) in enumerate(particles):
        dy = 10 + (i % 3) * 6
        a(f'<circle cx="{px}" cy="{py}" r="{r / 4:.1f}" fill="{t["cyan"]}" opacity="0.35">'
          f'<animate attributeName="cy" values="{py};{py - dy};{py}" dur="{dur}s" repeatCount="indefinite"/>'
          f'<animate attributeName="opacity" values="0.15;0.5;0.15" dur="{dur}s" repeatCount="indefinite"/>'
          f"</circle>")

    # terminal window
    a(f'<rect x="20" y="20" width="1140" height="570" rx="16" fill="{t["panel"]}" '
      f'stroke="{t["border"]}" stroke-width="1.5"/>')
    a(f'<path d="M20 36 a16 16 0 0 1 16 -16 h1108 a16 16 0 0 1 16 16 v10 h-1140 z" fill="{t["titlebar"]}"/>')
    a(f'<line x1="20" y1="66" x2="1160" y2="66" stroke="{t["border"]}" stroke-width="1"/>')

    # traffic lights
    for cx, col in [(48, "#FF5F57"), (70, "#FEBC2E"), (92, "#28C840")]:
        a(f'<circle cx="{cx}" cy="43" r="6" fill="{col}"/>')

    # title
    a(f'<text x="116" y="48" font-family="{FONT}" font-size="13" fill="{t["muted"]}">profile.sh --live</text>')

    # LIVE badge (pulsing)
    live_x = 1064
    a(f'<g><circle cx="{live_x}" cy="43" r="5" fill="{t["red"]}">'
      f'<animate attributeName="r" values="5;7;5" dur="1.6s" repeatCount="indefinite"/>'
      f'<animate attributeName="opacity" values="1;0.5;1" dur="1.6s" repeatCount="indefinite"/></circle>'
      f'<text x="{live_x + 12}" y="48" font-family="{FONT}" font-size="12" font-weight="bold" '
      f'fill="{t["red"]}" letter-spacing="2">LIVE</text></g>')

    # ---- left panel: code animation -------------------------------------
    lx, lw = 44, 400
    a(f'<rect x="{lx}" y="86" width="{lw}" height="484" rx="12" fill="{t["panel2"]}" stroke="{t["border"]}" stroke-width="1"/>')

    # watermark glyph
    a(f'<text x="{lx + lw - 24}" y="300" font-family="{FONT}" font-size="150" font-weight="bold" '
      f'fill="{t["cyan"]}" opacity="0.07" text-anchor="end">&lt;/&gt;</text>')

    a(f'<text x="{lx + 24}" y="122" font-family="{FONT}" font-size="13" font-weight="bold" '
      f'fill="{t["cyan"]}" letter-spacing="2">TERMINAL</text>')

    # code lines: stagger in, loop every 9s
    loop = 9.0
    line_h = 30
    y0 = 158
    for i, (prompt, text, kind) in enumerate(CODE_LINES):
        y = y0 + i * line_h
        begin = i * 0.9
        # visible from `begin` until end of loop
        kt_in = begin / loop
        kt_out = 0.94
        color = t["code_cmd"] if kind == "cmd" else t["code_out"]
        a(f'<g opacity="0">'
          f'<animate attributeName="opacity" values="0;1;1;0" '
          f'keyTimes="0;{kt_in:.3f};{kt_out:.3f};1" dur="{loop}s" repeatCount="indefinite"/>'
          f'<text x="{lx + 24}" y="{y}" font-family="{FONT}" font-size="14" fill="{t["accent"]}" font-weight="bold">{esc(prompt)}</text>'
          f'<text x="{lx + 48}" y="{y}" font-family="{FONT}" font-size="14" fill="{color}">{esc(text)}</text>'
          f"</g>")

    # blinking cursor after last line
    cur_x = lx + 48 + len(CODE_LINES[-1][1]) * CHAR_W + 6
    cur_y = y0 + (len(CODE_LINES) - 1) * line_h
    a(f'<rect x="{cur_x:.0f}" y="{cur_y - 13}" width="9" height="17" fill="{t["accent"]}">'
      f'<animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite"/></rect>')

    # skills bars
    sy = 392
    a(f'<text x="{lx + 24}" y="{sy}" font-family="{FONT}" font-size="13" font-weight="bold" '
      f'fill="{t["cyan"]}" letter-spacing="2">SKILLS</text>')
    bar_w = lw - 48 - 52  # leave room for %
    for i, (name, pct) in enumerate(SKILLS):
        by = sy + 22 + i * 34
        fill_w = bar_w * pct / 100
        a(f'<text x="{lx + 24}" y="{by + 12}" font-family="{FONT}" font-size="12" fill="{t["muted"]}">{esc(name)}</text>')
        a(f'<rect x="{lx + 24}" y="{by + 18}" width="{bar_w}" height="8" rx="4" fill="{t["bar_bg"]}"/>')
        a(f'<rect x="{lx + 24}" y="{by + 18}" width="0" height="8" rx="4" fill="{t["accent"]}">'
          f'<animate attributeName="width" from="0" to="{fill_w:.0f}" dur="1.4s" begin="{0.6 + i * 0.25:.2f}s" fill="freeze"/></rect>')
        a(f'<text x="{lx + 24 + bar_w + 10}" y="{by + 26}" font-family="{FONT}" font-size="12" '
          f'fill="{t["muted"]}">{pct}%</text>')

    # ---- right panel: SYSTEM.INFO ---------------------------------------
    rx, rw = 484, 652
    right_edge = rx + rw - 24
    a(f'<text x="{rx}" y="122" font-family="{FONT}" font-size="13" font-weight="bold" '
      f'fill="{t["cyan"]}" letter-spacing="2">SYSTEM.INFO</text>')

    row_h = 23
    y = 140
    for i, (label, value) in enumerate(INFO_ROWS):
        label_end = rx + len(label) * CHAR_W
        value_w = len(value) * CHAR_W
        value_start = right_edge - value_w
        begin = 0.15 + i * 0.07
        a(f'<g opacity="0"><animate attributeName="opacity" from="0" to="1" dur="0.5s" '
          f'begin="{begin:.2f}s" fill="freeze"/>'
          f'<text x="{rx}" y="{y}" font-family="{FONT}" font-size="14" fill="{t["muted"]}">{esc(label)}</text>'
          f"{dotted_leader(label_end + 10, value_start - 10, y - 4, t['leader'])}"
          f'<text x="{right_edge}" y="{y}" font-family="{FONT}" font-size="14" fill="{t["text"]}" '
          f'text-anchor="end" textLength="{value_w:.0f}" lengthAdjust="spacingAndGlyphs">{esc(value)}</text>'
          f"</g>")
        y += row_h

    # divider + handle pill
    y += 6
    a(f'<line x1="{rx}" y1="{y}" x2="{right_edge}" y2="{y}" stroke="{t["border"]}" stroke-width="1"/>')
    pill_y = y + 16
    pill_text = "@" + HANDLE
    pill_w = len(pill_text) * CHAR_W + 32
    pill_x = right_edge - pill_w
    a(f'<g opacity="0"><animate attributeName="opacity" from="0" to="1" dur="0.5s" begin="1.2s" fill="freeze"/>'
      f'<rect x="{pill_x:.0f}" y="{pill_y}" width="{pill_w:.0f}" height="30" rx="15" fill="none" '
      f'stroke="{t["accent"]}" stroke-width="1.5"/>'
      f'<text x="{right_edge:.0f}" y="{pill_y + 20}" font-family="{FONT}" font-size="14" font-weight="bold" '
      f'fill="{t["accent"]}" text-anchor="end">{esc(pill_text)}</text></g>')

    # footer status line
    a(f'<text x="{rx}" y="{pill_y + 20}" font-family="{FONT}" font-size="12" fill="{t["faint"]}">'
      f'● all systems operational</text>')

    a("</svg>")
    return "\n".join(parts)


def main():
    for name in ("dark", "light"):
        svg = build(name)
        path = f"{name}.svg"
        with open(path, "w", encoding="utf-8") as f:
            f.write(svg)
        print(f"{path}: {len(svg) / 1024:.1f} KB")


if __name__ == "__main__":
    main()
