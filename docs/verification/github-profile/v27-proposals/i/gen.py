#!/usr/bin/env python3
"""Proposal I 「FIELD LEDGER」— v0.20.1 rejection round 2.

Design contract (canonical §29.9 P1-P8):
  P1 one sans family for ALL text; hierarchy = size/weight/tracking only
  P2 ink + muted neutrals only; no decorative text color (bars keep
     data-identity colors, never text)
  P3 hairlines only where they mark a real group boundary
  P4 Discord = blurple brand chip + official glyph + semantic status dot
  P5 rank is a qualifier of the contributions datum, not a floating badge
  P6 number+unit is one baseline lockup (unit same baseline, ~0.32em)
  P7 margin 24, 4px baseline, section gaps multiples of 8
  P8 (mock) static; implementation maps to the §27 once/forwards contract

Desktop 800 light. Real data: prod snapshot 2026-12-01.
"""
import html, os
OUT = os.path.dirname(os.path.abspath(__file__))
INK = '#1f2328'; MUT = '#525c68'; MUT2 = '#68717d'; FAINT = '#8b949e'
LINE = '#d1d9e0'; TRACK = '#eaeef2'; PANEL = '#f6f8fa'
DISCORD = '#5865f2'; ONLINE = '#1a7f37'; OFFLINE = '#8b949e'
SANS = "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif"

def esc(s): return html.escape(s, quote=True)
def T(x, y, s, size=13, fill=INK, weight=400, anchor='start', ls=0, op=1):
    return (f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="{SANS}" '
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

# Official Discord glyph (simple-icons path), drawn in a blurple chip.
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
    """Blurple rounded chip with the official glyph, white."""
    return (R(x, y, s, s, rx=5, fill=DISCORD, op=1)
            + f'<g transform="translate({x+2.4},{y+2.4}) scale({(s-4.8)/24:.4f})">'
              f'<path d="{DISCORD_PATH}" fill="#ffffff"/></g>')

# ---------------- identity (~152) ----------------
def identity():
    b = []
    # avatar
    b.append(C(46, 46, 24, fill=PANEL, stroke=LINE, sw=1))
    b.append('<image href="https://avatars.githubusercontent.com/u/176191237?v=4" x="22" y="22" width="48" height="48" clip-path="url(#av)"/>')
    # name + tagline lockup
    b.append(T(88, 52, 'rebuildup', 28, INK, 800, ls=-0.5))
    b.append(T(88, 74, 'After Effects tools · Web apps · Motion design', 13, MUT))
    b.append(T(88, 96, 'last synced Nov 30 · 09:00 JST', 11, MUT2))
    # Discord presence: brand chip + handle + semantic status
    b.append(discord_chip(88, 114, 20))
    b.append(T(116, 129, 'samuido', 13, INK, 600))
    b.append(C(190, 125, 3.5, fill=OFFLINE))
    b.append(T(198, 129, 'status unknown · never synced', 12, MUT))
    return svg(800, 152,
        '<defs><clipPath id="av"><circle cx="46" cy="46" r="24"/></clipPath></defs>' + ''.join(b))

# ---------------- vitals (~196) ----------------
def vitals():
    b = []
    # Group 1: current streak — number+unit lockup
    b.append(T(24, 34, 'CURRENT STREAK', 11, MUT2, 700, ls=1.2))
    b.append(T(24, 88, '210', 46, INK, 800, ls=-1.5))
    b.append(T(118, 88, 'days', 15, MUT, 500))
    # Group 2: contributions — number lockup, rank as qualifier line
    b.append(T(400, 34, 'CONTRIBUTIONS', 11, MUT2, 700, ls=1.2))
    b.append(T(400, 88, '40,187', 46, INK, 800, ls=-1.5))
    b.append(T(542, 88, 'all time', 15, MUT, 500))
    b.append(T(400, 116, 'GitHub rank B+ · top 40% of contributors', 12, MUT))
    # group separator (real boundary: two metric clusters)
    b.append(LN(392, 20, 392, 140, LINE, 1, 0.8))
    # detail row: 4 counts, uniform style
    b.append(LN(24, 156, 776, 156, LINE, 1, 0.7))
    stats = [('commits', '26,974'), ('pull requests', '6,709'),
             ('issues', '5,834'), ('stars · owned repos', '179')]
    xs = [24, 216, 408, 600]
    for (lab, num), x in zip(stats, xs):
        b.append(T(x, 180, num, 18, INK, 700))
        b.append(T(x, 198, lab, 11, MUT2, 500))
    b.append(T(776, 216, '28 contributed repos · 53,555 stars across them', 11, FAINT, anchor='end'))
    return svg(800, 224, ''.join(b))

# ---------------- top-langs (~148) ----------------
LANG = {'TypeScript': '#3178c6', 'Rust': '#dea584', 'JavaScript': '#f1e05a', 'Other': '#8b949e'}
def top_langs():
    b = []
    scopes = [
        ('ALL REPOS', [('TypeScript', 51.1), ('Rust', 16.2), ('JavaScript', 16.0), ('Other', 16.7)]),
        ('OWNED',    [('TypeScript', 52.9), ('JavaScript', 18.7), ('Rust', 10.8), ('Other', 17.6)]),
        ('PARTICIPATED', [('TypeScript', 46.3), ('Rust', 30.6), ('JavaScript', 8.8), ('Other', 14.3)]),
    ]
    colw = 240; gx = 24
    for si, (scope, segs) in enumerate(scopes):
        x = gx + si * (colw + 12)
        if si:
            b.append(LN(x - 6, 20, x - 6, 132, LINE, 1, 0.6))
        b.append(T(x, 30, scope, 11, MUT2, 700, ls=1.0))
        # composition bar — language colors are data identity, not decoration
        bx, by, bw2, bh = x, 40, colw, 8
        b.append(R(bx, by, bw2, bh, rx=4, fill=TRACK))
        cx = bx
        for name, pct in segs:
            w = bw2 * pct / 100
            b.append(R(cx, by, w, bh, fill=LANG[name], op=0.9 if name == 'Other' else 1))
            cx += w
        # ranked list — same sans, pct in ink
        y = 64
        for name, pct in segs:
            b.append(C(x + 4, y - 4, 4, fill=LANG[name]))
            b.append(T(x + 14, y, name, 12, MUT, 600))
            b.append(T(x + colw, y, f'{pct:.1f}%', 12, INK, 700, anchor='end'))
            y += 18
    b.append(T(24, 140, 'share of repository language bytes', 11, FAINT))
    return svg(800, 152, ''.join(b))

# ---------------- activity-map (~448) ----------------
def activity():
    b = []
    b.append(T(24, 30, 'REPO OUTPUT', 14, INK, 800, ls=1.0))
    b.append(T(776, 30, 'last 30 days · observed Dec 1 · 09:00 JST', 11, MUT2, anchor='end'))
    rows = [('FlashBeat', 2100, 574), ('ty-plus', 1300, 478),
            ('my-web-2026', 1100, 455), ('hoxay', 1000, 449),
            ('ae-devtools', 630, 235), ('Other public (44)', 2900, 1400),
            ('Private repos', 1700, 786)]
    maxc = 2900; y = 48
    namex, barx, barw = 24, 190, 320
    for name, c, pr in rows:
        private = name == 'Private repos'
        rollup = name.startswith('Other')
        b.append(T(namex, y + 4, name + (' · private' if private else ''),
                   13, MUT if (rollup or private) else INK, 600 if not (rollup or private) else 500))
        bw = barw * c / maxc
        b.append(R(barx, y - 9, barw, 10, rx=5, fill=TRACK))
        b.append(R(barx, y - 9, max(bw, 2), 10, rx=5, fill=INK, op=0.16 + 0.6 * (bw / barw)))
        # commits + PRs as labelled right-aligned columns (P6: unit adjacent)
        cs = f'{c/1000:.1f}k' if c >= 1000 else str(c)
        ps = f'{pr/1000:.1f}k' if pr >= 1000 else str(pr)
        b.append(T(664, y + 4, f'{ps} PRs', 11, MUT2, anchor='end'))
        b.append(T(776, y + 4, f'{cs} commits', 14, INK, 700, anchor='end'))
        y += 22
    # totals
    b.append(LN(24, y - 10, 776, y - 10, LINE, 1, 0.7))
    b.append(T(24, y + 12, 'Total — 10.6k commits · 4.4k PRs · 55 active repos', 12, INK, 700))
    b.append(T(776, y + 12, 'bar = commits · max 2.9k', 11, FAINT, anchor='end'))
    # last 72 hours sparkline — neutral ink
    py = y + 40
    b.append(T(24, py, 'LAST 72 HOURS', 14, INK, 800, ls=1.0))
    b.append(T(388, py, '30 events · peak 5/hr', 11, MUT2, anchor='end'))
    b.append(T(430, py, 'RECENT EVENTS', 14, INK, 800, ls=1.0))
    import math
    vals = []
    seed = 7
    for i in range(48):
        seed = (seed * 1103515245 + 12345) % 2147483648
        vals.append((seed % 100) / 100)
    vals = [min(1, v * 0.7 + math.exp(-((i - 30) ** 2) / 60) * 0.8) for i, v in enumerate(vals)]
    mx = max(vals)
    plotx, plotw, base = 24, 364, py + 62
    bw2 = plotw / 48
    for i, v in enumerate(vals):
        h = 46 * v / mx
        b.append(R(plotx + i * bw2 + 1, base - h, bw2 - 1.5, h, rx=1, fill=INK, op=0.18 + 0.62 * v / mx))
    b.append(LN(plotx, base, plotx + plotw, base, MUT2, 1))
    for dx in (plotx + plotw / 3, plotx + 2 * plotw / 3):
        b.append(LN(dx, base - 46, dx, base, LINE, 1, 0.5, '3 3'))
    ev = [('skill-graph', '2 comments', 'Nov 30 08:58'), ('ty-plus', 'pushed', 'Nov 29 21:15'),
          ('ty-plus', 'created', 'Nov 29 21:06'), ('hoxay', '3 pushes', 'Nov 29 21:00')]
    ey = py + 22
    for repo, verb, ts in ev:
        b.append(T(430, ey, verb, 12, INK, 600))
        b.append(T(540, ey, repo, 11, MUT, 500))
        b.append(T(776, ey, ts, 11, FAINT, anchor='end'))
        ey += 20
    b.append(T(430, ey + 2, '+23 more', 11, MUT, 500))
    return svg(800, base + 44, ''.join(b))

for name, fn in [('identity', identity), ('vitals', vitals), ('top-langs', top_langs), ('activity-map', activity)]:
    open(os.path.join(OUT, name + '.svg'), 'w').write(fn())
    print(name, 'written')
