#!/usr/bin/env python3
"""H-mobile (400px) — compact hybrid re-grid of H desktop."""
import os, math
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)),'dark')
W = 400
INK='#e6edf3'; MUT='#8b949e'; MUT2='#6e7681'; LINE='#30363d'; ACCENT='#0969da'
BG='#0d1117'; FONT="'Segoe UI','Helvetica Neue',Arial,sans-serif"; MONO="ui-monospace,'SF Mono',Menlo,monospace"
def esc(s): return s.replace('&','&amp;').replace('<','&lt;').replace('>','&gt;')
def T(x,y,s,size=12,color=INK,weight=400,anchor='start',mono=False,ls=None,op=1):
    fam=MONO if mono else FONT
    extra=f' letter-spacing="{ls}"' if ls else ''
    return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{color}" text-anchor="{anchor}" font-family="{fam}" opacity="{op}"{extra}>{esc(s)}</text>'
def R(x,y,w,h,fill,r=0,op=1): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" opacity="{op}"/>'
def C(cx,cy,r,fill,op=1): return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" opacity="{op}"/>'
def LN(x1,y1,x2,y2,color=LINE,w=1,op=1): return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="{w}" opacity="{op}"/>'
def PATH(d,color,w=1.5,fill='none',op=1,extra=''):
    return f'<path d="{d}" stroke="{color}" stroke-width="{w}" fill="{fill}" opacity="{op}"{extra}/>'
def write(name,h,b):
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{h}" viewBox="0 0 {W} {h}" font-family="{FONT}">' + ''.join(b) + '</svg>'
    open(os.path.join(OUT,name+'.svg'),'w').write(svg)
    print(name,'written',h)

M=16  # margin

# ============ identity (target ~124) ============
def identity():
    b=[]; y0=0
    av=56; ax=M; ay=14
    b.append(C(ax+av/2,ay+av/2,av/2,'#21262d'))
    b.append(PATH(f'M {ax+av/2-14} {ay+av/2+6} a 14 14 0 0 1 28 0 v 8 h -28 z','#3d444d',1,'#3d444d'))
    b.append(T(ax+av/2,ay+av/2+5,'R',22,'#6e7681',700,'middle'))
    tx=ax+av+12; ty=ay+18
    b.append(T(tx,ty,'rebuildup',23,INK,700))
    b.append(T(tx,ty+18,'Building calm tools for loud problems.',12,MUT))
    b.append(T(tx,ty+34,'GitHub @rebuildup',11,MUT2,400,'start',mono=True))
    b.append(T(W-M,ty+34,'synced Nov 30 · 09:00',10,MUT2,400,'end',mono=True))
    # discord presence row — accent bar + dot + status + activity, full width
    dy=ay+av+16
    b.append(R(M,dy,3,14,ACCENT,1.5))
    b.append(C(M+9,dy+7,4,'#3fb950'))
    b.append(T(M+18,dy+11,'Online',12,INK,600))
    b.append(T(M+62,dy+11,'Playing: After Effects — Untitled…',11,MUT,400,'start',mono=True))
    h=dy+14+14
    write('identity',h,b)

# ============ vitals (target ~176) ============
def vitals():
    b=[]
    # two-column hero numerals
    # hero numerals 30px; unit placed by measured width estimate (mono ~0.6em)
    ns=30; cw_mono=ns*0.6
    b.append(T(M,30,'CURRENT STREAK',11,MUT2,600,ls='0.08em'))
    b.append(T(W/2,30,'CONTRIBUTIONS',11,MUT2,600,ls='0.08em'))
    # streak: flame + numeral + unit
    b.append(PATH(f'M {M} 62 l 7 8 l -14 0 z','#f0883e',0,'#f0883e'))
    nx=M+16; b.append(T(nx,88,'209',ns,INK,700,mono=True))
    b.append(T(nx+3*cw_mono+8,88,'days',12,MUT))
    # contributions: numeral + unit; rank ring top-right clear of text
    nx2=W/2; b.append(T(nx2,88,'40,103',ns,INK,700,mono=True))
    b.append(T(nx2+6*cw_mono+8,88,'all time',12,MUT))
    rcx=W-M-24; rcy=44; r=20
    b.append(PATH(f'M {rcx-r} {rcy} a {r} {r} 0 1 1 {2*r} 0','#30363d',5,'none',0.35))
    b.append(PATH(f'M {rcx-r} {rcy} a {r} {r} 0 1 1 {2*r} 0',ACCENT,5,'none',1))
    b.append(T(rcx,rcy+4,'B+',11,INK,700,'middle'))
    # hairline + 2x2 metric grid
    hy=108; b.append(LN(M,hy,W-M,hy))
    mets=[('128','stars earned'),('4,211','commits'),('27','repos contributed'),('45%','top-3 langs')]
    cw=(W-2*M-12)/2
    for i,(v,l) in enumerate(mets):
        gx=M+(i%2)*(cw+12); gy=hy+18+(i//2)*32
        b.append(C(gx+4,gy+5,3,ACCENT))
        b.append(T(gx+14,gy+10,v,15,INK,700,mono=True))
        b.append(T(gx+14+len(v)*9+8,gy+10,l,11,MUT))
    b.append(T(M,182,'all-time totals · refreshed daily',10,MUT2,400,'start',mono=True))
    write('vitals',196,b)

# ============ top-langs (target ~150) ============
def top_langs():
    b=[]
    b.append(T(M,14,'TOP LANGUAGES',12,MUT2,600,ls='0.08em'))
    b.append(T(W-M,14,'by bytes · all repos',10,MUT2,400,'end',mono=True))
    # ALL REPOS — full width, bar + 3 rows
    y=30
    b.append(T(M,y+10,'ALL REPOS',11,MUT2,600,ls='0.06em'))
    langs=[('TypeScript',51.5,'#3178c6'),('JavaScript',16.1,'#e3b341'),('Rust',15.6,'#d29922'),('Other',16.8,'#6e7681')]
    # stacked composition bar
    bx=M; bw=W-2*M; x=bx
    segw=[round(bw*p/100,1) for p,_ ,_ in [(l[1],0,0) for l in langs]]
    acc=0
    for (name,p,cl),wpx in zip(langs,segw):
        b.append(R(x,y+14,wpx,6,cl,0,0.85)); x+=wpx; acc+=p
    # ranked rows: dot + name + pct (4 rows)
    ry=y+34
    for i,(name,p,cl) in enumerate(langs):
        b.append(C(M+5,ry+i*16+4,3.5,cl))
        b.append(T(M+16,ry+i*16+5,name,12,INK))
        b.append(T(W-M,ry+i*16+5,f'{p:.1f}%',11,MUT,400,'end',mono=True))
    # OWNED + PARTICIPATED — 2-col mini panels
    py=ry+4*16+18
    panels=[('OWNED',[('TypeScript',53.4,'#3178c6'),('JavaScript',18.9,'#e3b341'),('Other',27.7,'#6e7681')]),
            ('PARTICIPATED',[('TypeScript',46.3,'#3178c6'),('Rust',30.6,'#d29922'),('Other',23.1,'#6e7681')])]
    pw=(W-2*M-10)/2
    for pi,(cap,rows) in enumerate(panels):
        px=M+pi*(pw+10)
        b.append(LN(px,py-6,px+pw,py-6,'#21262d'))
        b.append(T(px,py+4,cap,10,MUT2,600,ls='0.06em'))
        x=px
        for name,p,cl in rows:
            wpx=round(pw*p/100,1); b.append(R(x,py+10,wpx,4,cl,0,0.85)); x+=wpx
        for i,(name,p,cl) in enumerate(rows):
            b.append(C(px+5,py+26+i*14+4,3,cl))
            b.append(T(px+13,py+26+i*14+5,name,11,INK))
            b.append(T(px+pw,py+26+i*14+5,f'{p:.1f}%',10,MUT,400,'end',mono=True))
    h=py+26+3*14+12
    write('top-langs',h,b)

# ============ activity-map (target ~330) ============
def activity_map():
    b=[]
    b.append(T(M,14,'REPO OUTPUT',12,MUT2,600,ls='0.08em'))
    b.append(T(W-M,14,'last 30 days · observed Nov 30',10,MUT2,400,'end',mono=True))
    repos=[('FlashBeat',2100,574),('ty-plus',1300,478),('my-web-2026',1100,455),('hoxay',1000,449),('ae-devtools',630,235),('Other public (42)',2900,1400),('Private repos',1700,786)]
    maxc=2900
    y=28
    for name,c,pr in repos:
        b.append(T(M,y+11,name,12,INK))
        bw=round(120*c/maxc,1)
        b.append(R(M+150,y+7,max(bw,2),7,'#6e7681',0,0.6))
        b.append(T(M+150+max(bw,2)+8,y+11,f'{c/1000:.1f}k' if c>=1000 else str(c),11,MUT,700,mono=True))
        b.append(T(W-M,y+11,f'{pr/1000:.1f}k PRs' if pr>=1000 else f'{pr} PRs',10,MUT2,400,'end',mono=True))
        y+=24
    b.append(T(M,y+13,'Total — 10.6k commits · 4.4k PRs · 55 repos',11,INK,600))
    b.append(T(W-M,y+13,'bar = commits',10,MUT2,400,'end',mono=True))
    # 72h pulse — full width sparkline
    py=y+26
    b.append(T(M,py+10,'LAST 72 HOURS',11,MUT2,600,ls='0.06em'))
    b.append(T(W-M,py+10,'30 events · peak 5/hr',10,MUT2,400,'end',mono=True))
    # sparkline area
    sx=M; sw=W-2*M; sy=py+18; sh=44
    pts=[]
    import random; random.seed(7)
    vals=[random.randint(0,5) for _ in range(24)]
    vals[8]=5; vals[9]=4; vals[18]=3
    for i,v in enumerate(vals):
        px=sx+sw*i/(len(vals)-1); pyv=sy+sh-(v+0.5)/6*sh
        pts.append((px,pyv))
    d='M '+' L '.join(f'{p[0]:.1f} {p[1]:.1f}' for p in pts)
    b.append(PATH(d,'#6e7681',1.5,'none',0.9))
    # event dots
    for i in [8,9,14,18]:
        b.append(C(pts[i][0],pts[i][1],2.5,ACCENT))
    b.append(LN(sx,sy+sh,sx+sw,sy+sh,'#21262d'))
    # recent events — stacked
    ey=sy+sh+16
    b.append(T(M,ey+2,'RECENT EVENTS',11,MUT2,600,ls='0.06em'))
    evs=[('commented on','skill-graph','Nov 30 08:58'),('pushed','ty-plus','Nov 29 21:15'),('created','ty-plus','Nov 29 21:06'),('3 pushes','hoxay','Nov 29 21:00'),('+23 more','—','')]
    for i,(verb,repo,ts) in enumerate(evs):
        yy=ey+20+i*17
        b.append(T(M,yy,verb,11,MUT,400,'start',mono=True))
        b.append(T(M+86,yy,repo,11,INK,600))
        if ts: b.append(T(W-M,yy,ts,10,MUT2,400,'end',mono=True))
    h=ey+20+5*17+12
    write('activity-map',h,b)

identity(); vitals(); top_langs(); activity_map()
