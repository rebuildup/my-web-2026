#!/usr/bin/env python3
"""Proposal M 「PLATE」— v29 round-2 whole-composition mock (desktop 800px).

Direction: instrument PLATES — every module sits on a meaningful tinted
ground. Discord gets a blurple-tinted card (brand surface, §26.2/C3/C4);
vitals becomes two instrument plates (streak plate + contributions/rank
plate); top-languages becomes three donut compositions (one per scope);
activity keeps bound number+unit phrases but upgrades repo rows to dual
proportional meters (commits vs PRs, each on its own honest scale) and the
72h pulse to an area chart with event-type glyphs.

Real data: production snapshot dumps 2026-11-30 (.tmp/realdata/*).
"""
import html, os, math
OUT = os.path.dirname(os.path.abspath(__file__))

INK = '#1f2328'; MUT = '#525c68'; MUT2 = '#68717d'; FAINT = '#8b949e'
LINE = '#d1d9e0'; TRACK = '#eaeef2'; PANEL = '#f6f8fa'
DISCORD = '#5865f2'; D_PANEL = '#eef0ff'; D_LINE = '#c9cdf7'; OFFLINE = '#8b949e'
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

# ---------------- identity (800 x 140) ----------------
# GitHub protagonist left (open air). Discord auxiliary module right on a
# blurple-tinted card — the brand surface IS the identification (C3/C4/P4).
def identity():
    b = []
    b.append('<defs><clipPath id="av"><circle cx="48" cy="70" r="26"/></clipPath></defs>')
    b.append(C(48, 70, 27, fill='none', stroke=LINE, sw=1))
    b.append(C(48, 70, 26, fill=PANEL))
    b.append('<image href="https://avatars.githubusercontent.com/u/176191237?v=4" x="22" y="44" width="52" height="52" clip-path="url(#av)"/>')
    b.append(T(96, 62, 'rebuildup', 30, INK, 800, ls=-0.6))
    b.append(T(96, 88, 'After Effects tools · Web apps · Motion design', 14, MUT))
    b.append(T(96, 118, 'github data synced Nov 30 · 09:00 JST', 11, FAINT))
    # Discord card — cols 7-11 (x472-776), vertically centred in the band
    px, py, pw, ph = 472, 24, 304, 92
    b.append(R(px, py, pw, ph, rx=12, fill=D_PANEL, stroke=D_LINE, sw=1))
    # blurple spine — the card's brand edge
    b.append(R(px, py, 4, ph, rx=2, fill=DISCORD, op=0.9))
    b.append(discord_chip(px + 20, py + 18, 30))
    b.append(T(px + 62, py + 36, 'samuido', 14, INK, 700))
    b.append(C(px + 64, py + 56, 3.5, fill=OFFLINE))
    b.append(T(px + 74, py + 60, 'offline', 12, MUT))
    b.append(T(px + 20, py + 52, '—', 12, FAINT))
    b.append(T(px + 20, py + 72, '—', 12, FAINT))
    b.append(T(px + pw - 16, py + 52, 'no current activity', 11, MUT2, anchor='end'))
    b.append(T(px + pw - 16, py + 72, 'discord synced Nov 30 · 11:57 JST', 11, FAINT, anchor='end'))
    return svg(800, 140, ''.join(b))

# ---------------- vitals (800 x 200) ----------------
# Two instrument plates on tinted grounds.
def vitals():
    b = []
    # streak plate — cols 0-5
    b.append(R(24, 20, 368, 124, rx=12, fill=PANEL, stroke=LINE, sw=1))
    b.append(T(44, 46, 'CURRENT STREAK', 12, MUT2, 700, ls=1.4))
    b.append(P('M48 58c3 8-7 11-7 19a7 7 0 0 0 14 0c0-5-3-8-4-11 1 4 4 5 4 5-1-7-3-11 0-16-1 4-4 6-7 3z',
               fill=ORG, op=0.95))
    b.append(T(80, 96, '210', 46, INK, 800, ls=-1.5, mono=True))
    b.append(T(196, 96, 'days', 17, MUT, 500))
    # year-reference meter inside the plate
    b.append(R(44, 112, 200, 6, rx=3, fill=TRACK))
    b.append(R(44, 112, 200 * 210 / 365, 6, rx=3, fill=ORG, op=0.85))
    b.append(T(252, 117, 'of a 365-day year', 11, FAINT))
    b.append(T(44, 136, 'consecutive days with commits · longest 210', 11, FAINT))
    # contributions + rank plate — cols 6-11
    b.append(R(408, 20, 368, 124, rx=12, fill=PANEL, stroke=LINE, sw=1))
    b.append(T(428, 46, 'CONTRIBUTIONS', 12, MUT2, 700, ls=1.4))
    b.append(T(428, 96, '40,187', 46, INK, 800, ls=-1.5, mono=True))
    b.append(T(618, 96, 'all time', 17, MUT, 500))
    # last-year share meter
    b.append(R(428, 110, 230, 6, rx=3, fill=TRACK))
    b.append(R(428, 110, 230 * 18970 / 40187, 6, rx=3, fill=ACC, op=0.9))
    b.append(T(428, 134, '18,970 in the last year', 11, FAINT))
    # rank ring — right of the plate, arc = percentile 39.8%
    rx, ry, rr = 724, 62, 24
    c = 2 * math.pi * rr
    b.append(C(rx, ry, rr, fill='none', stroke=TRACK, sw=5))
    b.append(C(rx, ry, rr, fill='none', stroke=PUR, sw=5,
              extra=f'stroke-dasharray="{c*0.398:.1f} {c:.1f}" transform="rotate(-90 {rx} {ry})"'))
    b.append(T(rx, ry + 4, 'B+', 13, INK, 800, anchor='middle'))
    b.append(T(rx, ry + rr + 14, 'top 40%', 11, INK, 700, anchor='middle'))
    b.append(T(768, 134, 'all-time model inputs', 11, FAINT, anchor='end'))
    # detail strip below the plates
    b.append(LN(24, 160, 776, 160, LINE, 1, 0.7))
    stats = [(24, '26,974', 'commits', ACC), (224, '6,709', 'PRs', PUR),
             (424, '5,834', 'issues', GRN), (624, '28', 'contributed repos', MUT2)]
    for x, num, lab, col in stats:
        b.append(C(x + 4, 170, 3.5, fill=col))
        b.append(T(x + 14, 176, num, 17, INK, 800, mono=True))
        b.append(T(x + 14, 194, lab, 11, MUT2, 500))
    return svg(800, 200, ''.join(b))

# ---------------- top-langs (800 x 156) ----------------
# Three donut compositions — one per scope. Hue segments are the language
# colours from the snapshot; 'Other' renders muted. Legend binds names.
LANG = {'TypeScript': '#3178c6', 'Rust': '#dea584', 'JavaScript': '#f1e05a',
        'Other': '#8b949e'}
SCOPES = [
    ('ALL REPOS',      [('TypeScript', 51.1), ('Rust', 16.2), ('JavaScript', 16.0), ('Other', 16.7)]),
    ('OWNED',          [('TypeScript', 52.9), ('JavaScript', 18.7), ('Rust', 10.8), ('Other', 17.6)]),
    ('PARTICIPATED',   [('TypeScript', 46.3), ('Rust', 30.6), ('JavaScript', 8.8), ('Other', 14.3)]),
]
def donut(cx, cy, r, sw, segs):
    c = 2 * math.pi * r
    s = C(cx, cy, r, fill='none', stroke=TRACK, sw=sw)
    cum = 0.0
    for name, pct in segs:
        frac = pct / 100.0
        ang = cum * 360 - 90
        s += C(cx, cy, r, fill='none', stroke=LANG[name],
               sw=sw, op=0.55 if name == 'Other' else 1,
               extra=f'stroke-dasharray="{frac*c:.1f} {c:.1f}" transform="rotate({ang:.1f} {cx} {cy})"')
        cum += frac
    return s

def top_langs():
    b = []
    cols = [24, 285, 546]  # 3 x 237 columns inside the 752 content width
    colw = 237
    for i, (scope, segs) in enumerate(SCOPES):
        x = cols[i]
        cx = x + colw / 2
        b.append(T(cx, 24, scope, 11, MUT2, 700, ls=1.0, anchor='middle'))
        b.append(donut(cx, 66, 30, 13, segs))
        # legend: 2x2 grid under the donut, centred on the column
        items = [(n, p) for n, p in segs]
        for li, (name, pct) in enumerate(items):
            col = li % 2
            row = li // 2
            lx = x + col * 118
            ly = 108 + row * 16
            label = f'{name} {pct:.1f}%'
            b.append(C(lx + 3, ly - 4, 3, fill=LANG[name], op=0.55 if name == 'Other' else 1))
            b.append(T(lx + 10, ly, label, 11, MUT, 500))
    b.append(T(24, 148, 'share of repository language bytes', 11, FAINT))
    return svg(800, 156, ''.join(b))

# ---------------- activity-map (800 x 456) ----------------
# Dual proportional meters per repo (commits on ACC scale, PRs on PUR
# scale — each honest to its own max), then 72h area pulse + events with
# type glyphs.
ROWS = [('FlashBeat', 2078, 574), ('ty-plus', 1251, 478),
        ('my-web-2026', 1053, 455), ('hoxay', 1005, 449),
        ('ae-devtools', 630, 235), ('Other public (42)', 2876, 1448),
        ('Private repos', 1682, 786)]
PULSE = [0, 0, 0, 3, 2, 9, 3, 0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 3, 3, 0, 0, 2]
EVENTS = [('commented', 'skill-graph', 'Nov 29 23:58', PUR),
          ('created', 'ty-plus', 'Nov 28 23:56', GRN),
          ('created', 'hoxay', 'Nov 28 23:49', GRN),
          ('pushed', 'my-web-2026', 'Nov 27 17:34', ACC),
          ('deleted', 'FlashBeat', 'Nov 27 15:31', ORG)]
GLYPH = {'commented': 'comment', 'created': 'create', 'pushed': 'push', 'deleted': 'delete'}
def activity():
    b = []
    b.append(T(24, 30, 'GITHUB ACTIVITY', 16, INK, 800, ls=0.6))
    b.append(T(776, 30, 'last 30 days · observed Nov 30 · 09:00 JST', 11, MUT2, anchor='end'))
    maxc, maxp = 2876, 1448
    y = 54
    for i, (name, c, pr) in enumerate(ROWS):
        dim = name.startswith('Other') or name == 'Private repos'
        ry = y + i * 30
        b.append(T(24, ry, name, 14, MUT if dim else INK, 600 if not dim else 500))
        # commits meter (top) + PRs meter (bottom) — two honest scales
        bx, bw2 = 210, 330
        b.append(R(bx, ry - 14, bw2, 8, rx=4, fill=TRACK))
        b.append(R(bx, ry - 14, max(bw2 * c / maxc, 2), 8, rx=4, fill=ACC,
                   op=0.15 + 0.62 * (c / maxc)))
        b.append(R(bx, ry - 4, bw2, 5, rx=2.5, fill=TRACK))
        b.append(R(bx, ry - 4, max(bw2 * pr / maxp, 2), 5, rx=2.5, fill=PUR,
                   op=0.2 + 0.6 * (pr / maxp)))
        cs = f'{c/1000:.1f}k' if c >= 1000 else str(c)
        ps = f'{pr/1000:.1f}k' if pr >= 1000 else str(pr)
        b.append(T(640, ry - 8, f'{ps} PRs', 11, MUT2, anchor='end'))
        b.append(T(776, ry - 8, f'{cs} commits', 14, INK if not dim else MUT, 700, anchor='end'))
    ty = y + 7 * 30 + 10
    b.append(T(24, ty, 'Total — 10.6k commits · 4.4k PRs · 55 active repos', 13, INK, 700))
    b.append(T(776, ty, 'commits vs max 2.9k · PRs vs max 1.4k', 11, FAINT, anchor='end'))
    # --- bottom split: 72h area pulse | recent events ---
    py = ty + 32
    b.append(T(24, py, 'LAST 72 HOURS', 12, MUT2, 700, ls=1.2))
    b.append(T(776, py, '30 events · busiest 3h bucket: 9', 11, MUT2, anchor='end'))
    b.append(T(430, py, 'RECENT EVENTS', 12, MUT2, 700, ls=1.2))
    # area chart: bucket midpoints -> smooth-ish polyline + filled area
    plotx, plotw, base, maxh = 24, 360, py + 60, 50
    bw2 = plotw / 24
    mx = max(PULSE)
    pts = []
    for i, v in enumerate(PULSE):
        h = maxh * v / mx if v else 0
        pts.append((plotx + i * bw2 + bw2 / 2, base - h))
    # area path
    d = f'M{pts[0][0]:.1f},{base} ' + ' '.join(f'L{x:.1f},{y:.1f}' for x, y in pts) + f' L{pts[-1][0]:.1f},{base} Z'
    b.append(P(d, fill=ACC, op=0.10))
    b.append(P('M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts),
               stroke=ACC, sw=2, op=0.9))
    b.append(LN(plotx, base, plotx + plotw, base, MUT2, 1))
    # nonzero bucket dots
    for i, v in enumerate(PULSE):
        if v:
            x, yy = pts[i]
            b.append(C(x, yy, 2.5, fill=ACC, op=0.5 + 0.4 * v / mx))
    # peak marker
    pi = PULSE.index(mx)
    b.append(C(pts[pi][0], pts[pi][1] - 6, 3, fill=ORG))
    b.append(T(plotx, base + 16, '72h ago', 11, FAINT))
    b.append(T(plotx + plotw, base + 16, 'now', 11, FAINT, anchor='end'))
    # events ledger with type glyphs
    ey = py + 20
    for verb, repo, ts, col in EVENTS:
        gx = 430
        b.append(C(gx + 3, ey - 4, 3, fill=col))
        b.append(T(gx + 12, ey, verb, 12, INK, 600))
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
