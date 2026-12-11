#!/usr/bin/env python3
"""Proposal N 「SPARK」— v29 round-2 whole-composition mock (desktop 800px).

Direction: radial/field instruments. The streak becomes a semicircle day
gauge (210 of a 365-day year — honest sweep), languages become vertical
equalizer columns per scope (shared hue legend), and the 72h window becomes
a real event scatter: every one of the 30 feed events plotted at its true
age, stacked into lanes — no bucket aggregation, no invented shape.

Real data: production snapshot dumps 2026-11-30 (.tmp/realdata/*).
"""
import html, os, math
OUT = os.path.dirname(os.path.abspath(__file__))

INK = '#1f2328'; MUT = '#525c68'; MUT2 = '#68717d'; FAINT = '#8b949e'
LINE = '#d1d9e0'; TRACK = '#eaeef2'; PANEL = '#f6f8fa'
DISCORD = '#5865f2'; OFFLINE = '#8b949e'
ACC = '#0969da'; PUR = '#8250df'; GRN = '#1a7f37'; ORG = '#bc4c00'
SANS = "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif"
MONO = "ui-monospace,'SF Mono',Menlo,Consolas,monospace"

def esc(s): return html.escape(s, quote=True)
def T(x, y, s, size=13, fill=INK, weight=400, anchor='start', mono=False, ls=0, op=1):
    fam = MONO if mono else SANS
    return (f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="{fam}" '
            f'font-size="{size}" font-weight="{weight}" fill="{fill}" '
            f'letter-spacing="{ls}" opacity="{op}">{esc(s)}</text>')
def R(x, y, w, h, rx=0, fill='none', stroke='none', sw=1, op=1, extra=''):
    o = '' if 'opacity' in extra else f' opacity="{op}"'
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{o} {extra}/>'
def C(cx, cy, r, fill='none', stroke='none', sw=1, op=1, extra=''):
    o = '' if 'opacity' in extra else f' opacity="{op}"'
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{o} {extra}/>'
def P(d, fill='none', stroke='none', sw=1, op=1, extra=''):
    o = '' if 'opacity' in extra else f' opacity="{op}"'
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{o} {extra}/>'
def LN(x1, y1, x2, y2, stroke=LINE, sw=1, op=1, dash=''):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}" opacity="{op}"{d}/>'
def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" font-family="{SANS}">{body}</svg>'

DISCORD_PATH = ("M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25"
    "a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37"
    "a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.058a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03"
    ".a078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892"
    ".a077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0"
    "a.074.074 0 0 1 .078.009c.12.099.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892"
    ".a077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03"
    ".a077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"
    "M8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42"
    " 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419"
    " 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z")

def discord_chip(x, y, s=30):
    return (R(x, y, s, s, rx=8, fill=DISCORD, op=1)
            + f'<g transform="translate({x+3.6},{y+3.6}) scale({(s-7.2)/24:.4f})">'
              f'<path d="{DISCORD_PATH}" fill="#ffffff"/></g>')

def semicircle_gauge(cx, cy, r, frac, color, sw=7):
    """Top semicircle arc: track + fill sweep of `frac` of the half-circle."""
    x1, y1 = cx - r, cy
    x2, y2 = cx + r, cy
    track = P(f'M{x1},{y1} A{r},{r} 0 0 1 {x2},{y2}', stroke=TRACK, sw=sw)
    # end point at angle 180 - frac*180 degrees
    ang = math.radians(180 - frac * 180)
    ex, ey = cx + r * math.cos(ang), cy - r * math.sin(ang)
    large = 1 if frac * 180 > 180 else 0
    fill = P(f'M{x1},{y1} A{r},{r} 0 0 1 {ex:.1f},{ey:.1f}', stroke=color, sw=sw)
    return track + fill

# ---------------- identity (800 x 140) ----------------
# Same §26.2 contract; Discord module restyled as a bordered instrument
# card with a status pip row — variant of the auxiliary module, not a
# service head.
def identity():
    b = []
    b.append('<defs><clipPath id="av"><circle cx="48" cy="70" r="26"/></clipPath></defs>')
    b.append(C(48, 70, 27, fill='none', stroke=LINE, sw=1))
    b.append(C(48, 70, 26, fill=PANEL))
    b.append('<image href="https://avatars.githubusercontent.com/u/176191237?v=4" x="22" y="44" width="52" height="52" clip-path="url(#av)"/>')
    b.append(T(96, 62, 'rebuildup', 30, INK, 800, ls=-0.6))
    b.append(T(96, 88, 'After Effects tools · Web apps · Motion design', 14, MUT))
    b.append(T(96, 118, 'github data synced Nov 30 · 09:00 JST', 11, FAINT))
    # Discord module cols 7-11, vertically centred
    px, py, pw, ph = 472, 24, 304, 92
    b.append(R(px, py, pw, ph, rx=10, fill=PANEL, stroke=LINE, sw=1))
    b.append(discord_chip(px + 16, py + 18, 30))
    b.append(T(px + 58, py + 36, 'samuido', 14, INK, 700))
    b.append(C(px + 60, py + 58, 3.5, fill=OFFLINE))
    b.append(T(px + 70, py + 62, 'offline', 12, MUT))
    b.append(T(px + 16, py + 78, '—', 12, FAINT))
    b.append(T(px + pw - 14, py + 56, 'no current activity', 11, MUT2, anchor='end'))
    b.append(T(px + pw - 14, py + 78, 'discord synced Nov 30 · 11:57 JST', 11, FAINT, anchor='end'))
    return svg(800, 140, ''.join(b))

# ---------------- vitals (800 x 196) ----------------
# Left: semicircle day gauge for the streak. Right: contributions hero,
# last-year share bar, rank ring, bound detail phrases.
def vitals():
    b = []
    b.append(T(24, 28, 'CURRENT STREAK', 12, MUT2, 700, ls=1.4))
    # gauge: cx=190 cy=146 r=100 -> top y=46, span x90-290
    b.append(semicircle_gauge(190, 146, 100, 210 / 365, ORG, sw=8))
    # tick at the fill end
    ang = math.radians(180 - (210 / 365) * 180)
    tx, ty = 190 + 100 * math.cos(ang), 146 - 100 * math.sin(ang)
    b.append(C(tx, ty, 4.5, fill=ORG))
    b.append(T(190, 112, '210', 46, INK, 800, ls=-1.5, anchor='middle', mono=True))
    b.append(T(190, 138, 'days', 15, MUT, 500, anchor='middle'))
    b.append(T(190, 162, 'consecutive days · longest 210 · of a 365-day year', 11, FAINT, anchor='middle'))
    # right zone: contributions + rank
    b.append(T(356, 28, 'CONTRIBUTIONS', 12, MUT2, 700, ls=1.4))
    b.append(T(356, 88, '40,187', 46, INK, 800, ls=-1.5, mono=True))
    b.append(T(546, 88, 'all time', 17, MUT, 500))
    b.append(R(356, 104, 230, 6, rx=3, fill=TRACK))
    b.append(R(356, 104, 230 * 18970 / 40187, 6, rx=3, fill=ACC, op=0.9))
    b.append(T(356, 124, '18,970 in the last year', 11, FAINT))
    rx, ry, rr = 716, 62, 24
    c = 2 * math.pi * rr
    b.append(C(rx, ry, rr, fill='none', stroke=TRACK, sw=5))
    b.append(C(rx, ry, rr, fill='none', stroke=PUR, sw=5,
              extra=f'stroke-dasharray="{c*0.398:.1f} {c:.1f}" transform="rotate(-90 {rx} {ry})"'))
    b.append(T(rx, ry + 4, 'B+', 13, INK, 800, anchor='middle'))
    b.append(T(rx, ry + rr + 14, 'top 40%', 11, INK, 700, anchor='middle'))
    b.append(T(776, 124, 'all-time model inputs', 11, FAINT, anchor='end'))
    # full-width detail strip
    b.append(LN(24, 172, 776, 172, LINE, 1, 0.7))
    b.append(T(24, 190, '26,974 commits · 6,709 PRs · 5,834 issues · 28 repos · 53,555 stars contributed', 12, INK, 600))
    return svg(800, 196, ''.join(b))

# ---------------- top-langs (800 x 152) ----------------
# Vertical equalizer: one group of four hue bars per scope, heights
# proportional to share; ONE shared legend because hues are consistent.
LANG = {'TypeScript': '#3178c6', 'Rust': '#dea584', 'JavaScript': '#f1e05a',
        'Other': '#8b949e'}
SCOPES = [
    ('ALL REPOS',      [('TypeScript', 51.1), ('Rust', 16.2), ('JavaScript', 16.0), ('Other', 16.7)]),
    ('OWNED',          [('TypeScript', 52.9), ('JavaScript', 18.7), ('Rust', 10.8), ('Other', 17.6)]),
    ('PARTICIPATED',   [('TypeScript', 46.3), ('Rust', 30.6), ('JavaScript', 8.8), ('Other', 14.3)]),
]
GROUP_X = [60, 330, 600]   # left edge of each 150px group (4 bars x 30 + 3 gaps x 10)
BAR_W, BAR_GAP, BASE_Y, MAX_H = 30, 10, 118, 84
def top_langs():
    b = []
    for gi, (scope, segs) in enumerate(SCOPES):
        gx = GROUP_X[gi]
        gcx = gx + 75
        b.append(T(gcx, 22, scope, 11, MUT2, 700, ls=1.0, anchor='middle'))
        for bi, (name, pct) in enumerate(segs):
            bx = gx + bi * (BAR_W + BAR_GAP)
            h = MAX_H * pct / 55.0
            top = BASE_Y - h
            b.append(R(bx, top, BAR_W, h, rx=3, fill=LANG[name], op=0.55 if name == 'Other' else 1))
            b.append(T(bx + BAR_W / 2, top - 5, f'{pct:.1f}%', 11, MUT2, anchor='middle'))
        # baseline tick under each group
        b.append(LN(gx, BASE_Y + 2, gx + 4 * BAR_W + 3 * BAR_GAP, BASE_Y + 2, LINE, 1, 0.8))
    # shared legend — hues are consistent across scopes, names bind once
    lx = 24
    ly = 144
    seen = []
    for _, segs in SCOPES:
        for n, _ in segs:
            if n not in seen:
                seen.append(n)
    for name in seen:
        b.append(R(lx, ly - 9, 9, 9, rx=2, fill=LANG[name], op=0.55 if name == 'Other' else 1))
        b.append(T(lx + 14, ly, name, 11, MUT, 500))
        lx += 14 + len(name) * 6.1 + 22
    b.append(T(776, ly, 'share of repository language bytes', 11, FAINT, anchor='end'))
    return svg(800, 152, ''.join(b))

# ---------------- activity-map (800 x 456) ----------------
ROWS = [('FlashBeat', 2078, 574), ('ty-plus', 1251, 478),
        ('my-web-2026', 1053, 455), ('hoxay', 1005, 449),
        ('ae-devtools', 630, 235), ('Other public (42)', 2876, 1448),
        ('Private repos', 1682, 786)]
# real feed event ages in hours before observation (2026-11-30T00:00Z)
EVENT_AGES = [61.05, 60.94, 60.9, 57.68, 57.3, 56.92, 56.49, 56.49, 55.55, 55.29,
              55.26, 54.61, 54.56, 54.43, 53.56, 53.56, 53.26, 24.72, 24.69, 24.59,
              24.18, 24.06, 12.05, 12.04, 12.02, 11.99, 11.9, 11.75, 0.03, 0.02]
EVENTS = [('commented', 'skill-graph', 'Nov 29 23:58'),
          ('created', 'ty-plus', 'Nov 28 23:56'),
          ('created', 'hoxay', 'Nov 28 23:49'),
          ('pushed', 'my-web-2026', 'Nov 27 17:34'),
          ('deleted', 'FlashBeat', 'Nov 27 15:31')]
def activity():
    b = []
    b.append(T(24, 30, 'GITHUB ACTIVITY', 16, INK, 800, ls=0.6))
    b.append(T(776, 30, 'last 30 days · observed Nov 30 · 09:00 JST', 11, MUT2, anchor='end'))
    maxc = 2876
    y = 54
    for i, (name, c, pr) in enumerate(ROWS):
        dim = name.startswith('Other') or name == 'Private repos'
        ry = y + i * 30
        b.append(T(24, ry, name, 14, MUT if dim else INK, 600 if not dim else 500))
        bw = 340 * c / maxc
        b.append(R(210, ry - 10, 340, 12, rx=6, fill=TRACK))
        b.append(R(210, ry - 10, max(bw, 2), 12, rx=6, fill=ACC, op=0.15 + 0.62 * (bw / 340)))
        cs = f'{c/1000:.1f}k' if c >= 1000 else str(c)
        ps = f'{pr/1000:.1f}k' if pr >= 1000 else str(pr)
        b.append(T(664, ry, f'{ps} PRs', 12, MUT2, anchor='end'))
        b.append(T(776, ry, f'{cs} commits', 15, INK, 700, anchor='end'))
    ty = y + 7 * 30 + 14
    b.append(T(24, ty, 'Total — 10.6k commits · 4.4k PRs · 55 active repos', 13, INK, 700))
    b.append(T(776, ty, 'bar = commits · max 2.9k', 11, FAINT, anchor='end'))
    # --- bottom split ---
    py = ty + 34
    b.append(T(24, py, 'LAST 72 HOURS', 12, MUT2, 700, ls=1.2))
    b.append(T(776, py, '30 events · one dot per event', 11, MUT2, anchor='end'))
    b.append(T(430, py, 'RECENT EVENTS', 12, MUT2, 700, ls=1.2))
    # event scatter: x = true age (72h -> now), lanes stacked upward
    plotx, plotw, base = 24, 360, py + 58
    lane_y = []   # (x, lane) occupancy for greedy stacking
    dots = []
    for age in sorted(EVENT_AGES):          # oldest (largest age) first -> left to right
        x = plotx + (72 - age) / 72 * plotw
        lane = 0
        while any(abs(x - lx) < 7 and ln == lane for lx, ln in lane_y):
            lane += 1
        lane_y.append((x, lane))
        dots.append((x, base - 6 - lane * 7, age))
    b.append(LN(plotx, base, plotx + plotw, base, MUT2, 1))
    for x, yy, age in dots:
        op = 0.45 + 0.5 * min(1, (72 - age) / 72 * 0 + 0.55)  # uniform-ish, recent slightly stronger
        b.append(C(x, yy, 3, fill=ACC, op=0.55 + 0.35 * (1 - age / 72)))
    b.append(T(plotx, base + 16, '72h ago', 11, FAINT))
    b.append(T(plotx + plotw, base + 16, 'now', 11, FAINT, anchor='end'))
    # events ledger
    ey = py + 20
    for verb, repo, ts in EVENTS:
        b.append(T(430, ey, verb, 12, INK, 600))
        b.append(T(520, ey, repo, 11, MUT, 500))
        b.append(T(776, ey, ts, 11, FAINT, anchor='end'))
        ey += 20
    b.append(T(430, ey, '+26 more in window', 11, MUT, 500))
    bottom = ey + 12
    return svg(800, bottom + 10, ''.join(b))

for name, fn in [('identity', identity), ('vitals', vitals),
                 ('top-langs', top_langs), ('activity-map', activity)]:
    open(os.path.join(OUT, name + '.svg'), 'w').write(fn())
    print(name, 'written')
