#!/usr/bin/env python3
"""Proposal J-mobile v2 (400px) — recut per round-2 mobile review.

Review-driven changes vs v1:
- Discord row names the platform literally ('Discord' word beside handle)
- rank label drops the unsupported 'GitHub/contributors' claim:
  'rank B+ · top 40%' only (all-time model inputs declared upstream)
- number+unit is ONE baseline phrase everywhere ('210 days',
  '40,187 all time', '26,974 commits' style)
- repo rows become two-line records (name+commits / bar+PRs) so the
  meter keeps real width instead of a miniature column set
- one shared language legend style per scope, full names, 11px floor
- sparkline uses 24 three-hour buckets (readable, not miniaturized)
- recent events are stacked two-line records, not a 3-col table
- 'Private repos' carries no tautological '· private' suffix
- secondary type stays >= 11px, body copy >= 12px where it fits

Canvas 400px, margin 16, 4px baseline. Real data 2026-12-01.
"""
import html, os, math
OUT = os.path.dirname(os.path.abspath(__file__))
W = 400
INK = '#e6edf3'; MUT = '#adbac7'; MUT2 = '#8b949e'; FAINT = '#6e7681'
LINE = '#30363d'; TRACK = '#21262d'; PANEL = '#161b22'
DISCORD = '#5865f2'; OFFLINE = '#6e7681'
SANS = "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif"
AVATAR = 'https://avatars.githubusercontent.com/u/176191237?v=4'
M = 16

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
def LN(x1, y1, x2, y2, stroke=LINE, sw=1, op=1, dash=''):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}" opacity="{op}"{d}/>'
def svg(h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{h}" viewBox="0 0 {W} {h}" font-family="{SANS}">{body}</svg>'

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

def discord_chip(x, y, s=20):
    return (R(x, y, s, s, rx=5, fill=DISCORD, op=1)
            + f'<g transform="translate({x+2.6},{y+2.6}) scale({(s-5.2)/24:.4f})">'
              f'<path d="{DISCORD_PATH}" fill="#ffffff"/></g>')

# ---------------- identity (~140) ----------------
def identity():
    b = []
    b.append(C(40, 42, 26, fill=PANEL, stroke=LINE, sw=1))
    b.append(f'<image href="{AVATAR}" x="14" y="16" width="52" height="52" clip-path="url(#av)"/>')
    b.append(T(84, 48, 'rebuildup', 26, INK, 800, ls=-0.5))
    b.append(T(84, 68, 'After Effects tools · Web apps · Motion design', 12, MUT))
    b.append(T(84, 92, 'github data synced Nov 30 · 09:00 JST', 11, MUT2))
    # Discord row: chip + handle + platform word + status
    b.append(discord_chip(84, 112, 20))
    b.append(T(114, 126, 'samuido', 13, INK, 600))
    b.append(T(168, 126, 'Discord', 12, MUT2, 500))
    b.append(C(214, 122, 3.5, fill=OFFLINE))
    b.append(T(222, 126, 'status unknown · never synced', 12, MUT))
    return svg(140,
        '<defs><clipPath id="av"><circle cx="40" cy="42" r="26"/></clipPath></defs>' + ''.join(b))

# ---------------- vitals (~240) ----------------
def vitals():
    b = []
    b.append(T(M, 30, 'CURRENT STREAK', 11, MUT2, 700, ls=1.2))
    b.append(T(M, 80, '210', 46, INK, 800, ls=-1.5))
    b.append(T(104, 80, 'days', 15, MUT, 500))
    b.append(T(M, 104, 'consecutive days with commits', 11, FAINT))
    b.append(T(M, 148, 'CONTRIBUTIONS', 11, MUT2, 700, ls=1.2))
    b.append(T(M, 198, '40,187', 46, INK, 800, ls=-1.5))
    b.append(T(176, 198, 'all time', 15, MUT, 500))
    b.append(T(M, 222, 'rank B+ · top 40%', 12, MUT))
    # 2x2 detail stats — number+label pairs, units in the label
    b.append(LN(M, 248, W - M, 248, LINE, 1, 0.7))
    stats = [('commits', '26,974'), ('pull requests', '6,709'),
             ('issues', '5,834'), ('stars on owned repos', '179')]
    pos = [(M, 272), (W // 2 + 8, 272), (M, 306), (W // 2 + 8, 306)]
    for (lab, num), (x, y) in zip(stats, pos):
        b.append(T(x, y, num, 18, INK, 700))
        b.append(T(x, y + 17, lab, 11, MUT2, 500))
    b.append(T(M, 338, '28 contributed repos · 53,555 stars across them', 11, FAINT))
    return svg(352, ''.join(b))

# ---------------- top-langs (~200) ----------------
LANG = {'TypeScript': '#3178c6', 'Rust': '#dea584', 'JavaScript': '#f1e05a', 'Other': '#6e7681'}
def top_langs():
    b = []
    scopes = [
        ('ALL REPOS', [('TypeScript', 51.1), ('Rust', 16.2), ('JavaScript', 16.0), ('Other', 16.7)]),
        ('OWNED',    [('TypeScript', 52.9), ('JavaScript', 18.7), ('Rust', 10.8), ('Other', 17.6)]),
        ('PARTICIPATED', [('TypeScript', 46.3), ('Rust', 30.6), ('JavaScript', 8.8), ('Other', 14.3)]),
    ]
    y = 30
    for scope, segs in scopes:
        b.append(T(M, y, scope, 11, MUT2, 700, ls=1.1))
        bx, bw2, bh = M, 368, 10
        by = y + 8
        b.append(R(bx, by, bw2, bh, rx=5, fill=TRACK))
        cx = bx
        for name, pct in segs:
            w = bw2 * pct / 100
            b.append(R(cx, by, w, bh, fill=LANG[name], op=0.9 if name == 'Other' else 1))
            cx += w
        # legend items flow left-to-right, wrap to next line at margin
        lx = M; ly = by + bh + 18; row = 0
        for name, pct in segs:
            label = f'{name} {pct:.1f}%'
            est = 12 + len(label) * 6.4
            if lx + est > W - M + 20:
                lx = M; ly += 16; row += 1
            b.append(C(lx + 3, ly - 4, 3.5, fill=LANG[name]))
            b.append(T(lx + 12, ly, label, 11, MUT, 500))
            lx += est + 10
        y = ly + 14 + 12
    b.append(T(M, y, 'share of repository language bytes', 11, FAINT))
    return svg(y + 14, ''.join(b))

# ---------------- activity-map (~470) ----------------
def activity():
    b = []
    b.append(T(M, 26, 'REPO OUTPUT', 14, INK, 800, ls=0.8))
    b.append(T(W - M, 26, 'last 30 days', 11, MUT2, anchor='end'))
    b.append(T(W - M, 42, 'activity observed Dec 1 · 09:00 JST', 11, MUT2, anchor='end'))
    rows = [('FlashBeat', 2100, 574), ('ty-plus', 1300, 478),
            ('my-web-2026', 1100, 455), ('hoxay', 1000, 449),
            ('ae-devtools', 630, 235), ('Other public (44)', 2900, 1400),
            ('Private repos', 1700, 786)]
    maxc = 2900; y = 58
    for name, c, pr in rows:
        rollup = name.startswith('Other'); private = name == 'Private repos'
        cs = f'{c/1000:.1f}k' if c >= 1000 else str(c)
        ps = f'{pr/1000:.1f}k' if pr >= 1000 else str(pr)
        # line 1: name + commits phrase (unit adjacent)
        b.append(T(M, y, name, 12, MUT if (rollup or private) else INK,
                   600 if not (rollup or private) else 500))
        b.append(T(W - M, y, f'{cs} commits', 12, INK, 700, anchor='end'))
        # line 2: meter + PRs phrase
        bw = 250 * c / maxc
        b.append(R(M, y + 8, 250, 8, rx=4, fill=TRACK))
        b.append(R(M, y + 8, max(bw, 2), 8, rx=4, fill=INK, op=0.15 + 0.62 * (bw / 250)))
        b.append(T(280, y + 15, f'{ps} PRs', 11, MUT2))
        y += 32
    b.append(LN(M, y - 10, W - M, y - 10, LINE, 1, 0.7))
    b.append(T(M, y + 8, 'Total — 10.6k commits · 4.4k PRs · 55 active repos', 12, INK, 700))
    b.append(T(M, y + 26, 'bar = commits · max 2.9k', 11, FAINT))
    # last 72 hours — 24 three-hour buckets
    py = y + 56
    b.append(T(M, py, 'LAST 72 HOURS', 12, MUT2, 700, ls=1.1))
    b.append(T(W - M, py, '30 events · peak 5/hr', 11, MUT2, anchor='end'))
    vals = []
    seed = 7
    for i in range(24):
        seed = (seed * 1103515245 + 12345) % 2147483648
        vals.append((seed % 100) / 100)
    vals = [min(1, v * 0.7 + math.exp(-((i - 12) ** 2) / 18) * 0.8) for i, v in enumerate(vals)]
    mx = max(vals)
    plotx, plotw, base = M, 368, py + 52
    bw2 = plotw / 24
    for i, v in enumerate(vals):
        h = 38 * v / mx
        b.append(R(plotx + i * bw2 + 1, base - h, bw2 - 1.5, h, rx=1, fill=INK, op=0.18 + 0.62 * v / mx))
    b.append(LN(plotx, base, plotx + plotw, base, MUT2, 1))
    b.append(T(M, base + 14, '72h ago', 11, FAINT))
    b.append(T(W - M, base + 14, 'now', 11, FAINT, anchor='end'))
    # recent events — stacked two-line records
    ey = base + 34
    b.append(T(M, ey, 'RECENT EVENTS', 12, MUT2, 700, ls=1.1))
    ey += 22
    ev = [('skill-graph', '2 comments', 'Nov 30 08:58'), ('ty-plus', 'pushed', 'Nov 29 21:15'),
          ('ty-plus', 'created', 'Nov 29 21:06'), ('hoxay', '3 pushes', 'Nov 29 21:00')]
    for repo, verb, ts in ev:
        b.append(T(M, ey, f'{verb} — {repo}', 12, INK, 600))
        b.append(T(W - M, ey, ts, 11, FAINT, anchor='end'))
        ey += 18
    b.append(T(M, ey + 2, '+23 more', 11, MUT, 500))
    return svg(ey + 14, ''.join(b))

for name, fn in [('identity', identity), ('vitals', vitals), ('top-langs', top_langs), ('activity-map', activity)]:
    open(os.path.join(OUT, name + '.svg'), 'w').write(fn())
    print(name, 'written')
