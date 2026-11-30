#!/usr/bin/env python3
"""Proposal B 「KIKU」— editorial poster direction.
Whitespace + oversized numerals + hairlines; chrome removed.
Desktop 800 light."""
import html, os
OUT=os.path.dirname(os.path.abspath(__file__))
INK='#1f2328';MUT='#525c68';MUT2='#68717d';FAINT='#8b949e'
ACC='#0969da';PUR='#8250df';GRN='#1a7f37';PNK='#bf3989';ORG='#bc4c00'
LINE='#d1d9e0';PANEL='#f6f8fa';TRACK='#eaeef2'
SANS="-apple-system,'Segoe UI',Helvetica,Arial,sans-serif"
MONO="ui-monospace,'SF Mono',Menlo,Consolas,monospace"
def esc(s):return html.escape(s,quote=True)
def T(x,y,s,size=13,fill=INK,weight=400,anchor='start',mono=False,ls=0):
    return f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="{MONO if mono else SANS}" font-size="{size}" font-weight="{weight}" fill="{fill}" letter-spacing="{ls}">{esc(s)}</text>'
def R(x,y,w,h,rx=0,fill='none',stroke='none',sw=1,op=1,extra=''):
    o='' if 'opacity' in extra else f' opacity="{op}"'
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{o} {extra}/>'
def C(cx,cy,r,fill='none',stroke='none',sw=1,op=1,extra=''):
    o='' if 'opacity' in extra else f' opacity="{op}"'
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{o} {extra}/>'
def LN(x1,y1,x2,y2,stroke=LINE,sw=1,op=1,dash=''):
    d=f' stroke-dasharray="{dash}"' if dash else ''
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}" opacity="{op}"{d}/>'
def svg(w,h,body):return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" font-family="{SANS}">{body}</svg>'

# identity: giant name, small avatar, right meta column, discord as one line
def identity():
    b=[]
    b.append(C(44,56,26,fill=TRACK))
    b.append('<image href="https://avatars.githubusercontent.com/u/1?v=4" x="22" y="34" width="44" height="44"/>')
    b.append(T(88,72,'rebuildup',44,INK,800,ls=-1))
    b.append(T(88,102,'After Effects tools · Web apps · Motion design',15,MUT))
    # right column meta
    b.append(T(776,44,'GitHub',11,MUT2,700,anchor='end',ls=1.2))
    b.append(T(776,64,'last synced Nov 30 · 09:00 JST',12,FAINT,anchor='end'))
    b.append(LN(560,84,776,84,LINE))
    b.append(T(776,104,'Discord',11,MUT2,700,anchor='end',ls=1.2))
    b.append(T(776,124,'samuido — Idle · Playing After Effects',12,MUT,anchor='end'))
    b.append(T(776,144,'last synced Nov 30 · 09:22 JST',12,FAINT,anchor='end'))
    # status dot inline before samuido? keep simple: small dot at left of discord line
    b.append(C(600,118,4,fill=GRN))
    return svg(800,152,''.join(b))

# vitals: asymmetric poster — streak giant left, ledger right
def vitals():
    b=[]
    b.append(T(24,44,'STREAK',12,MUT2,700,ls=1.4))
    b.append(T(24,120,'209',84,INK,800,ls=-3))
    b.append(T(24,146,'days — personal best 206',14,MUT))
    # right ledger
    lx=360
    rows=[('contributions','40,103'),('commits','26,914'),('PRs','6,694'),('issues','5,825'),('stars','179')]
    y=52
    for lab,num in rows:
        b.append(T(lx,y,lab,12,MUT2,600,ls=0.8))
        b.append(T(776,y,num,24,INK,800,anchor='end',mono=True))
        b.append(LN(lx,y+8,776,y+8,LINE,1,0.5))
        y+=36
    b.append(T(lx,y+16,'28 contributed projects · 53,521 stars · rank B+ · top 45%',12,MUT2))
    return svg(800,y+36,''.join(b))

# top-langs: typographic ranking — big %, name, thin bar
def top_langs():
    b=[]
    scopes=[('ALL REPOS',[('TypeScript',51.5,'#3178c6'),('JavaScript',16.1,'#f1e05a'),('Rust',15.6,'#dea584'),('Other',16.8,'#8b949e')]),
            ('OWNED',[('TypeScript',53.4,'#3178c6'),('JavaScript',18.9,'#f1e05a'),('Other',27.7,'#8b949e')]),
            ('PARTICIPATED',[('TypeScript',46.3,'#3178c6'),('Rust',30.6,'#dea584'),('Other',23.1,'#8b949e')])]
    x=24
    for si,(scope,segs) in enumerate(scopes):
        col=24+si*252
        b.append(T(col,32,scope,11,MUT2,700,ls=1.2))
        y=48
        for name,pct,c in segs:
            b.append(T(col,y+18,f'{pct}%',20,INK,800,mono=True))
            b.append(T(col+62,y+18,name,13,MUT,600))
            b.append(R(col,y+26,180*pct/60,3,rx=1.5,fill=c,op=0.9))
            y+=34
        if si<2: b.append(LN(col+220,20,col+220,160,LINE,1,0.6))
    b.append(T(24,196,'share of repository language bytes',11,FAINT))
    return svg(800,216,''.join(b))

# activity-map: keep structure, more air, thinner rules
def activity():
    b=[]
    b.append(T(24,36,'REPO OUTPUT',14,INK,800,ls=1.2))
    b.append(T(776,36,'last 30 days · observed Nov 30 · 09:00 JST',12,MUT2,anchor='end'))
    rows=[('FlashBeat',2100,574),('ty-plus',1300,478),('my-web-2026',1100,455),('hoxay',1000,449),('ae-devtools',630,235),('Other public (42)',2900,1400),('Private repos',1700,786)]
    maxc=2900;y=56
    for name,c,pr in rows:
        b.append(T(24,y+4,name,13,INK,600,mono=name not in ('Other public (42)',)))
        bw=400*c/maxc
        col='#8250df' if name=='Private repos' else ACC
        b.append(R(170,y-9,400,10,rx=5,fill=TRACK))
        b.append(R(170,y-9,bw,10,rx=5,fill=col,op=0.8))
        b.append(T(610,y+4,f'{c/1000:.1f}k' if c>=1000 else str(c),13,INK,700,mono=True))
        b.append(T(690,y+4,str(pr),12,MUT2,mono=True))
        b.append(T(776,y+4,'PRs',10,FAINT,anchor='end'))
        y+=26
    b.append(T(24,y+16,'Total — 10.6k commits · 4.4k PRs · 55 active repos',13,INK,700))
    y+=40
    b.append(T(24,y,'LAST 72 HOURS',14,INK,800,ls=1.2))
    b.append(T(392,y,'30 events · peak 5/hr',12,MUT2,anchor='middle'))
    b.append(T(430,y,'RECENT EVENTS',14,INK,800,ls=1.2))
    import math
    vals=[];seed=7
    for i in range(48):
        seed=(seed*1103515245+12345)%2147483648;vals.append((seed%100)/100)
    vals=[min(1,v*0.7+math.exp(-((i-30)**2)/60)*0.8) for i,v in enumerate(vals)]
    mx=max(vals);plotx,plotw,base=24,368,y+72
    bw2=plotw/48
    for i,v in enumerate(vals):
        h=46*v/mx
        b.append(R(plotx+i*bw2+1,base-h,bw2-1.5,h,rx=1,fill=ACC,op=0.25+0.65*v/mx))
    b.append(LN(plotx,base,plotx+plotw,base,MUT2,1))
    for dx in (plotx+plotw/3,plotx+2*plotw/3): b.append(LN(dx,base-50,dx,base,LINE,1,0.5,'3 3'))
    ev=[('skill-graph','2 comments','Nov 30 08:58'),('ty-plus','pushed','Nov 29 21:15'),('ty-plus','created','Nov 29 21:06'),('hoxay','3 pushes','Nov 29 21:00')]
    ey=y+24
    for repo,verb,ts in ev:
        b.append(T(430,ey,verb,13,PUR if 'push' in verb or 'created' in verb else ACC,600,mono=True))
        b.append(T(560,ey,repo,12,MUT,500))
        b.append(T(776,ey,ts,11,FAINT,anchor='end'))
        ey+=24
    b.append(T(430,ey+4,'+23 more',12,ACC,500))
    return svg(800,base+48,''.join(b))

for name,fn in [('identity',identity),('vitals',vitals),('top-langs',top_langs),('activity-map',activity)]:
    open(os.path.join(OUT,name+'.svg'),'w').write(fn());print(name,'written')
