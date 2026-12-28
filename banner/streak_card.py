#!/usr/bin/env python3
"""
Contribution streak card, drawn by us.

Why not streak-stats.demolab.com: it is a shared public instance that hits the
GitHub API on every view, and when it is rate-limited it renders an error card
with a sad face and "Failed to retrieve contributions" — which is what appeared
on the live profile. This script asks the API once per workflow run instead and
bakes the numbers into an SVG that always renders.

Run locally:  GITHUB_TOKEN=$(gh auth token) python3 banner/streak_card.py
In CI:        .github/workflows/streak.yml, daily
"""

import json
import os
import sys
import urllib.request
from datetime import date, datetime, timezone

USER = "starrock7205-pixel"
OUT = "assets/streak.svg"

BG = "#05080E"       # same black as the banner
PANEL = "#0A0F18"
BORDER = "#17233A"
TEXT = "#DCE7F5"
MUTED = "#8497B0"
FAINT = "#55677D"
CYAN = "#4D9BFF"     # banner blue
PURPLE = "#7CB8FF"
GREEN = "#22C55E"
FONT = "'Segoe UI', Ubuntu, 'DejaVu Sans', sans-serif"

QUERY = """
query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}
"""


def fetch_days(token):
    body = json.dumps({"query": QUERY, "variables": {"login": USER}}).encode()
    req = urllib.request.Request(
        "https://api.github.com/graphql",
        data=body,
        headers={
            "Authorization": f"bearer {token}",
            "Content-Type": "application/json",
            "User-Agent": "streak-card",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        payload = json.load(r)
    if "errors" in payload:
        raise SystemExit(f"GitHub API error: {payload['errors']}")
    cal = payload["data"]["user"]["contributionsCollection"]["contributionCalendar"]
    days = [(d["date"], d["contributionCount"])
            for w in cal["weeks"] for d in w["contributionDays"]]
    return days, cal["totalContributions"]


def streaks(days):
    """current + longest streak.

    The current streak is still alive if today is empty but yesterday was not —
    you have not necessarily missed today yet — so an empty today is skipped
    rather than breaking the run.
    """
    today = datetime.now(timezone.utc).date().isoformat()
    seq = [(d, c) for d, c in days if d <= today]
    longest = run = 0
    for _, c in seq:
        run = run + 1 if c > 0 else 0
        longest = max(longest, run)

    current = 0
    tail = list(reversed(seq))
    if tail and tail[0][0] == today and tail[0][1] == 0:
        tail = tail[1:]                      # today not over yet
    for _, c in tail:
        if c > 0:
            current += 1
        else:
            break
    return current, longest


def weekly(days):
    """Totals per calendar week, oldest first — the sparkline."""
    out = []
    for i in range(0, len(days), 7):
        out.append(sum(c for _, c in days[i:i + 7]))
    return out


def build(current, longest, total, weeks):
    W, H = 1180, 150
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" '
        f'viewBox="0 0 {W} {H}" role="img" aria-label="Contribution streak">',
        f'<title>Contribution streak</title>',
        f'<rect x="0.75" y="0.75" width="{W - 1.5}" height="{H - 1.5}" rx="12" '
        f'fill="{BG}" stroke="{BORDER}" stroke-width="1.5"/>',
        f'<text x="28" y="32" font-family="{FONT}" font-size="13" font-weight="bold" '
        f'fill="{CYAN}" letter-spacing="2.4">STREAK.STATS</text>',
    ]

    cols = [("CURRENT STREAK", f"{current}", "days", GREEN),
            ("LONGEST STREAK", f"{longest}", "days", PURPLE),
            ("CONTRIBUTIONS", f"{total}", "last 12 months", CYAN)]
    x = 28
    for label, value, unit, colour in cols:
        parts += [
            f'<text x="{x}" y="66" font-family="{FONT}" font-size="11" '
            f'fill="{FAINT}" letter-spacing="1.6">{label}</text>',
            f'<text x="{x}" y="112" font-family="{FONT}" font-size="42" font-weight="bold" '
            f'fill="{colour}">{value}</text>',
            f'<text x="{x + 10 + len(value) * 26}" y="112" font-family="{FONT}" '
            f'font-size="12" fill="{MUTED}">{unit}</text>',
        ]
        x += 200

    # sparkline: one bar per week, scaled to the busiest week
    bx, by, bw, bh = 640, 74, 520, 52
    peak = max(weeks) or 1
    step = bw / len(weeks)
    for i, v in enumerate(weeks):
        h = max(2.0, v / peak * bh)
        colour = CYAN if v == peak else (PURPLE if v else "#243043")
        parts.append(
            f'<rect x="{bx + i * step:.1f}" y="{by + bh - h:.1f}" '
            f'width="{max(2.0, step - 2.2):.1f}" height="{h:.1f}" rx="1.4" fill="{colour}"/>')
    parts.append(f'<text x="{bx}" y="142" font-family="{FONT}" font-size="10" '
                 f'fill="{FAINT}" letter-spacing="1.2">WEEKLY · LAST 12 MONTHS</text>')
    parts.append("</svg>")
    return "\n".join(parts)


def main():
    token = os.environ.get("GITHUB_TOKEN")
    if not token:
        raise SystemExit("GITHUB_TOKEN is not set")
    days, total = fetch_days(token)
    current, longest = streaks(days)
    svg = build(current, longest, total, weekly(days))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(svg + "\n")
    print(f"{OUT}: current={current} longest={longest} total={total} weeks={len(weekly(days))}")


if __name__ == "__main__":
    sys.exit(main())
