#!/usr/bin/env python3
"""Proposal C 「LEDGER GRID」— card-module direction.
Each surface = consistent card modules on shared grid: panel fill,
hairline border, radius 10, icon chip + numeral + label anatomy.
Desktop 800 light."""
import html, os
OUT = os.path.dirname(os.path.abspath(__file__))
INK='#1f2328'; MUT='#525c68'; MUT2='#68717d'; FAINT='#8b949e'
ACC='#0969da'; PUR='#8250df'; GRN='#1a7f37'; PNK='#bf3989'
LINE='#d1d9e0'; PANEL='#f6f8fa'; TRACK='#eaeef2'
SANS="-apple-system,'Segoe UI',Helvetica,Arial,sans-serif"
MONO="ui-monospace,'SF Mono',Menlo,Consolas,monospace"

def esc(s): return html.escape(s,quote=True)
def T(x,y,s,size=13,fill=INK,weight=400,anchor='start',mono=False,ls=0):
    fam=MONO if mono else SANS
    return f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="{fam}" font-size="{size}" font-weight="{weight}" fill="{fill}" letter-spacing="{ls}">{esc(s)}</text>'
def R(x,y,w,h,rx=0,fill='none',stroke='none',sw=1,op=1,extra=''):
    o='' if 'opacity' in extra else f' opacity="{op}"'
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{o} {extra}/>'
def C(cx,cy,r,fill='none',stroke='none',sw=1,op=1,extra=''):
    o='' if 'opacity' in extra else f' opacity="{op}"'
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{o} {extra}/>'
def LN(x1,y1,x2,y2,stroke=LINE,sw=1,op=1,dash=''):
    d=f' stroke-dasharray="{dash}"' if dash else ''
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}" opacity="{op}"{d}/>'
def svg(w,h,body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" font-family="{SANS}">{body}</svg>'
def card(x,y,w,h): return R(x,y,w,h,rx=10,fill=PANEL,stroke=LINE)
def chip(x,y,col):  # icon chip: rounded square + dot
    return R(x,y,22,22,rx=6,fill='white',stroke=LINE)+C(x+11,y+11,4,fill=col)

# identity: two cards — profile (avatar+name+tagline+gh stamp) / now (discord)
def identity():
    b=[]
    b.append(card(24,20,360,128))
    b.append(C(64,68,26,fill=TRACK))
    b.append(f'<image href="https://avatars.githubusercontent.com/u/1?v=4" x="42" y="46" width="44" height="44"/>')
    b.append(T(104,58,'rebuildup',22,INK,800))
    b.append(T(104,80,'After Effects tools · Web apps · Motion design',12,MUT))
    b.append(T(104,116,'GitHub · last synced Nov 30 · 09:00 JST',11,FAINT))
    b.append(T(104,132,'@rebuildup',11,MUT2,mono=True))
    b.append(card(404,20,372,128))
    b.append(T(428,44,'NOW',11,MUT2,700,ls=1.2))
    b.append(C(436,64,5,fill=GRN))
    b.append(T(452,68,'samuido — Idle',14,INK,700))
    b.append(T(452,92,'Playing: After Effects — Untitled Project.aep',12,MUT))
    b.append(T(452,124,'Discord · last synced Nov 30 · 09:22 JST',11,FAINT))
    return svg(800,168,''.join(b))

# vitals: 6 stat cards 3x2 + rank strip
def vitals():
    b=[]
    stats=[('streak','209 days',ACC,'flame'),('contributions','40,103',PUR,'chart'),
           ('commits','26,914',ACC,'code'),('PRs','6,694',PUR,'git'),
           ('issues','5,825',GRN,'dot'),('stars','179',PNK,'star')]
    # card size: 3 cols x 2 rows, gap 12, margins 24
    cw=(752-2*12)/3; ch=64
    for i,(lab,num,col,ic) in enumerate(stats):
        cx=24+(i%3)*(cw+12); cy=20+(i//3)*(ch+12)
        b.append(card(cx,cy,cw,ch))
        b.append(chip(cx+12,cy+21,col))
        b.append(T(cx+44,cy+40,num,20,INK,800,mono=True))
        b.append(T(cx+44,cy+56,lab,11,MUT2,600,ls=0.6))
    b.append(T(24,196,'28 contributed projects · 53,521 stars · rank B+ (top 45%)',12,MUT2))
    return svg(800,224,''.join(b))

# top-langs: one card, 3 scope rows inside
def top_langs():
    b=[]
    b.append(card(24,20,752,252))
    scopes=[('ALL REPOS — OWNED + PARTICIPATED',[('TypeScript',51.5,'#3178c6'),('JavaScript',16.1,'#f1e05a'),('Rust',15.6,'#dea584'),('Other',16.8,'#8b949e')]),
            ('OWNED REPOS',[('TypeScript',53.4,'#3178c6'),('JavaScript',18.9,'#f1e05a'),('Other',27.7,'#8b949e')]),
            ('PARTICIPATED REPOS',[('TypeScript',46.3,'#3178c6'),('Rust',30.6,'#dea584'),('Other',23.1,'#8b949e')])]
    y=48
    for i,(scope,segs) in enumerate(scopes):
        if i: b.append(LN(48,y-22,752,y-22,LINE,1,0.6))
        b.append(T(48,y-6,scope,11,MUT2,700,ls=1.0))
        bx,bw,bh=48,470,14
        b.append(R(bx,y,bw,bh,rx=7,fill=TRACK))
        cx=bx
        for name,pct,col in segs:
            w=bw*pct/100
            b.append(R(cx,y,w,bh,fill=col,op=0.92 if name=='Other' else 1))
            cx+=w
        lx=560
        for j,(name,pct,col) in enumerate(segs):
            yy=y+8+j*18
            b.append(C(lx+4,yy-4,4,fill=col))
            b.append(T(lx+16,yy,name,12,MUT,500))
            b.append(T(lx+16+len(name)*7+8,yy,f'{pct}%',12,INK,700,mono=True))
        y+=64
    b.append(T(48,y+10,'share of repository language bytes',11,FAINT))
    return svg(800,y+34,''.join(b))

# activity-map: 3 cards stacked: repo output / 72h / events
def activity():
    b=[]
    # card1 repo output
    b.append(card(24,20,752,272))
    b.append(T(48,46,'REPO OUTPUT',13,INK,800,ls=1.0))
    b.append(T(752,46,'last 30 days · observed Nov 30 · 09:00 JST',11,MUT2,anchor='end'))
    rows=[('FlashBeat',2100,574),('ty-plus',1300,478),('my-web-2026',1100,455),('hoxay',1000,449),('ae-devtools',630,235),('Other public (42)',2900,1400),('Private repos',1700,786)]
    maxc=2900;y=62
    for name,c,pr in rows:
        b.append(T(48,y+4,name,12,INK,600,mono=name not in ('Other public (42)',)))
        bw=380*c/maxc
        col='#8250df' if name=='Private repos' else ACC
        b.append(R(210,y-9,380,11,rx=5,fill=TRACK))
        b.append(R(210,y-9,bw,11,rx=5,fill=col,op=0.85))
        b.append(T(610,y+4,f'{c/1000:.1f}k' if c>=1000 else str(c),12,INK,700,mono=True))
        b.append(T(676,y+4,str(pr),11,MUT2,mono=True))
        b.append(T(752,y+4,'PRs',9,FAINT,anchor='end'))
        y+=26
    b.append(T(48,y+14,'Total — 10.6k commits · 4.4k PRs · 55 active repos',12,INK,700))
    # card2 pulse
    y2=y+44
    b.append(card(24,y2,752,128))
    b.append(T(48,y2+26,'LAST 72 HOURS',13,INK,800,ls=1.0))
    b.append(T(400,y2+26,'30 events · peak 5/hr',11,MUT2,anchor='middle'))
    b.append(T(752,y2+26,'RECENT EVENTS',13,INK,800,ls=1.0))
    import math
    px,base,pw=y2+84-44,0,0
    vals=[];seed=7
    for i in range(48):
        seed=(seed*1103515245+12345)%2147483648;vals.append((seed%100)/100)
    vals=[min(1,v*0.7+math.exp(-((i-30)**2)/60)*0.8) for i,v in enumerate(vals)]
    mx=max(vals);bw=pw/48 if pw else 0
    plotx,plotw=48,320
    bw2=plotw/48
    for i,v in enumerate(vals):
        h=52*v/mx
        b.append(R(plotx+i*bw2+1,base+h*0+ (y2+104)-h, bw2-1.5, h, rx=1, fill=ACC, op=0.25+0.65*v/mx))
    b.append(LN(plotx,y2+104,plotx+plotw,y2+104,MUT2,1))
    for dx in (plotx+plotw/3,plotx+2*plotw/3): b.append(LN(dx,y2+56,dx,y2+104,LINE,1,0.5,'3 3'))
    # events inside same card right side
    ev=[('skill-graph','2 comments','Nov 30 08:58'),('ty-plus','pushed','Nov 29 21:15'),('ty-plus','created','Nov 29 21:06'),('hoxay','3 pushes','Nov 29 21:00')]
    ey=y2+52
    for repo,verb,ts in ev:
        b.append(T(430,ey,verb,12,PUR if 'push' in verb or 'created' in verb else ACC,600,mono=True))
        b.append(T(540,ey,repo,11,MUT,500))
        b.append(T(752,ey,ts,10,FAINT,anchor='end'))
        ey+=20
    b.append(T(430,ey+2,'+23 more',11,ACC,500))
    return svg(800,y2+148,''.join(b))

STYLE=''
for name,fn in [('identity',identity),('vitals',vitals),('top-langs',top_langs),('activity-map',activity)]:
    open(os.path.join(OUT,name+'.svg'),'w').write(fn())
    print(name,'written')
