import math, random
def P(d,f,**k): return f'<path d="{d}" fill="{f}"'+''.join(f' {a.replace("_","-")}="{v}"' for a,v in k.items())+'/>'
# ---------- naipes alemães (100x100)
K='#1a1512'
def folha(c='#1f7a43'):
    return P('M50 4 C60 24 94 34 88 60 C84 78 62 78 55 66 L55 82 Q56 90 66 92 L64 98 Q46 98 45 82 L45 66 C38 78 16 78 12 60 C6 34 40 24 50 4Z',c,stroke=K,stroke_width=4,stroke_linejoin='round')+P('M50 22 L50 64 M50 38 L34 48 M50 38 L66 48 M50 52 L32 62 M50 52 L68 62','none',stroke=K,stroke_width=3)
def bolota(v='#1f7a43',a='#e8a90c'):
    return P('M26 46 C26 78 40 90 50 97 C60 90 74 78 74 46Z',a,stroke=K,stroke_width=4,stroke_linejoin='round')+P('M18 48 C16 24 34 16 50 16 C66 16 84 24 82 48 Q50 58 18 48Z',v,stroke=K,stroke_width=4,stroke_linejoin='round')+P('M46 17 Q44 8 52 2 L58 5 Q53 10 55 17Z',K)+P('M28 30 L40 44 M42 22 L58 46 M58 22 L74 42 M72 30 L60 44 M58 22 L42 46 M42 22 L26 42','none',stroke=K,stroke_width=2.5)+P('M40 60 Q41 74 48 84','none',stroke=K,stroke_width=3)
def guizo(a='#e8a90c',r='#c3271b'):
    return f'<circle cx="50" cy="54" r="40" fill="{a}" stroke="{K}" stroke-width="4"/>'+P('M11 46 Q50 34 89 46 L89 60 Q50 48 11 60Z',r,stroke=K,stroke_width=3.5)+P('M50 62 L50 84','none',stroke=K,stroke_width=6,stroke_linecap='round')+f'<circle cx="34" cy="74" r="4" fill="{K}"/><circle cx="66" cy="74" r="4" fill="{K}"/>'+P('M42 14 Q42 3 50 3 Q58 3 58 14Z',r,stroke=K,stroke_width=3.5)
def naipe(n,x,y,t,**k): return f'<g transform="translate({x} {y}) scale({t/100})">{dict(folha=folha,bolota=bolota,guizo=guizo)[n](**k)}</g>'
# ---------- figura do lobo, metade de carta (300x210)
R,G,Y,C='#c3271b','#1f7a43','#e8a90c','#f3efe4'
def meiolobo():
    o=dict(stroke=K,stroke_width=4.5,stroke_linejoin='round')
    s=P('M250 214 L250 40 L258 40 L258 214Z',Y,**o)
    s+=P('M254 4 L262 40 L246 40Z',C,**o)+P('M258 44 Q286 34 292 62 Q296 84 286 98 Q276 82 258 84Z',C,**o)+P('M250 50 L226 60 L234 66 L250 74Z',C,**o)
    # gibão com mangas golpeadas
    s+=P('M38 214 Q44 172 96 158 L212 158 Q252 170 262 214Z',R,**o)
    s+=P('M118 160 L112 214 L190 214 L186 160Z',Y,**o)
    for x in (128,146,164): s+=P(f'M{x} 166 L{x-2} 214 L{x+9} 214 L{x+10} 166Z',G,stroke=K,stroke_width=3)
    for i in range(3): s+=P(f'M{58+i*17} {196-i*11} q9 -10 16 -4 q-2 12 -12 {20+i*4} z',Y,stroke=K,stroke_width=3)+P(f'M{208+i*16} {174+i*9} q10 -4 13 5 q0 12 -6 20 q-10 -8 -7 -25z',Y,stroke=K,stroke_width=3)
    # rufo
    d='M92 156 '
    for i in range(9): d+=f'q3 -20 8 -20 q7 0 7 20 '
    s+=P(d+'L226 166 Q160 184 90 166Z',C,**o)
    for i in range(8): s+=P(f'M{107+i*15} 148 L{108+i*14.4} 166','none',stroke=K,stroke_width=2.5)
    # cabeça
    s+=P('M178 40 L190 4 L204 46Z','#4a4039',**o)
    s+=P('M50 88 Q54 78 68 77 L112 66 Q122 46 146 38 L158 2 L176 36 L200 50 L212 76 L206 88 L220 106 L206 114 L212 134 L196 146 L132 150 Q126 136 104 130 L66 124 L60 113 L100 108 L54 102Z','#75675b',**o)
    s+=P('M100 108 L54 102 L52 92 Q90 96 128 88 Q142 100 134 122 Q128 134 104 130 L66 124 L60 113Z',C,**o)
    s+=P('M58 103 L100 107 L62 113Z',R,stroke=K,stroke_width=3)
    for x in (62,72,82): s+=P(f'M{x} 102 l4 9 l5 -8z',C,stroke=K,stroke_width=2)
    s+=P('M46 86 Q48 76 60 76 Q66 82 60 90 Q50 94 46 86Z',K)
    s+=P('M112 74 Q122 66 136 72 Q128 82 114 80Z',Y,stroke=K,stroke_width=3)+f'<circle cx="124" cy="75" r="3.6" fill="{K}"/>'+P('M108 68 L138 62','none',stroke=K,stroke_width=5)
    s+=P('M158 16 L154 38 L168 38Z',R,stroke=K,stroke_width=3)
    for a in ('M150 60 l12 -6','M160 74 l16 -6','M158 92 l20 -4','M172 108 l20 0','M156 122 l22 4','M184 60 l10 4','M186 84 l12 2'): s+=P(a,'none',stroke=K,stroke_width=4,stroke_linecap='round')
    # coroa
    s+=P('M132 44 L122 14 L138 24 L146 4 L156 22 L172 8 L172 30 L190 24 L182 52 Q156 34 132 44Z',Y,**o)
    for x,y in ((138,34),(154,31),(170,36)): s+=f'<circle cx="{x}" cy="{y}" r="4" fill="{R}" stroke="{K}" stroke-width="2"/>'
    # pata
    s+=P('M232 150 Q230 138 246 136 L266 138 Q276 144 272 158 Q264 170 246 168 Q234 164 232 150Z','#75675b',**o)
    for y in (144,152,160): s+=P(f'M252 {y} L271 {y-1}','none',stroke=K,stroke_width=3)
    return s
def carta_lobo():
    m=meiolobo()
    return f'<g><g>{m}</g><g transform="rotate(180 150 212)">{m}</g>'+P('M0 206 L300 206 L300 218 L0 218Z',K)+P('M0 209.500 L300 209.500 L300 214.500 L0 214.500Z',Y)+'</g>'
# ---------- recorte em papel (390 de largura, eixo em 195)
def espelho(m): return f'<g>{m}</g><g transform="translate(390 0) scale(-1 1)">{m}</g>'
def lobo_sentado(c,f): # 200x260, olhando para a esquerda; c papel, f fundo (cortes)
    s=P('M60 4 Q66 6 70 12 L96 38 Q104 34 122 46 Q112 52 114 62 Q126 74 130 92 L140 96 Q138 104 144 112 L154 118 Q152 130 160 144 L170 152 Q168 170 176 192 Q196 190 198 210 Q200 240 168 248 L58 250 Q56 240 72 236 L80 234 Q82 200 76 172 L64 164 L70 152 L58 138 L68 128 L58 112 L70 102 Q74 84 68 68 L46 34 Q50 28 56 32 L70 46 L52 10 Q54 4 60 4Z',c)
    s+=P('M86 44 q8 -4 12 4 q-8 2 -12 -4z',f)
    for x,y,a in ((92,72,60),(108,78,60),(98,96,70),(116,100,64),(92,120,80),(110,124,72),(130,122,62),(100,148,84),(120,150,74),(142,152,64)):
        s+=f'<g transform="translate({x} {y}) rotate({a})"><path d="M0 0 Q10 -6 22 0 Q10 3 0 0Z" fill="{f}"/></g>'
    s+=P('M112 236 Q104 196 146 180 Q124 200 128 226 Q132 236 150 238Z',f)+P('M90 180 Q96 206 92 232 L96 232 Q102 204 90 180Z',f)+P('M182 202 Q192 214 176 236 Q178 216 182 202Z',f)
    return s
def ramo(pts,c,n=9,tam=15,w0=8,seed=1,coracao=False):
    # curva cúbica com folhas dos dois lados
    rnd=random.Random(seed); (x0,y0),(x1,y1),(x2,y2),(x3,y3)=pts
    def B(t): u=1-t; return (u**3*x0+3*u*u*t*x1+3*u*t*t*x2+t**3*x3, u**3*y0+3*u*u*t*y1+3*u*t*t*y2+t**3*y3)
    L=[];Q=[]
    for i in range(25):
        t=i/24; x,y=B(t); a=B(min(1,t+.01)); b=B(max(0,t-.01)); dx,dy=a[0]-b[0],a[1]-b[1]; h=math.hypot(dx,dy); w=w0*(1-t)*.5+1; L.append((x-dy/h*w,y+dx/h*w)); Q.append((x+dy/h*w,y-dx/h*w))
    s=P('M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in L+Q[::-1])+'Z',c)
    for i in range(1,n+1):
        t=.16+.84*i/n; x,y=B(t); a=B(min(1,t+.01)); b=B(max(0,t-.01)); ang=math.degrees(math.atan2(a[1]-b[1],a[0]-b[0]))
        for lado in ((-1,1) if i<n else (0,)):
            k=tam*(.85+.3*rnd.random())/15
            s+=f'<g transform="translate({x:.1f} {y:.1f}) rotate({ang+lado*(48+rnd.random()*10):.0f}) scale({k:.2f})"><path d="M0 0 Q3 -9 13 -8 Q22 -6 27 0 Q20 7 12 7 Q3 7 0 0Z" fill="{c}"/></g>'
    return s
def casinha(c,f,luz=None,tipo=0): # 84x96
    l=luz or f
    s=P('M4 44 L42 4 L80 44 L74 44 L74 94 L10 94 L10 44Z',c)
    if tipo%3==1: s=P('M2 48 L18 14 L66 14 L82 48 L74 48 L74 94 L10 94 L10 48Z',c)
    if tipo%3==2: s=P('M4 44 L42 4 L80 44 L74 44 L74 94 L10 94 L10 44Z M58 24 L58 6 L68 6 L68 34Z',c)
    s+=P('M34 28 h7 v9 h-7z M43 28 h7 v9 h-7z',l)
    s+=P('M16 52 h9 v14 h-9z M27 52 h9 v14 h-9z M48 52 h9 v14 h-9z M59 52 h9 v14 h-9z',l)
    s+=P('M16 71 L35 71 L16 90Z M20 91 L37 91 L37 74Z',f)+P('M46 91 V80 Q46 71 55 71 Q64 71 64 80 V91Z',l)
    return s
