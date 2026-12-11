#!/usr/bin/env python3
"""Proposal H-motion — H composition + integrated entrance motion.
Semantic units assemble once (<=1.2s), forwards fill, reduced-motion
declared. Independent <img> playback start is tolerated: every unit
animates from its own delay, no cross-image sync assumed."""
import html, os, math
OUT=os.path.dirname(os.path.abspath(__file__))
INK='#1f2328';MUT='#525c68';MUT2='#68717d';FAINT='#8b949e'
ACC='#0969da';PUR='#8250df';GRN='#1a7f37';PNK='#bf3989';ORG='#bc4c00'
LINE='#d1d9e0';PANEL='#f6f8fa';TRACK='#eaeef2'
SANS="-apple-system,'Segoe UI',Helvetica,Arial,sans-serif"
MONO="ui-monospace,'SF Mono',Menlo,Consolas,monospace"
def esc(s):return html.escape(s,quote=True)

STYLE='''<style>
@keyframes hm-fade{from{opacity:0}to{opacity:1}}
@keyframes hm-rise{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:translateY(0)}}
@keyframes hm-pop{from{opacity:0;transform:scale(.5)}to{opacity:1;transform:scale(1)}}
@keyframes hm-barx{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes hm-bary{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@keyframes hm-arc{from{stroke-dashoffset:var(--len)}to{stroke-dashoffset:var(--to)}}
.hm-fade{animation:hm-fade .45s ease-out both}
.hm-rise{animation:hm-rise .55s cubic-bezier(.2,.7,.3,1) both}
.hm-pop{animation:hm-pop .4s cubic-bezier(.2,.7,.3,1) both;transform-box:fill-box;transform-origin:center}
.hm-barx{animation:hm-barx .7s cubic-bezier(.2,.7,.3,1) both;transform-box:fill-box;transform-origin:left center}
.hm-bary{animation:hm-bary .5s cubic-bezier(.2,.7,.3,1) both;transform-box:fill-box;transform-origin:center bottom}
.hm-arc{animation:hm-arc .9s ease-out both}
@media (prefers-reduced-motion:reduce){.hm-fade,.hm-rise,.hm-pop,.hm-barx,.hm-bary,.hm-arc{animation:none}}
</style>'''

def A(cls,delay=0):
    d=f' style="animation-delay:{delay}ms"' if delay else ''
    return f' class="{cls}"{d}'

def T(x,y,s,size=13,fill=INK,weight=400,anchor='start',mono=False,ls=0,op=1,anim=None,delay=0):
    a=A(anim,delay) if anim else ''
    return f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="{MONO if mono else SANS}" font-size="{size}" font-weight="{weight}" fill="{fill}" letter-spacing="{ls}" opacity="{op}"{a}>{esc(s)}</text>'
def R(x,y,w,h,rx=0,fill='none',stroke='none',sw=1,op=1,extra='',anim=None,delay=0):
    o='' if 'opacity' in extra else f' opacity="{op}"'
    a=A(anim,delay) if anim else ''
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{o} {extra}{a}/>'
def C(cx,cy,r,fill='none',stroke='none',sw=1,op=1,extra='',anim=None,delay=0):
    o='' if 'opacity' in extra else f' opacity="{op}"'
    a=A(anim,delay) if anim else ''
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{o} {extra}{a}/>'
def P(d,fill='none',stroke='none',sw=1,op=1,extra='',anim=None,delay=0):
    o='' if 'opacity' in extra else f' opacity="{op}"'
    a=A(anim,delay) if anim else ''
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{o} {extra}{a}/>'
def LN(x1,y1,x2,y2,stroke=LINE,sw=1,op=1,dash='',anim=None,delay=0):
    d=f' stroke-dasharray="{dash}"' if dash else ''
    a=A(anim,delay) if anim else ''
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}" opacity="{op}"{d}{a}/>'
def svg(w,h,body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" font-family="{SANS}">{STYLE}{body}</svg>'

# ---------------- identity (~140) ----------------
def identity():
    b=[]
    b.append('<defs><clipPath id="av"><circle cx="46" cy="70" r="24"/></clipPath></defs>')
    b.append(C(46,70,25,fill='none',stroke=LINE,sw=1,anim='hm-pop',delay=0))
    b.append(C(46,70,24,fill=PANEL,anim='hm-pop',delay=0))
    b.append('<image href="https://avatars.githubusercontent.com/u/1?v=4" x="22" y="46" width="48" height="48" clip-path="url(#av)" class="hm-fade" style="animation-delay:60ms"/>')
    b.append(T(88,58,'rebuildup',28,INK,800,ls=-0.5,anim='hm-rise',delay=80))
    b.append(T(88,82,'After Effects tools · Web apps · Motion design',13,MUT,anim='hm-rise',delay=160))
    b.append(T(88,108,'GitHub · last synced Nov 30 · 09:00 JST',11,FAINT,anim='hm-fade',delay=240))
    # discord cluster — accent bar draws, then dot+text assemble
    b.append(R(486,36,3,72,rx=1.5,fill=GRN,op=0.9,anim='hm-barx',delay=200))
    b.append(C(494,50,4,fill=GRN,anim='hm-pop',delay=320))
    b.append(T(502,54,'samuido',14,INK,700,anim='hm-rise',delay=340))
    b.append(T(502,70,'Idle',12,MUT2,500,anim='hm-rise',delay=400))
    b.append(T(502,94,'Playing: After Effects — Untitled…',12,MUT,500,anim='hm-rise',delay=460))
    b.append(T(502,120,'Discord · last synced Nov 30 · 09:22 JST',11,FAINT,anim='hm-fade',delay=540))
    return svg(800,140,''.join(b))

# ---------------- vitals (~192) ----------------
def vitals():
    b=[]
    b.append(T(44,30,'CURRENT STREAK',11,MUT2,700,ls=1.3,anim='hm-fade',delay=0))
    b.append(T(24,86,'209',54,INK,800,ls=-2,anim='hm-rise',delay=120))
    b.append(T(140,86,'days',15,MUT,600,anim='hm-fade',delay=260))
    b.append(P('M20 22 q3 -6 0 -10 q-2 4 2 6 q1 -5 4 -7 q0 6 -3 8 q4 -1 5 -4 q1 5 -3 7 q-5 2 -5 -0 z',fill=ORG,op=0.9,anim='hm-pop',delay=100))
    b.append(T(400,30,'CONTRIBUTIONS',11,MUT2,700,ls=1.3,anim='hm-fade',delay=0))
    b.append(T(400,86,'40,103',54,ACC,800,ls=-2,mono=True,anim='hm-rise',delay=200))
    b.append(T(614,86,'all time',13,MUT,500,anim='hm-fade',delay=340))
    # rank arc — draw-on reveal (grs technique)
    b.append(C(742,52,17,fill='none',stroke=TRACK,sw=4,anim='hm-fade',delay=300))
    b.append('<circle cx="742" cy="52" r="17" fill="none" stroke="'+PUR+'" stroke-width="4" stroke-dasharray="106.8" stroke-dashoffset="58.7" transform="rotate(-90 742 52)" class="hm-arc" style="animation-delay:380ms;--len:106.8;--to:58.7"/>')
    b.append(T(742,56,'B+',11,INK,800,anchor='middle',anim='hm-pop',delay=900))
    b.append(T(742,78,'top 45%',9,FAINT,anchor='middle',anim='hm-fade',delay=980))
    b.append(LN(24,116,776,116,LINE,1,0.7,anim='hm-fade',delay=500))
    stats=[('commits','26,914',ACC),('PRs','6,694',PUR),('issues','5,825',GRN),('stars','179',PNK)]
    xs=[24,230,436,642]
    for i,((lab,num,col),x) in enumerate(zip(stats,xs)):
        d=560+i*70
        b.append(C(x+7,140,4,fill=col,anim='hm-pop',delay=d))
        b.append(T(x+20,147,num,19,INK,800,mono=True,anim='hm-rise',delay=d+30))
        b.append(T(x+20,166,lab,11,MUT2,600,ls=0.8,anim='hm-fade',delay=d+80))
    b.append(T(776,180,'28 contributed projects · 53,521 stars',11,FAINT,anchor='end',anim='hm-fade',delay=900))
    return svg(800,192,''.join(b))

# ---------------- top-langs (~168) ----------------
def top_langs():
    b=[]
    scopes=[('ALL REPOS',[('TypeScript',51.5,'#3178c6'),('JavaScript',16.1,'#f1e05a'),('Rust',15.6,'#dea584'),('Other',16.8,'#8b949e')]),
            ('OWNED',[('TypeScript',53.4,'#3178c6'),('JavaScript',18.9,'#f1e05a'),('Other',27.7,'#8b949e')]),
            ('PARTICIPATED',[('TypeScript',46.3,'#3178c6'),('Rust',30.6,'#dea584'),('Other',23.1,'#8b949e')])]
    colw=240; gx=24
    for si,(scope,segs) in enumerate(scopes):
        x=gx+si*(colw+12)
        if si: b.append(LN(x-6,24,x-6,140,LINE,1,0.6,anim='hm-fade',delay=200+si*100))
        b.append(T(x,32,scope,11,MUT2,700,ls=1.0,anim='hm-fade',delay=si*100))
        # composition bar grows left→right — the "mix assembles" beat
        bx,by,bw2,bh=x,42,colw,8
        b.append(R(bx,by,bw2,bh,rx=4,fill=TRACK,anim='hm-fade',delay=si*100+80))
        cx=bx
        for j,(name,pct,col) in enumerate(segs):
            w=bw2*pct/100
            b.append(R(cx,by,w,bh,fill=col,op=0.9 if name=='Other' else 1,anim='hm-barx',delay=si*100+140+j*60))
            cx+=w
        # ranked rows fade after their bar segment lands
        y=64
        for j,(name,pct,col) in enumerate(segs):
            b.append(C(x+4,y-4,4,fill=col,anim='hm-pop',delay=si*100+360+j*50))
            b.append(T(x+14,y,name,12,MUT,600,anim='hm-rise',delay=si*100+380+j*50))
            b.append(T(x+colw,y,f'{pct}%',12,INK,700,anchor='end',mono=True,anim='hm-fade',delay=si*100+400+j*50))
            y+=19
    b.append(T(24,158,'share of repository language bytes',11,FAINT,anim='hm-fade',delay=800))
    return svg(800,168,''.join(b))

# ---------------- activity-map (~355... actual 363) ----------------
def activity():
    b=[]
    b.append(T(24,32,'REPO OUTPUT',14,INK,800,ls=1.1,anim='hm-fade',delay=0))
    b.append(T(776,32,'last 30 days · observed Nov 30 · 09:00 JST',11,MUT2,anchor='end',anim='hm-fade',delay=60))
    rows=[('FlashBeat',2100,574),('ty-plus',1300,478),('my-web-2026',1100,455),('hoxay',1000,449),('ae-devtools',630,235),('Other public (42)',2900,1400),('Private repos',1700,786)]
    maxc=2900;y=50
    for i,(name,c,pr) in enumerate(rows):
        d=120+i*60
        b.append(T(24,y+4,name,13,INK,600,mono=name not in ('Other public (42)',),anim='hm-rise',delay=d))
        bw=300*c/maxc
        col='#8250df' if name=='Private repos' else ACC
        b.append(R(180,y-8,300,10,rx=5,fill=TRACK,anim='hm-fade',delay=d))
        b.append(R(180,y-8,bw,10,rx=5,fill=col,op=0.85,anim='hm-barx',delay=d+80))
        b.append(T(496,y+4,f'{c/1000:.1f}k' if c>=1000 else f'{c}',13,INK,700,mono=True,anim='hm-fade',delay=d+200))
        b.append(T(560,y+4,f'{pr/1000:.1f}k PRs' if pr>=1000 else f'{pr} PRs',11,MUT2,mono=True,anim='hm-fade',delay=d+240))
        y+=23
    b.append(LN(24,y-8,776,y-8,LINE,1,0.6,anim='hm-fade',delay=560))
    b.append(T(24,y+10,'Total — 10.6k commits · 4.4k PRs · 55 active repos',12,INK,700,anim='hm-rise',delay=600))
    b.append(T(776,y+10,'bar = commits · max 2.9k',10,FAINT,anchor='end',anim='hm-fade',delay=660))
    # pulse + events
    py=y+34
    b.append(T(24,py,'LAST 72 HOURS',14,INK,800,ls=1.1,anim='hm-fade',delay=500))
    b.append(T(388,py,'30 events · peak 5/hr',11,MUT2,anchor='end',anim='hm-fade',delay=560))
    b.append(T(430,py,'RECENT EVENTS',14,INK,800,ls=1.1,anim='hm-fade',delay=620))
    vals=[];seed=7
    for i in range(48):
        seed=(seed*1103515245+12345)%2147483648;vals.append((seed%100)/100)
    vals=[min(1,v*0.7+math.exp(-((i-30)**2)/60)*0.8) for i,v in enumerate(vals)]
    mx=max(vals);plotx,plotw,base=24,364,py+66
    bw2=plotw/48
    for i,v in enumerate(vals):
        h=48*v/mx
        # bars grow from baseline, staggered left→right in 4 chunks
        b.append(R(plotx+i*bw2+1,base-h,bw2-1.5,h,rx=1,fill=ACC,op=0.25+0.65*v/mx,
                   anim='hm-bary',delay=600+int(i/48*240)+i%8*12))
    b.append(LN(plotx,base,plotx+plotw,base,MUT2,1,anim='hm-fade',delay=560))
    for k,dx in enumerate((plotx+plotw/3,plotx+2*plotw/3)): b.append(LN(dx,base-50,dx,base,LINE,1,0.5,'3 3',anim='hm-fade',delay=600+k*80))
    ev=[('skill-graph','2 comments','Nov 30 08:58'),('ty-plus','pushed','Nov 29 21:15'),('ty-plus','created','Nov 29 21:06'),('hoxay','3 pushes','Nov 29 21:00')]
    ey=py+22
    for i,(repo,verb,ts) in enumerate(ev):
        d=760+i*90
        b.append(T(430,ey,verb,12,PUR if 'push' in verb or 'created' in verb else ACC,600,mono=True,anim='hm-rise',delay=d))
        b.append(T(548,ey,repo,11,MUT,500,anim='hm-rise',delay=d+40))
        b.append(T(776,ey,ts,10,FAINT,anchor='end',anim='hm-fade',delay=d+80))
        ey+=20
    b.append(T(430,ey+2,'+23 more',11,ACC,500,anim='hm-fade',delay=1100))
    return svg(800,base+44,''.join(b))

for name,fn in [('identity',identity),('vitals',vitals),('top-langs',top_langs),('activity-map',activity)]:
    open(os.path.join(OUT,name+'.svg'),'w').write(fn());print(name,'written')
