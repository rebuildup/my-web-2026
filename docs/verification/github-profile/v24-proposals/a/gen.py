#!/usr/bin/env python3
"""Proposal A 「ATELIER」 mockup generator — instrument-object direction.
Desktop 800px light theme. Real prod data (2026-11-30 snapshot)."""
import html, os

OUT = os.path.dirname(os.path.abspath(__file__))
INK = '#1f2328'; MUT = '#525c68'; MUT2 = '#68717d'; FAINT = '#8b949e'
ACC = '#0969da'; PUR = '#8250df'; GRN = '#1a7f37'; ORG = '#bc4c00'; PNK = '#bf3989'
LINE = '#d1d9e0'; PANEL = '#f6f8fa'; TRACK = '#eaeef2'
SANS = "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif"
MONO = "ui-monospace,'SF Mono',Menlo,Consolas,monospace"

def esc(s): return html.escape(s, quote=True)

def T(x, y, s, size=13, fill=INK, weight=400, anchor='start', mono=False, ls=0, opacity=1, cls=''):
    fam = MONO if mono else SANS
    c = f' class="{cls}"' if cls else ''
    return (f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="{fam}" '
            f'font-size="{size}" font-weight="{weight}" fill="{fill}" '
            f'letter-spacing="{ls}" opacity="{opacity}"{c}>{esc(s)}</text>')

def R(x, y, w, h, rx=0, fill='none', stroke='none', sw=1, opacity=1, extra=''):
    op = '' if 'opacity' in extra else f' opacity="{opacity}"'
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" '
            f'fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{op} {extra}/>')

def C(cx, cy, r, fill='none', stroke='none', sw=1, opacity=1, extra=''):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" opacity="{opacity}" {extra}/>'

def LN(x1, y1, x2, y2, stroke=LINE, sw=1, opacity=1, dash=''):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}" opacity="{opacity}"{d}/>'

def P(d, fill='none', stroke='none', sw=1, opacity=1, extra=''):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" opacity="{opacity}" {extra}/>'

def svg(w, h, body, style=''):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" '
            f'viewBox="0 0 {w} {h}" font-family="{SANS}">{style}{body}</svg>')

# ---------------------------------------------------------------- identity
# Concept: 「名札 + 再生プレーヤー」— GitHub が主役の銘板、Discord は
# 補助の「now playing」プレート。縦の気配(avatar ring draw-on → name)
# が左から、プレートが右から組み上がる。
def identity():
    b = []
    # avatar seal: ring draws on (stroke-dash), disc pops
    b.append('<defs><clipPath id="av"><circle cx="56" cy="84" r="26"/></clipPath></defs>')
    b.append(C(56, 84, 30, fill='none', stroke=LINE, sw=1))
    b.append(C(56, 84, 26, fill=PANEL))
    b.append(f'<image href="https://avatars.githubusercontent.com/u/1?v=4" x="30" y="58" width="52" height="52" clip-path="url(#av)"/>')
    # name + tagline
    b.append(T(100, 66, 'rebuildup', 30, INK, 800))
    b.append(T(100, 92, 'After Effects tools · Web apps · Motion design', 13, MUT))
    b.append(T(100, 128, 'GitHub', 12, MUT2, 500))
    b.append(T(100, 144, 'last synced Nov 30 · 09:00 JST', 12, FAINT))
    # divider
    b.append(LN(318, 24, 318, 144, LINE))
    # Discord plaque: media-player style
    b.append(R(340, 20, 436, 128, rx=10, fill=PANEL, stroke=LINE))
    # status dot + pulse
    b.append(C(368, 52, 6, fill=GRN))
    b.append(C(368, 52, 6, fill='none', stroke=GRN, sw=1.5, opacity=0.5, extra='class="gp-pulse"'))
    b.append(T(384, 56, 'samuido', 15, INK, 700))
    b.append(T(384, 74, 'Idle', 12, MUT2, 500))
    b.append(T(384, 98, 'Playing: After Effects — Untitled Project.aep', 12, MUT, 500))
    b.append(T(384, 128, 'last synced Nov 30 · 09:22 JST', 11, FAINT))
    return svg(800, 168, ''.join(b))

# ---------------------------------------------------------------- vitals
# Concept: 2大数字(hero) + 4計器セル + rank ring。streak は「生きた」
# 指標として炎モチーフ、contributions は年間の蓄積。
def vitals():
    b = []
    # hero streak (left)
    b.append(T(24, 40, 'CURRENT STREAK', 11, MUT2, 700, ls=1.2))
    b.append(T(24, 96, '209', 64, INK, 800))
    b.append(T(24, 122, 'days', 14, MUT, 500))
    b.append(T(24, 150, 'current streak · all time', 12, FAINT))
    # hero contributions (right)
    b.append(T(430, 40, 'CONTRIBUTIONS', 11, MUT2, 700, ls=1.2))
    b.append(T(430, 96, '40,103', 64, ACC, 800))
    b.append(T(430, 122, 'public + private, all time', 14, MUT, 500))
    # rank ring small under contributions
    b.append(C(700, 88, 22, fill='none', stroke=TRACK, sw=5))
    b.append(C(700, 88, 22, fill='none', stroke=PUR, sw=5, extra='stroke-dasharray="138.2" stroke-dashoffset="75.9" transform="rotate(-90 700 88)" class="gp-ring"'))
    b.append(T(700, 92, 'B+', 13, INK, 800, anchor='middle'))
    b.append(T(700, 116, 'top 45%', 10, FAINT, anchor='middle'))
    # divider
    b.append(LN(24, 178, 776, 178, LINE))
    # 4 stat cells
    stats = [('commits', '26,914', ACC), ('PRs', '6,694', PUR), ('issues', '5,825', GRN), ('stars', '179', PNK)]
    xs = [24, 222, 420, 618]
    for (lab, num, col), x in zip(stats, xs):
        b.append(C(x+8, 206, 5, fill=col))
        b.append(T(x+22, 210, num, 22, INK, 800, mono=True))
        b.append(T(x+22, 232, lab, 12, MUT2, 500))
    b.append(T(24, 188+40, '', 1)) # noop
    # footer note at bottom right? place inside height
    return svg(800, 258, ''.join(b))

# ---------------------------------------------------------------- top-langs
# Concept: scope ごとに「組成バー」1本 + 内側% + 下に言語凡例。
# 色面は bar 自体が担い、周辺は空ける。
def top_langs():
    b = []
    scopes = [
        ('ALL REPOS — OWNED + PARTICIPATED', [('TypeScript',51.5,'#3178c6'),('JavaScript',16.1,'#f1e05a'),('Rust',15.6,'#dea584'),('Other',16.8,'#8b949e')]),
        ('OWNED REPOS', [('TypeScript',53.4,'#3178c6'),('JavaScript',18.9,'#f1e05a'),('Other',27.7,'#8b949e')]),
        ('PARTICIPATED REPOS', [('TypeScript',46.3,'#3178c6'),('Rust',30.6,'#dea584'),('Other',23.1,'#8b949e')]),
    ]
    y = 44
    for i,(scope,segs) in enumerate(scopes):
        if i: b.append(LN(24, y-30, 776, y-30, LINE, 1, 0.6))
        b.append(T(24, y-8, scope, 11, MUT2, 700, ls=1.0))
        # composition bar
        bx, bw, bh = 24, 560, 16
        b.append(R(bx, y, bw, bh, rx=8, fill=TRACK))
        cx = bx
        for name,pct,col in segs:
            w = bw*pct/100
            b.append(R(cx, y, w, bh, rx=0, fill=col, extra=f'opacity="{0.92 if name=="Other" else 1}"'))
            cx += w
        # legend right
        lx = 616
        for name,pct,col in segs:
            b.append(C(lx+4, y+bh/2+ (segs.index((name,pct,col)))*0 , 0)) # placeholder
        # simpler: legend as text lines right side
        ly = y+6
        for j,(name,pct,col) in enumerate(segs):
            yy = y + 8 + j*15
            b.append(C(lx+5, yy-4, 4, fill=col))
            b.append(T(lx+16, yy, f'{name} {pct}%', 12, MUT, 500))
        y += 66
    b.append(T(24, y+6, 'share of repository language bytes · Other = remainder', 11, FAINT))
    return svg(800, y+26, ''.join(b))

# ---------------------------------------------------------------- activity-map
# Concept: REPO OUTPUT = proportional bars (commits) with PR secondary;
# LAST 72 HOURS = pulse (kept, refined); RECENT EVENTS = ledger.
def activity():
    b = []
    # REPO OUTPUT
    b.append(T(24, 34, 'REPO OUTPUT', 14, INK, 800, ls=1.2))
    b.append(T(776, 34, 'last 30 days · observed Nov 30 · 09:00 JST', 12, MUT2, anchor='end'))
    rows = [('FlashBeat',2100,574),('ty-plus',1300,478),('my-web-2026',1100,455),('hoxay',1000,449),('ae-devtools',630,235),('Other public (42)',2900,1400),('Private repos',1700,786)]
    maxc = 2900
    y = 52
    for name,c,pr in rows:
        b.append(T(24, y+4, name, 13, INK, name=='Private repos' and 500 or 600, mono=name not in ('Other public (42)',)))
        # bar
        bw = 420*c/maxc
        b.append(R(190, y-8, 420, 12, rx=6, fill=TRACK))
        col = '#8250df' if name=='Private repos' else ACC
        b.append(R(190, y-8, bw, 12, rx=6, fill=col, opacity=0.85))
        b.append(T(626, y+4, f'{c/1000:.1f}k' if c>=1000 else str(c), 13, INK, 700, mono=True))
        b.append(T(700, y+4, f'{pr}', 12, MUT2, mono=True))
        b.append(T(776, y+4, 'PRs', 10, FAINT, anchor='end'))
        y += 26
    # totals
    y += 6
    b.append(LN(24, y-8, 776, y-8, LINE, 1, 0.6))
    b.append(T(24, y+12, 'Total — 10.6k commits · 4.4k PRs · 55 active repos', 13, INK, 700))
    b.append(T(776, y+12, 'bar = commits · max 2.9k', 11, FAINT, anchor='end'))
    # LAST 72 HOURS pulse — simplified step bars
    py = y + 40
    b.append(T(24, py, 'LAST 72 HOURS', 14, INK, 800, ls=1.2))
    b.append(T(392, py, '30 events · peak 5/hr', 12, MUT2, anchor='middle'))
    b.append(T(430, py, 'RECENT EVENTS', 14, INK, 800, ls=1.2))
    # pulse area: 72 buckets → draw 36 bars (2h each) heights fake-but-plausible
    import math
    px, pw = 24, 368
    base = py + 78
    # deterministic pseudo data
    vals=[]
    seed=7
    for i in range(36):
        seed=(seed*1103515245+12345)%2147483648
        vals.append((seed%100)/100)
    # shape: peak around idx 20
    vals=[min(1,v*0.7+math.exp(-((i-20)**2)/40)*0.8) for i,v in enumerate(vals)]
    mx=max(vals)
    bw=pw/36
    for i,v in enumerate(vals):
        h=44*v/mx
        b.append(R(px+i*bw+1, base-h, bw-2, h, rx=1, fill=ACC, opacity=0.25+0.65*v/mx))
    b.append(LN(px, base, px+pw, base, MUT2, 1))
    # day separators at 24h,48h
    for dx in (px+pw/3, px+2*pw/3):
        b.append(LN(dx, base-52, dx, base, LINE, 1, 0.5, '3 3'))
    # events ledger right
    ev=[('skill-graph','2 comments','Nov 30 08:58'),('ido-bata/ty-plus','pushed','Nov 29 21:15'),('ido-bata/ty-plus','created','Nov 29 21:06'),('hoxay','3 pushes','Nov 29 21:00')]
    ey = py + 22
    for repo,verb,ts in ev:
        b.append(T(430, ey, verb, 13, PUR if 'push' in verb or 'created' in verb else ACC, 600, mono=True))
        b.append(T(560, ey, repo, 12, MUT, 500))
        b.append(T(776, ey, ts, 11, FAINT, anchor='end'))
        ey += 24
    b.append(T(430, ey+4, '+23 more', 12, ACC, 500))
    return svg(800, base+56, ''.join(b))

STYLE = '''<style>
.gp-pulse{animation:gp-pulse 1.6s ease-out infinite}
@keyframes gp-pulse{0%{opacity:.6;r:6}70%{opacity:0;r:14}100%{opacity:0;r:14}}
.gp-ring{animation:gp-ring .9s cubic-bezier(.22,1,.36,1) .5s both}
@keyframes gp-ring{from{stroke-dashoffset:138.2}to{stroke-dashoffset:75.9}}
</style>'''

os.makedirs(OUT, exist_ok=True)
for name, fn in [('identity',identity),('vitals',vitals),('top-langs',top_langs),('activity-map',activity)]:
    doc = fn()
    doc = doc.replace('>', '>'+STYLE, 1) if name in ('identity','vitals') else doc
    open(os.path.join(OUT, name+'.svg'),'w').write(doc)
    print(name, 'written')
