#!/usr/bin/env python3
"""Proposal H 「HYBRID」— Bのタイポ階層 × Aの計器造形、コンパクト優先。
Desktop 800 light。高さ目標: identity<=152 vitals<=196 langs<=148 activity<=460,
合計<=1004。"""
import html, os, math
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'dark')
INK='#e6edf3';MUT='#bcc6d4';MUT2='#8b949e';FAINT='#6e7681'
ACC='#0969da';PUR='#8250df';GRN='#1a7f37';PNK='#bf3989';ORG='#bc4c00'
LINE='#30363d';PANEL='#161b22';TRACK='#21262d'
SANS="-apple-system,'Segoe UI',Helvetica,Arial,sans-serif"
MONO="ui-monospace,'SF Mono',Menlo,Consolas,monospace"
def esc(s):return html.escape(s,quote=True)
def T(x,y,s,size=13,fill=INK,weight=400,anchor='start',mono=False,ls=0,op=1):
    return f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="{MONO if mono else SANS}" font-size="{size}" font-weight="{weight}" fill="{fill}" letter-spacing="{ls}" opacity="{op}">{esc(s)}</text>'
def R(x,y,w,h,rx=0,fill='none',stroke='none',sw=1,op=1,extra=''):
    o='' if 'opacity' in extra else f' opacity="{op}"'
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{o} {extra}/>'
def C(cx,cy,r,fill='none',stroke='none',sw=1,op=1,extra=''):
    o='' if 'opacity' in extra else f' opacity="{op}"'
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{o} {extra}/>'
def P(d,fill='none',stroke='none',sw=1,op=1,extra=''):
    o='' if 'opacity' in extra else f' opacity="{op}"'
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{o} {extra}/>'
def LN(x1,y1,x2,y2,stroke=LINE,sw=1,op=1,dash=''):
    d=f' stroke-dasharray="{dash}"' if dash else ''
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}" opacity="{op}"{d}/>'
def svg(w,h,body,style=''):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" font-family="{SANS}">{style}{body}</svg>'

# ---------------- identity (~140) ----------------
# avatar seal left / name+tagline / hairline / discord now-cluster right
def identity():
    b=[]
    b.append('<defs><clipPath id="av"><circle cx="46" cy="70" r="24"/></clipPath></defs>')
    b.append(C(46,70,25,fill='none',stroke=LINE,sw=1))
    b.append(C(46,70,24,fill=PANEL))
    b.append('<image href="https://avatars.githubusercontent.com/u/1?v=4" x="22" y="46" width="48" height="48" clip-path="url(#av)"/>')
    b.append(T(88,58,'rebuildup',28,INK,800,ls=-0.5))
    b.append(T(88,82,'After Effects tools · Web apps · Motion design',13,MUT))
    b.append(T(88,108,'GitHub · last synced Nov 30 · 09:00 JST',11,FAINT))
    # discord cluster — right zone, accent bar instead of box
    b.append(R(486,36,3,72,rx=1.5,fill=GRN,op=0.9))
    b.append(T(502,54,'samuido',14,INK,700))
    b.append(T(502,70,'Idle',12,MUT2,500))
    b.append(T(502,94,'Playing: After Effects — Untitled…',12,MUT,500))
    b.append(T(502,120,'Discord · last synced Nov 30 · 09:22 JST',11,FAINT))
    # status dot before name
    b.append(C(494,50,4,fill=GRN))
    # top-right mini label? skip
    return svg(800,140,''.join(b))

# ---------------- vitals (~184) ----------------
# hero pair (streak flame-dial? contributions) + rank arc + 4-stat row + note
def vitals():
    b=[]
    # hero streak
    b.append(T(44,30,'CURRENT STREAK',11,MUT2,700,ls=1.3))
    b.append(T(24,86,'209',54,INK,800,ls=-2))
    b.append(T(140,86,'days',15,MUT,600))
    # flame glyph (simple path) before label
    b.append(P('M20 22 q3 -6 0 -10 q-2 4 2 6 q1 -5 4 -7 q0 6 -3 8 q4 -1 5 -4 q1 5 -3 7 q-5 2 -5 -0 z',fill=ORG,op=0.9))
    # hero contributions
    b.append(T(400,30,'CONTRIBUTIONS',11,MUT2,700,ls=1.3))
    b.append(T(400,86,'40,103',54,ACC,800,ls=-2,mono=True))
    b.append(T(614,86,'all time',13,MUT,500))
    # rank arc top-right
    b.append(C(742,52,17,fill='none',stroke=TRACK,sw=4))
    b.append(C(742,52,17,fill='none',stroke=PUR,sw=4,extra='stroke-dasharray="106.8" stroke-dashoffset="58.7" transform="rotate(-90 742 52)"'))
    b.append(T(742,56,'B+',11,INK,800,anchor='middle'))
    b.append(T(742,78,'top 45%',9,FAINT,anchor='middle'))
    # hairline + 4 stats row
    b.append(LN(24,116,776,116,LINE,1,0.7))
    stats=[('commits','26,914',ACC),('PRs','6,694',PUR),('issues','5,825',GRN),('stars','179',PNK)]
    xs=[24,230,436,642]
    for (lab,num,col),x in zip(stats,xs):
        b.append(C(x+7,140,4,fill=col))
        b.append(T(x+20,147,num,19,INK,800,mono=True))
        b.append(T(x+20,166,lab,11,MUT2,600,ls=0.8))
    # footer note
    b.append(T(776,180,'28 contributed projects · 53,521 stars',11,FAINT,anchor='end'))
    return svg(800,192,''.join(b))

# ---------------- top-langs (~140) ----------------
# 3 scope rows: label | bar | inline legend
def top_langs():
    b=[]
    scopes=[('ALL REPOS',[('TypeScript',51.5,'#3178c6'),('JavaScript',16.1,'#f1e05a'),('Rust',15.6,'#dea584'),('Other',16.8,'#6e7681')]),
            ('OWNED',[('TypeScript',53.4,'#3178c6'),('JavaScript',18.9,'#f1e05a'),('Other',27.7,'#6e7681')]),
            ('PARTICIPATED',[('TypeScript',46.3,'#3178c6'),('Rust',30.6,'#dea584'),('Other',23.1,'#6e7681')])]
    colw=240; gx=24
    for si,(scope,segs) in enumerate(scopes):
        x=gx+si*(colw+12)
        if si: b.append(LN(x-6,24,x-6,140,LINE,1,0.6))
        b.append(T(x,32,scope,11,MUT2,700,ls=1.0))
        # composition bar
        bx,by,bw2,bh=x,42,colw,8
        b.append(R(bx,by,bw2,bh,rx=4,fill=TRACK))
        cx=bx
        for name,pct,col in segs:
            w=bw2*pct/100
            b.append(R(cx,by,w,bh,fill=col,op=0.9 if name=='Other' else 1))
            cx+=w
        # ranked list
        y=64
        for name,pct,col in segs:
            b.append(C(x+4,y-4,4,fill=col))
            b.append(T(x+14,y,name,12,MUT,600))
            b.append(T(x+colw,y,f'{pct}%',12,INK,700,anchor='end',mono=True))
            y+=19
    b.append(T(24,158,'share of repository language bytes',11,FAINT))
    return svg(800,168,''.join(b))

# ---------------- activity-map (~420) ----------------
def activity():
    b=[]
    b.append(T(24,32,'REPO OUTPUT',14,INK,800,ls=1.1))
    b.append(T(776,32,'last 30 days · observed Nov 30 · 09:00 JST',11,MUT2,anchor='end'))
    rows=[('FlashBeat',2100,574),('ty-plus',1300,478),('my-web-2026',1100,455),('hoxay',1000,449),('ae-devtools',630,235),('Other public (42)',2900,1400),('Private repos',1700,786)]
    maxc=2900;y=50
    for name,c,pr in rows:
        b.append(T(24,y+4,name,13,INK,600,mono=name not in ('Other public (42)',)))
        bw=300*c/maxc
        col='#8250df' if name=='Private repos' else ACC
        b.append(R(180,y-8,300,10,rx=5,fill=TRACK))
        b.append(R(180,y-8,bw,10,rx=5,fill=col,op=0.85))
        b.append(T(496,y+4,f'{c/1000:.1f}k' if c>=1000 else f'{c}',13,INK,700,mono=True))
        b.append(T(560,y+4,f'{pr/1000:.1f}k PRs' if pr>=1000 else f'{pr} PRs',11,MUT2,mono=True))
        y+=23
    b.append(LN(24,y-8,776,y-8,LINE,1,0.6))
    b.append(T(24,y+10,'Total — 10.6k commits · 4.4k PRs · 55 active repos',12,INK,700))
    b.append(T(776,y+10,'bar = commits · max 2.9k',10,FAINT,anchor='end'))
    # pulse + events
    py=y+34
    b.append(T(24,py,'LAST 72 HOURS',14,INK,800,ls=1.1))
    b.append(T(388,py,'30 events · peak 5/hr',11,MUT2,anchor='end'))
    b.append(T(430,py,'RECENT EVENTS',14,INK,800,ls=1.1))
    vals=[];seed=7
    for i in range(48):
        seed=(seed*1103515245+12345)%2147483648;vals.append((seed%100)/100)
    vals=[min(1,v*0.7+math.exp(-((i-30)**2)/60)*0.8) for i,v in enumerate(vals)]
    mx=max(vals);plotx,plotw,base=24,364,py+66
    bw2=plotw/48
    for i,v in enumerate(vals):
        h=48*v/mx
        b.append(R(plotx+i*bw2+1,base-h,bw2-1.5,h,rx=1,fill=ACC,op=0.25+0.65*v/mx))
    b.append(LN(plotx,base,plotx+plotw,base,MUT2,1))
    for dx in (plotx+plotw/3,plotx+2*plotw/3): b.append(LN(dx,base-50,dx,base,LINE,1,0.5,'3 3'))
    ev=[('skill-graph','2 comments','Nov 30 08:58'),('ty-plus','pushed','Nov 29 21:15'),('ty-plus','created','Nov 29 21:06'),('hoxay','3 pushes','Nov 29 21:00')]
    ey=py+22
    for repo,verb,ts in ev:
        b.append(T(430,ey,verb,12,PUR if 'push' in verb or 'created' in verb else ACC,600,mono=True))
        b.append(T(548,ey,repo,11,MUT,500))
        b.append(T(776,ey,ts,10,FAINT,anchor='end'))
        ey+=20
    b.append(T(430,ey+2,'+23 more',11,ACC,500))
    return svg(800,base+44,''.join(b))

STYLE=''
for name,fn in [('identity',identity),('vitals',vitals),('top-langs',top_langs),('activity-map',activity)]:
    open(os.path.join(OUT,name+'.svg'),'w').write(fn());print(name,'written')
