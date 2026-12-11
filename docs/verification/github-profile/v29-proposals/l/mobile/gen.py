#!/usr/bin/env python3
"""Proposal L-mobile 「GAUGE」— 400px re-grid of the desktop GAUGE mock.

Same instruments re-gridded for the phone canvas: Discord stays an open-row
flow (no panel — §26.2 mobile rule), rank ring shrinks but keeps its arc,
repo records keep two-line structure, pulse runs full width, language
legends wrap to two lines so no item clips the right edge.

Canvas 400, margin 16, 6 cols, gutter 12, 4px baseline.
Real data 2026-11-30. Budget: 4-surface total <= 1172 (H mobile
196+228+232+516).
"""
import html, os, math
OUT = os.path.dirname(os.path.abspath(__file__))
W = 400
INK = '#1f2328'; MUT = '#525c68'; MUT2 = '#68717d'; FAINT = '#6e7781'
LINE = '#d1d9e0'; TRACK = '#eaeef2'; PANEL = '#f6f8fa'
DISCORD = '#5865f2'; OFFLINE = '#8b949e'
ACC = '#0969da'; PUR = '#8250df'; GRN = '#1a7f37'; ORG = '#bc4c00'
SANS = "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif"
MONO = "ui-monospace,'SF Mono',Menlo,Consolas,monospace"
M = 16
CW = W - 2 * M  # 368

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
def svg(h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{h}" viewBox="0 0 {W} {h}" font-family="{SANS}">{body}</svg>'

def ring(cx, cy, r, pct, color, sw=4, track=TRACK):
    c = 2 * math.pi * r
    dash = f"{c * pct:.1f} {c:.1f}"
    return (C(cx, cy, r, fill='none', stroke=track, sw=sw)
            + C(cx, cy, r, fill='none', stroke=color, sw=sw,
                extra=f'stroke-dasharray="{dash}" transform="rotate(-90 {cx} {cy})"'))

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

def discord_chip(x, y, s=20):
    return (R(x, y, s, s, rx=5, fill=DISCORD, op=1)
            + f'<g transform="translate({x+2.4},{y+2.4}) scale({(s-4.8)/24:.4f})">'
              f'<path d="{DISCORD_PATH}" fill="#ffffff"/></g>')

# ---------------- identity (400 x 172) ----------------
def identity():
    b = []
    b.append('<defs><clipPath id="av"><circle cx="40" cy="42" r="25"/></clipPath></defs>')
    b.append(C(40, 42, 26, fill='none', stroke=LINE, sw=1))
    b.append(C(40, 42, 25, fill=PANEL))
    b.append('<image href="https://avatars.githubusercontent.com/u/176191237?v=4" x="15" y="17" width="50" height="50" clip-path="url(#av)"/>')
    b.append(T(82, 48, 'rebuildup', 25, INK, 800, ls=-0.5))
    b.append(T(82, 67, 'After Effects tools · Web apps · Motion design', 12, MUT))
    b.append(T(82, 88, 'github data synced Nov 30 · 09:00 JST', 11, FAINT))
    # Discord open-row flow: chip + handle + status, then activity + stamp
    b.append(discord_chip(82, 106, 20))
    b.append(T(110, 120, 'samuido', 13, INK, 600))
    b.append(C(162, 116, 3.5, fill=OFFLINE))
    b.append(T(170, 120, 'offline', 12, MUT))
    b.append(T(82, 146, '—', 12, FAINT))
    b.append(T(W - M, 146, 'discord synced Nov 30 · 11:57 JST', 11, FAINT, anchor='end'))
    return svg(172, ''.join(b))

# ---------------- vitals (400 x ~320) ----------------
def vitals():
    b = []
    # streak block
    b.append(T(M, 22, 'CURRENT STREAK', 11, MUT2, 700, ls=1.2))
    b.append(P('M22 38c2 6-5 8-5 14a5 5 0 0 0 10 0c0-4-2-6-3-8 1 3 3 4 3 4-1-5-2-8 0-12-1 3-3 4-5 2z',
               fill=ORG, op=0.95))
    b.append(T(48, 74, '210', 42, INK, 800, ls=-1.5, mono=True))
    b.append(T(148, 74, 'days', 15, MUT, 500))
    b.append(T(M, 94, 'consecutive days · longest 210', 11, FAINT))
    b.append(R(M, 104, 200, 6, rx=3, fill=TRACK))
    b.append(R(M, 104, 200 * 210 / 365, 6, rx=3, fill=ORG, op=1.0))
    b.append(T(220, 109, 'of a year', 11, FAINT))
    # contributions block
    b.append(T(M, 136, 'CONTRIBUTIONS', 11, MUT2, 700, ls=1.2))
    b.append(T(M, 182, '40,187', 42, INK, 800, ls=-1.5, mono=True))
    b.append(T(190, 182, 'all time', 15, MUT, 500))
    b.append(R(M, 192, 240, 6, rx=3, fill=TRACK))
    b.append(R(M, 192, 240 * 18970 / 40187, 6, rx=3, fill=ACC, op=0.9))
    b.append(T(M, 210, '18,970 last year', 11, FAINT))
    # rank row: ring + bound context (C9)
    b.append(LN(M, 226, W - M, 226, LINE, 1, 0.7))
    b.append(ring(38, 258, 18, 0.398, PUR, sw=4))
    b.append(T(38, 262, 'B+', 11, INK, 800, anchor='middle'))
    b.append(T(68, 254, 'rank B+ · 39.8 percentile', 12, INK, 700))
    b.append(T(68, 270, 'of all-time model inputs', 11, MUT2))
    # stats: one bound-phrase line + stars footnote (compact, units kept)
    b.append(T(M, 296, '26,974 commits · 6,709 PRs · 5,834 issues · 28 repos', 12, INK, 600))
    b.append(T(M, 314, '179 stars owned · 53,555 across contributed repos', 11, FAINT))
    return svg(328, ''.join(b))

# ---------------- top-langs (400 x ~250) ----------------
# Full-width segmented bars; legend wraps to two lines per scope so no
# item clips the right margin.
LANG = {'TypeScript': '#3178c6', 'Rust': '#dea584', 'JavaScript': '#f1e05a',
        'Other': '#8b949e'}
SCOPES = [
    ('ALL REPOS',      [('TypeScript', 51.1), ('Rust', 16.2), ('JavaScript', 16.0), ('Other', 16.7)]),
    ('OWNED',          [('TypeScript', 52.9), ('JavaScript', 18.7), ('Rust', 10.8), ('Other', 17.6)]),
    ('PARTICIPATED',   [('TypeScript', 46.3), ('Rust', 30.6), ('JavaScript', 8.8), ('Other', 14.3)]),
]
def legend_row(b, segs, x, y, per_line):
    """Emit legend items wrapped into rows of `per_line` items."""
    for row, li in enumerate(range(0, len(segs), per_line)):
        lx = x
        ly = y + row * 16
        for name, pct in segs[li:li + per_line]:
            label = f'{name} {pct:.1f}%'
            b.append(C(lx + 3, ly - 4, 3, fill=LANG[name], op=0.55 if name == 'Other' else 1))
            b.append(T(lx + 10, ly, label, 11, MUT, 500))
            lx += 10 + len(label) * 6.0 + 14

def top_langs():
    b = []
    barX, barW, barH = M, CW, 10
    # per scope: label / bar / 2-line legend -> 64px band, pitch 70
    for i, (scope, segs) in enumerate(SCOPES):
        by = 18 + i * 70
        b.append(T(M, by + 8, scope, 11, MUT2, 700, ls=1.0))
        b.append(R(barX, by + 14, barW, barH, rx=5, fill=TRACK))
        cx = barX
        for j, (name, pct) in enumerate(segs):
            w = barW * pct / 100
            b.append(R(cx, by + 14, max(w - (2 if j < len(segs) - 1 else 0), 2), barH,
                       fill=LANG[name], op=0.55 if name == 'Other' else 1))
            cx += w
        legend_row(b, segs, barX, by + 42, 2)
    # last legend baseline = 18 + 2*70 + 58 = 216; footnote + canvas below
    b.append(T(M, 240, 'share of repository language bytes', 11, FAINT))
    return svg(256, ''.join(b))

# ---------------- activity-map (400 x ~440) ----------------
ROWS = [('FlashBeat', 2078, 574), ('ty-plus', 1251, 478), ('my-web-2026', 1053, 455),
        ('Other public (44)', 2876, 1448), ('Private repos', 1682, 786)]
PULSE = [0, 0, 0, 3, 2, 9, 3, 0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 3, 3, 0, 0, 2]
EVENTS = [('commented', 'skill-graph', 'Nov 29 23:58'),
          ('created', 'ty-plus', 'Nov 28 23:56'),
          ('pushed', 'my-web-2026', 'Nov 27 17:34'),
          ('deleted', 'FlashBeat', 'Nov 27 15:31')]
def activity():
    b = []
    b.append(T(M, 24, 'GITHUB ACTIVITY', 15, INK, 800, ls=0.5))
    b.append(T(W - M, 24, '30d · observed Nov 30', 11, MUT2, anchor='end'))
    maxc = 2876
    y = 42
    for i, (name, c, pr) in enumerate(ROWS):
        dim = name.startswith('Other') or name == 'Private repos'
        ry = y + i * 30
        cs = f'{c/1000:.1f}k' if c >= 1000 else str(c)
        ps = f'{pr/1000:.1f}k' if pr >= 1000 else str(pr)
        b.append(T(M, ry, name, 13, MUT if dim else INK, 600 if not dim else 500))
        b.append(T(W - M, ry, f'{cs} commits', 12, INK if not dim else MUT, 700, anchor='end'))
        bw = 240 * c / maxc
        b.append(R(M, ry + 7, 240, 8, rx=4, fill=TRACK))
        b.append(R(M, ry + 7, max(bw, 2), 8, rx=4, fill=ACC, op=0.15 + 0.62 * (bw / 240)))
        b.append(T(M + 252, ry + 14, f'{ps} PRs', 11, MUT2))
    ty = y + len(ROWS) * 30 + 8
    b.append(T(M, ty, 'Total — 10.6k commits · 4.4k PRs · 55 repos', 12, INK, 700))
    # pulse full width
    py = ty + 24
    b.append(T(M, py, 'LAST 72 HOURS', 11, MUT2, 700, ls=1.2))
    b.append(T(W - M, py, '30 events · per 3h bucket · peak 9', 11, MUT2, anchor='end'))
    plotx, plotw, base, maxh = M, CW, py + 52, 40
    bw2 = plotw / 24
    mx = max(PULSE)
    for i, v in enumerate(PULSE):
        h = maxh * v / mx if v else 0
        if h > 0:
            b.append(R(plotx + i * bw2 + 0.5, base - h, bw2 - 1, h, rx=1,
                       fill=ACC, op=0.18 + 0.62 * v / mx))
        else:
            b.append(R(plotx + i * bw2 + 0.5, base - 2, bw2 - 1, 2, rx=1,
                       fill=FAINT, op=0.5))
    b.append(LN(plotx, base, plotx + plotw, base, MUT2, 1))
    pi = PULSE.index(mx)
    b.append(C(plotx + pi * bw2 + bw2 / 2, base - maxh - 4, 2.5, fill=ORG))
    b.append(T(plotx, base + 14, '72h ago', 11, FAINT))
    b.append(T(plotx + plotw, base + 14, 'now', 11, FAINT, anchor='end'))
    # events
    ey = base + 28
    b.append(T(M, ey, 'RECENT EVENTS', 11, MUT2, 700, ls=1.2))
    ey += 18
    for verb, repo, ts in EVENTS:
        b.append(T(M, ey, verb, 12, INK, 600))
        b.append(T(112, ey, repo, 11, MUT))
        b.append(T(W - M, ey, ts, 11, FAINT, anchor='end'))
        ey += 18
    b.append(T(M, ey, '+26 more in window', 11, MUT, 500))
    bottom = ey + 10
    return svg(bottom + 8, ''.join(b))

for name, fn in [('identity', identity), ('vitals', vitals),
                 ('top-langs', top_langs), ('activity-map', activity)]:
    open(os.path.join(OUT, name + '.svg'), 'w').write(fn())
    print(name, 'written')
