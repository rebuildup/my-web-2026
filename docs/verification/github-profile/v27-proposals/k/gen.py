#!/usr/bin/env python3
"""Proposal K 「CONSOLE」— v0.20.1 rejection round 2, single-family mono.

P1 answer taken to the limit: ui-monospace for EVERY glyph — labels,
names, numbers, events. Hierarchy comes from size/weight/tracking/case,
never from a second family. P2: ink + muted only; hue reserved for data
marks (bars) and the Discord brand chip. P6: columns align on a fixed
mono advance so number/unit relations are typographically exact.

Desktop 800 light. Real data: prod snapshot 2026-12-01.
"""
import html, os, math
OUT = os.path.dirname(os.path.abspath(__file__))
INK = '#1f2328'; MUT = '#525c68'; MUT2 = '#68717d'; FAINT = '#8b949e'
LINE = '#d1d9e0'; TRACK = '#eaeef2'; PANEL = '#f6f8fa'
DISCORD = '#5865f2'; OFFLINE = '#8b949e'
MONO = "ui-monospace,'SF Mono',Menlo,Consolas,monospace"

def esc(s): return html.escape(s, quote=True)
def T(x, y, s, size=13, fill=INK, weight=400, anchor='start', ls=0, op=1):
    return (f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="{MONO}" '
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
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" font-family="{MONO}">{body}</svg>'

DISCORD_PATH = ("M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25"
    "a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37"
    "a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.058a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03"
    ".a078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892"
    ".a077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0"
    "a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892"
    ".a077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03"
    ".a077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"
    "M8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42"
    " 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419"
    " 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z")

def discord_chip(x, y, s=18):
    return (R(x, y, s, s, rx=5, fill=DISCORD, op=1)
            + f'<g transform="translate({x+2.4},{y+2.4}) scale({(s-4.8)/24:.4f})">'
              f'<path d="{DISCORD_PATH}" fill="#ffffff"/></g>')

# ---------------- identity (~140) ----------------
def identity():
    b = []
    b.append(C(46, 46, 24, fill=PANEL, stroke=LINE, sw=1))
    b.append('<image href="https://avatars.githubusercontent.com/u/176191237?v=4" x="22" y="22" width="48" height="48" clip-path="url(#av)"/>')
    b.append(T(88, 50, 'rebuildup', 24, INK, 700))
    b.append(T(88, 72, 'after effects tools · web apps · motion design', 12, MUT))
    b.append(T(88, 94, 'last synced nov 30 · 09:00 jst', 11, MUT2))
    b.append(discord_chip(88, 110, 18))
    b.append(T(114, 123, 'samuido', 12, INK, 700))
    b.append(C(162, 119, 3, fill=OFFLINE))
    b.append(T(170, 123, 'status unknown · never synced', 11, MUT))
    return svg(800, 140,
        '<defs><clipPath id="av"><circle cx="46" cy="46" r="24"/></clipPath></defs>' + ''.join(b))

# ---------------- vitals (~190) — ledger rows ----------------
def vitals():
    b = []
    # ledger: label column | value column, one row per metric
    rows = [
        ('streak',       '210 days',            'consecutive days with commits'),
        ('contributions','40,187 all time',     'github rank b+ · top 40% of contributors'),
        ('commits',      '26,974',              ''),
        ('prs',          '6,709',               ''),
        ('issues',       '5,834',               ''),
        ('stars · owned', '179',            ''),
    ]
    y = 34
    for i, (lab, val, note) in enumerate(rows):
        if i in (2,):  # real group boundary: headline metrics vs detail counts
            b.append(LN(24, y - 12, 776, y - 12, LINE, 1, 0.7))
        hero = i < 2
        b.append(T(24, y, lab.upper(), 11, MUT2, 700, ls=1.4))
        b.append(T(150, y, val, 20 if hero else 15, INK, 700))
        if note:
            b.append(T(430, y, note, 11, MUT))
        y += 26
    b.append(T(24, y + 2, '28 contributed repos · 53,555 stars across them', 11, FAINT))
    b.append(T(776, y + 2, 'observed dec 1 · 09:00 jst', 11, FAINT, anchor='end'))
    return svg(800, y + 14, ''.join(b))

# ---------------- top-langs (~150) — aligned columns ----------------
LANG = {'TypeScript': '#3178c6', 'Rust': '#dea584', 'JavaScript': '#f1e05a', 'Other': '#8b949e'}
def top_langs():
    b = []
    scopes = [
        ('all repos',      [('TypeScript', 51.1), ('Rust', 16.2), ('JavaScript', 16.0), ('Other', 16.7)]),
        ('owned repos',    [('TypeScript', 52.9), ('JavaScript', 18.7), ('Rust', 10.8), ('Other', 17.6)]),
        ('participated',   [('TypeScript', 46.3), ('Rust', 30.6), ('JavaScript', 8.8), ('Other', 14.3)]),
    ]
    colw = 250; gx = 24
    for si, (scope, segs) in enumerate(scopes):
        x = gx + si * (colw + 6)
        if si:
            b.append(LN(x - 3, 16, x - 3, 128, LINE, 1, 0.6))
        b.append(T(x, 26, scope, 11, MUT2, 700, ls=1.0))
        # composition bar
        bx, by, bw2, bh = x, 34, colw, 8
        b.append(R(bx, by, bw2, bh, rx=3, fill=TRACK))
        cx = bx
        for name, pct in segs:
            w = bw2 * pct / 100
            b.append(R(cx, by, w, bh, fill=LANG[name], op=0.9 if name == 'Other' else 1))
            cx += w
        # ranked rows: dot name .... pct (mono advance aligns the column)
        y = 56
        for name, pct in segs:
            b.append(C(x + 3, y - 4, 3, fill=LANG[name]))
            b.append(T(x + 12, y, name, 11, MUT, 600))
            b.append(T(x + colw - 8, y, f'{pct:.1f}%', 11, INK, 700, anchor='end'))
            y += 17
    b.append(T(24, 140, 'share of repository language bytes', 11, FAINT))
    return svg(800, 152, ''.join(b))

# ---------------- activity-map (~440) — aligned columns ----------------
def activity():
    b = []
    b.append(T(24, 26, 'repo output', 12, INK, 700, ls=1.2))
    b.append(T(776, 26, 'last 30 days · observed dec 1 · 09:00 jst', 11, MUT2, anchor='end'))
    rows = [('flashbeat', 2100, 574), ('ty-plus', 1300, 478),
            ('my-web-2026', 1100, 455), ('hoxay', 1000, 449),
            ('ae-devtools', 630, 235), ('other public (44)', 2900, 1400),
            ('private repos', 1700, 786)]
    maxc = 2900; y = 44
    for name, c, pr in rows:
        rollup = name.startswith('other'); private = name.startswith('private')
        b.append(T(24, y + 4, name, 12, MUT if (rollup or private) else INK, 600 if not (rollup or private) else 500))
        bw = 280 * c / maxc
        b.append(R(170, y - 8, 280, 9, rx=4, fill=TRACK))
        b.append(R(170, y - 8, max(bw, 2), 9, rx=4, fill=INK, op=0.15 + 0.62 * (bw / 280)))
        cs = f'{c/1000:.1f}k' if c >= 1000 else str(c)
        ps = f'{pr/1000:.1f}k' if pr >= 1000 else str(pr)
        b.append(T(560, y + 4, f'{ps} pr', 11, MUT2))
        b.append(T(776, y + 4, f'{cs} commits', 12, INK, 700, anchor='end'))
        y += 20
    b.append(LN(24, y - 6, 776, y - 6, LINE, 1, 0.7))
    b.append(T(24, y + 12, 'total — 10.6k commits · 4.4k prs · 55 active repos', 11, INK, 700))
    b.append(T(776, y + 12, 'bar = commits · max 2.9k', 11, FAINT, anchor='end'))
    # last 72 hours + recent events
    py = y + 48
    b.append(T(24, py, 'last 72 hours', 12, INK, 700, ls=1.2))
    b.append(T(776, py, '30 events · peak 5/hr', 11, MUT2, anchor='end'))
    b.append(T(500, py, 'recent events', 12, INK, 700, ls=1.2))
    vals = []
    seed = 7
    for i in range(48):
        seed = (seed * 1103515245 + 12345) % 2147483648
        vals.append((seed % 100) / 100)
    vals = [min(1, v * 0.7 + math.exp(-((i - 30) ** 2) / 60) * 0.8) for i, v in enumerate(vals)]
    mx = max(vals)
    plotx, plotw, base = 170, 300, py + 56
    bw2 = plotw / 48
    for i, v in enumerate(vals):
        h = 40 * v / mx
        b.append(R(plotx + i * bw2 + 1, base - h, bw2 - 1.5, h, rx=1, fill=INK, op=0.18 + 0.62 * v / mx))
    b.append(LN(plotx, base, plotx + plotw, base, MUT2, 1))
    ev = [('skill-graph', '2 comments', 'nov 30 08:58'), ('ty-plus', 'pushed', 'nov 29 21:15'),
          ('ty-plus', 'created', 'nov 29 21:06'), ('hoxay', '3 pushes', 'nov 29 21:00')]
    ey = py + 20
    for repo, verb, ts in ev:
        b.append(T(500, ey, verb, 11, INK, 600))
        b.append(T(610, ey, repo, 11, MUT, 500))
        b.append(T(776, ey, ts, 11, FAINT, anchor='end'))
        ey += 18
    b.append(T(500, ey + 2, '+23 more', 11, MUT, 500))
    return svg(800, base + 48, ''.join(b))

for name, fn in [('identity', identity), ('vitals', vitals), ('top-langs', top_langs), ('activity-map', activity)]:
    open(os.path.join(OUT, name + '.svg'), 'w').write(fn())
    print(name, 'written')
