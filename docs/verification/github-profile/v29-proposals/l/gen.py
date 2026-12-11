#!/usr/bin/env python3
"""Proposal L 「GAUGE」— v29 round-2 whole-composition mock (desktop 800px).

Direction: instrument-panel composition. Every information unit carries a
measuring form — radial rank ring, proportional bars on tracks, a 72h pulse
strip, hue-coded language segments, a Discord brand module on a quiet panel.
Dense, not airy: the four surfaces are budgeted against the C1 ceiling
(H real-data heights: identity 140 / vitals 196 / top-langs 156 /
activity-map 460 = 952 desktop, 1172 mobile).

Real data: production snapshot dumps 2026-11-30 (.tmp/realdata/*).
No invented numbers; unmeasured values render '—'.
"""
import html, os, math
OUT = os.path.dirname(os.path.abspath(__file__))

INK = '#1f2328'; MUT = '#525c68'; MUT2 = '#68717d'; FAINT = '#6e7781'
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

# flame glyph — thematic mark for the streak instrument (semantic, not decorative)
FLAME = "M12 2c1 4-3 5.5-3 9a3 3 0 0 0 6 .5C15 13 17 15 17 18a5 5 0 0 1-10 0c0-6 5-8 5-16z"

def ring(cx, cy, r, pct, color, sw=5, track=TRACK):
    """Radial gauge: track circle + arc sweep = pct of circumference."""
    c = 2 * math.pi * r
    dash = f"{c * pct:.1f} {c:.1f}"
    return (C(cx, cy, r, fill='none', stroke=track, sw=sw)
            + C(cx, cy, r, fill='none', stroke=color, sw=sw,
                extra=f'stroke-dasharray="{dash}" stroke-dashoffset="0" transform="rotate(-90 {cx} {cy})"'))

# ---------------- identity (800 x 140) ----------------
# Masthead band: GitHub protagonist left; Discord auxiliary module on a
# quiet panel occupying cols 7-11 (x 472-776), vertically centred (§26.2/C3).
def identity():
    b = []
    b.append('<defs><clipPath id="av"><circle cx="48" cy="70" r="26"/></clipPath></defs>')
    b.append(C(48, 70, 27, fill='none', stroke=LINE, sw=1))
    b.append(C(48, 70, 26, fill=PANEL))
    b.append('<image href="https://avatars.githubusercontent.com/u/176191237?v=4" x="22" y="44" width="52" height="52" clip-path="url(#av)"/>')
    b.append(T(96, 62, 'rebuildup', 30, INK, 800, ls=-0.6))
    b.append(T(96, 88, 'After Effects tools · Web apps · Motion design', 14, MUT))
    b.append(T(96, 118, 'github data synced Nov 30 · 09:00 JST', 11, FAINT))
    # Discord auxiliary module — quiet panel, cols 7-11, vertically centred
    px, py, pw, ph = 472, 22, 304, 96
    b.append(R(px, py, pw, ph, rx=10, fill=PANEL, stroke=LINE, sw=1))
    b.append(discord_chip(px + 16, py + 20, 30))
    b.append(T(px + 58, py + 38, 'samuido', 14, INK, 700))
    b.append(C(px + 60, py + 58, 3.5, fill=OFFLINE))
    b.append(T(px + 70, py + 62, 'offline', 12, MUT))
    # fixed two-line activity reservation — presence carries no activity, honest '—'
    b.append(T(px + 16, py + 56, '—', 12, FAINT))
    b.append(T(px + 16, py + 76, '—', 12, FAINT))
    b.append(T(px + pw - 14, py + 56, 'no current activity', 11, MUT2, anchor='end'))
    b.append(T(px + pw - 14, py + 76, 'discord synced Nov 30 · 11:57 JST', 11, FAINT, anchor='end'))
    return svg(800, 140, ''.join(b))

# ---------------- vitals (800 x 196) ----------------
# Left instrument: streak (flame glyph + hero numeral + year-share meter is on
# the right; streak gets longest-streak context line). Right instrument:
# contributions hero + last-year share bar + rank ring (B+, arc = percentile
# 39.8% -> 'top 40%' of all-time model inputs).
def vitals():
    b = []
    # --- streak module (cols 0-5) ---
    b.append(T(24, 28, 'CURRENT STREAK', 12, MUT2, 700, ls=1.4))
    b.append(P(f'M34 40c2 6-5 8-5 14a5 5 0 0 0 10 0c0-4-2-6-3-8 1 3 3 4 3 4-1-5-2-8 0-12-1 3-3 4-5 2z',
               fill=ORG, op=0.95))
    b.append(T(64, 92, '210', 54, INK, 800, ls=-2, mono=True))
    b.append(T(180, 92, 'days', 18, MUT, 500))
    b.append(T(24, 118, 'consecutive days with commits · longest 210 · since May 5', 11, FAINT))
    # streak meter: current vs a 365-day year reference — honest scale note
    b.append(R(24, 132, 200, 6, rx=3, fill=TRACK))
    b.append(R(24, 132, 200 * 210 / 365, 6, rx=3, fill=ORG, op=1.0))
    b.append(T(232, 137, 'of a 365-day year', 11, FAINT))
    # --- contributions module (cols 6-11) ---
    b.append(T(408, 28, 'CONTRIBUTIONS', 12, MUT2, 700, ls=1.4))
    b.append(T(408, 92, '40,187', 54, INK, 800, ls=-2, mono=True))
    b.append(T(592, 92, 'all time', 18, MUT, 500))
    # last-year share meter — real proportion 18,970 / 40,187
    b.append(R(408, 116, 240, 6, rx=3, fill=TRACK))
    b.append(R(408, 116, 240 * 18970 / 40187, 6, rx=3, fill=ACC, op=0.9))
    b.append(T(408, 136, '18,970 in the last year', 11, FAINT))
    # rank ring — arc sweep = percentile 39.8% (the number it encodes)
    rx, ry, rr = 736, 62, 26
    b.append(ring(rx, ry, rr, 0.398, PUR, sw=5))
    b.append(T(rx, ry + 5, 'B+', 14, INK, 800, anchor='middle'))
    b.append(T(rx, ry + rr + 16, '39.8 percentile', 12, INK, 700, anchor='middle'))
    b.append(T(776, 136, 'of all-time model inputs', 11, FAINT, anchor='end'))
    # --- detail strip: four bound number+unit phrases on a hairline ---
    b.append(LN(24, 152, 776, 152, LINE, 1, 0.7))
    stats = [(24, '26,974', 'commits', ACC), (224, '6,709', 'PRs', PUR),
             (424, '5,834', 'issues', GRN), (624, '28', 'contributed repos', MUT2)]
    for x, num, lab, col in stats:
        b.append(C(x + 4, 162, 3.5, fill=col))
        b.append(T(x + 14, 168, num, 17, INK, 800, mono=True))
        b.append(T(x + 14, 186, lab, 11, MUT2, 500))
    return svg(800, 196, ''.join(b))

# ---------------- top-langs (800 x 160) ----------------
# Three scope bands. Each: scope label in a left column, a thick segmented
# bar on a track (language hues from the snapshot), and a compact legend
# row of dot + name + share directly under the bar — the hue bar IS the
# composition, the legend binds names to segments.
LANG = {'TypeScript': '#3178c6', 'Rust': '#dea584', 'JavaScript': '#f1e05a',
        'Other': '#8b949e'}
SCOPES = [
    ('ALL REPOS',      [('TypeScript', 51.1), ('Rust', 16.2), ('JavaScript', 16.0), ('Other', 16.7)]),
    ('OWNED',          [('TypeScript', 52.9), ('JavaScript', 18.7), ('Rust', 10.8), ('Other', 17.6)]),
    ('PARTICIPATED',   [('TypeScript', 46.3), ('Rust', 30.6), ('JavaScript', 8.8), ('Other', 14.3)]),
]
def top_langs():
    b = []
    barX, barW, barH = 196, 580, 12
    for i, (scope, segs) in enumerate(SCOPES):
        by = 26 + i * 44
        # scope label vertically centred on the bar
        b.append(T(24, by + 9, scope, 11, MUT2, 700, ls=1.1))
        # track + segments with 2px separators
        b.append(R(barX, by, barW, barH, rx=6, fill=TRACK))
        cx = barX
        for j, (name, pct) in enumerate(segs):
            w = barW * pct / 100
            fill = LANG[name]
            op = 0.55 if name == 'Other' else 1.0
            b.append(R(cx, by, max(w - (2 if j < len(segs) - 1 else 0), 2), barH,
                       fill=fill, op=op))
            cx += w
        # legend row under the bar: dot + 'Name pct%'
        lx = barX
        ly = by + barH + 15
        for name, pct in segs:
            label = f'{name} {pct:.1f}%'
            b.append(C(lx + 3, ly - 4, 3, fill=LANG[name], op=0.55 if name == 'Other' else 1))
            b.append(T(lx + 11, ly, label, 11, MUT, 500))
            lx += 11 + len(label) * 6.1 + 18
    b.append(T(24, 150, 'share of repository language bytes', 11, FAINT))
    return svg(800, 160, ''.join(b))

# ---------------- activity-map (800 x 448) ----------------
# Repo output records: name + commits meter on track + bound 'n commits'
# and 'n PRs' phrases. Total row, then LAST 72 HOURS pulse (24 x 3h buckets,
# real feed) beside RECENT EVENTS ledger.
ROWS = [('FlashBeat', 2078, 574), ('ty-plus', 1251, 478),
        ('my-web-2026', 1053, 455), ('hoxay', 1005, 449),
        ('ae-devtools', 630, 235), ('Other public (42)', 2876, 1448),
        ('Private repos', 1682, 786)]
PULSE = [0, 0, 0, 3, 2, 9, 3, 0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 3, 3, 0, 0, 2]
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
    y = 56
    for i, (name, c, pr) in enumerate(ROWS):
        dim = name.startswith('Other') or name == 'Private repos'
        ry = y + i * 30
        b.append(T(24, ry + 5, name, 14, MUT if dim else INK, 600 if not dim else 500))
        bw = 340 * c / maxc
        b.append(R(210, ry - 10, 340, 12, rx=6, fill=TRACK))
        b.append(R(210, ry - 10, max(bw, 2), 12, rx=6, fill=ACC, op=0.15 + 0.62 * (bw / 340)))
        cs = f'{c/1000:.1f}k' if c >= 1000 else str(c)
        ps = f'{pr/1000:.1f}k' if pr >= 1000 else str(pr)
        b.append(T(664, ry + 5, f'{ps} PRs', 12, MUT2, anchor='end'))
        b.append(T(776, ry + 5, f'{cs} commits', 15, INK, 700, anchor='end'))
    ty = y + 7 * 30 + 14
    b.append(T(24, ty, 'Total — 10.6k commits · 4.4k PRs · 55 active repos', 13, INK, 700))
    b.append(T(776, ty, 'bar = commits · max 2.9k', 11, FAINT, anchor='end'))
    # --- bottom split: 72h pulse (cols 0-5) | recent events (cols 6-11) ---
    py = ty + 34
    b.append(T(24, py, 'LAST 72 HOURS', 12, MUT2, 700, ls=1.2))
    b.append(T(776, py, '30 events · per 3h bucket · peak 9', 11, MUT2, anchor='end'))
    b.append(T(430, py, 'RECENT EVENTS', 12, MUT2, 700, ls=1.2))
    # pulse: 24 buckets of 3h, area under bars tinted, peak bucket marked
    plotx, plotw, base, maxh = 24, 360, py + 62, 52
    bw2 = plotw / 24
    mx = max(PULSE)
    for i, v in enumerate(PULSE):
        h = maxh * v / mx if v else 0
        op = 0.18 + 0.62 * v / mx
        if h > 0:
            b.append(R(plotx + i * bw2 + 1, base - h, bw2 - 2, h, rx=1.5,
                       fill=ACC, op=op))
        else:
            b.append(R(plotx + i * bw2 + 1, base - 2, bw2 - 2, 2, rx=1,
                       fill=FAINT, op=0.5))
    b.append(LN(plotx, base, plotx + plotw, base, MUT2, 1))
    # peak marker on the tallest bucket (index 5, 9 events)
    pi = PULSE.index(mx)
    b.append(C(plotx + pi * bw2 + bw2 / 2, base - maxh - 5, 3, fill=ORG))
    b.append(T(plotx + pi * bw2 + bw2 / 2, base - maxh - 14, 'peak', 10, ORG, 700, anchor='middle'))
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
