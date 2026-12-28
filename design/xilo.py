# Xilogravura procedural: massas em 1 bit, com sulcos que seguem a forma
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
W,H=1170,1230
rs=np.random.RandomState(7); VAR=sys.argv[1] if len(sys.argv)>1 else 'lobo'
Y,X=np.mgrid[0:H,0:W].astype(np.float32)
def ruido(s,a): 
    n=nd.gaussian_filter(rs.randn(H,W).astype(np.float32),s); return n/n.std()*a
n1=ruido(28,9); n2=ruido(6,2.2); n3=ruido(60,24)
def poly(*ps):
    m=Image.new('L',(W,H),0); d=ImageDraw.Draw(m)
    for p in ps: d.polygon([tuple(q) for q in p],fill=255)
    return np.array(m)>0
def esp(p): return [(W-x,y) for x,y in p]
def linhas(fase,passo,esc):  # esc 0 claro .. 1 preto
    f=np.abs(((fase/passo)%1)-.5)*2
    return f<esc
tinta=np.zeros((H,W),bool)
# ceu: sulcos horizontais, mais cerrados no alto
cx,cy,R=W/2,430,330
d=np.hypot(X-cx,Y-cy)
esc=np.clip(.80-(Y/H)*.42,0,1)
tinta=linhas(Y+n1*1.6+n3*.5,17,esc)
# lua com raios de cunha
ang=np.arctan2(Y-cy,X-cx)
nr=28
raio=np.abs(((ang/(2*np.pi)*nr)%1)-.5)*2
alt=np.where((np.floor(ang/(2*np.pi)*nr)%2)==0,150,92)
zona=(d<R+34+alt)&(raio<np.clip(1-(d-R-20)/(alt+14),0,1)*.86)
borda=nd.binary_dilation(zona,iterations=7)
tinta[borda]=True; tinta[zona]=False
tinta[d<R+30]=True; tinta[d<R+16]=False
tinta[(d<R+4)&(d>R-5)]=True
lua=d<R-5
tinta[lua]=linhas(d+n1,19,np.clip((d/R-.80)*2.0,0,.5))[lua]
def massa(m,fase,passo,esc,contorno=7,halo=8):
    g=nd.binary_dilation(m,iterations=halo); tinta[g]=False
    t=linhas(fase,passo,esc); dt=nd.distance_transform_edt(m)
    t=t|(dt<contorno); tinta[m]=t[m]; return dt
# casas ao fundo (enxaimel)
def casa(x,y,l,a,t):
    par=[(x,y),(x+l,y),(x+l,y+a),(x,y+a)]; tel=[(x-16,y+4),(x+l/2,y-t),(x+l+16,y+4)]
    m=poly(par); g=nd.binary_dilation(m|poly(tel),iterations=6); tinta[g]=False
    im=Image.new('L',(W,H),0); D=ImageDraw.Draw(im); k=11
    D.line(par+[par[0]],fill=255,width=k)
    for i in (1,2): D.line([(x+l*i/3,y),(x+l*i/3,y+a)],fill=255,width=k-2)
    D.line([(x,y+a*.5),(x+l,y+a*.5)],fill=255,width=k-2)
    D.line([(x,y+a),(x+l/3,y+a*.5)],fill=255,width=k-3); D.line([(x+l,y+a),(x+2*l/3,y+a*.5)],fill=255,width=k-3)
    tinta[np.array(im)>0]=True
    jan=poly([(x+l/3+12,y+12),(x+2*l/3-10,y+12),(x+2*l/3-10,y+a*.5-10),(x+l/3+12,y+a*.5-10)]); tinta[jan]=True
    mt=poly(tel); massa(mt,Y+np.abs(X-(x+l/2))*.0+n2,15,np.full((H,W),.62),6,5)
for a in [(20,800,170,190,150),(975,790,180,200,165),(190,860,130,130,100),(850,865,125,130,96)]: casa(*a)
# pinheiros
def pinheiro(x,base,alt,l):
    ps=[]
    for i in range(6):
        t=i/6; y0=base-alt+t*alt*.86; w=l*(.22+.78*(i+1)/6)
        ps.append([(x,y0-14),(x+w*.55,y0+alt*.13),(x+w,y0+alt*.235),(x+w*.45,y0+alt*.2),(x,y0+alt*.24),(x-w*.45,y0+alt*.2),(x-w,y0+alt*.235),(x-w*.55,y0+alt*.13)])
    m=poly(*ps); massa(m,Y-np.abs(X-x)*.75+n2*1.4,20,np.where(X>x,.90,.62),6,8)
for a in [(95,1130,560,120),(1080,1130,590,125),(235,1190,430,100),(945,1190,410,96)]: pinheiro(*a)
# lobo de frente
c=W/2
half=[(c,392),(c+42,372),(c+78,352),(c+112,300),(c+150,216),(c+186,140),(c+206,236),(c+214,330),(c+206,402),
 (c+250,440),(c+228,462),(c+286,520),(c+246,532),(c+312,606),(c+262,608),(c+330,700),(c+276,694),(c+344,800),(c+300,796),(c+392,930),(c+350,925),(c+452,1090),(c+500,1240),(c,1240)]
lobo=poly(half+[(W-x,y) for x,y in half[::-1]])
lobo=nd.gaussian_filter(lobo.astype(float)*1.0,2.2)>.5
ax=np.abs(X-c)
# direcao do pelo: abre do focinho para fora e para baixo
fase=np.where(Y<640, (ax*1.0-(Y-640)*.28), ax*.92-(Y-640)*.40)+n1*1.5+n2*2
sombra=np.clip(.46+ax/760+np.clip((Y-760)/900,0,.4),0,.86)
massa(lobo,fase,21,sombra,9,13)
def preto(*p): tinta[poly(*p)]=True
def branco(*p): tinta[poly(*p)]=False
def dois(f,p): f(p,esp(p))
dois(preto,[(c+126,322),(c+172,196),(c+188,300),(c+184,372),(c+150,366)])           # orelhas
dois(branco,[(c+146,318),(c+170,240),(c+174,330),(c+158,352)])
# mascara clara
dois(branco,[(c+6,470),(c+36,420),(c+92,404),(c+150,430),(c+118,446),(c+62,470),(c+54,560),(c+70,640),(c+10,640)])
dois(branco,[(c+60,600),(c+130,570),(c+196,560),(c+160,604),(c+206,618),(c+150,650),(c+186,676),(c+120,700),(c+66,690)])
# olhos
dois(preto,[(c+44,520),(c+82,478),(c+158,456),(c+140,508),(c+96,532)])
dois(branco,[(c+70,512),(c+96,488),(c+136,474),(c+124,502),(c+98,518)])
dois(preto,[(c+92,516),(c+92,488),(c+110,482),(c+112,512)])
# sulcos do cenho
for i in range(5):
    y=392+i*22; dois(preto,[(c+6+i*2,y),(c+26+i*5,y-26),(c+30+i*5,y-16),(c+10+i*2,y+9)])
# focinho
preto([(c-56,640),(c-34,622),(c+34,622),(c+56,640),(c+44,676),(c+14,704),(c-14,704),(c-44,676)])
dois(branco,[(c+14,648),(c+34,640),(c+36,654),(c+20,664)])
preto([(c-5,700),(c+5,700),(c+5,738),(c-5,738)])
boca=[(c,730),(c+56,752),(c+124,716),(c+140,724),(c+112,790),(c+66,842),(c,858)]
preto(boca+esp(boca)[::-1])
for x,l,h in [(30,17,40),(62,21,66),(96,15,34)]:
    dois(branco,[(c+x-l*.6,746-(0 if x<90 else 8)),(c+x+l*.7,742-(0 if x<90 else 10)),(c+x,746+h)])
for x,h in [(20,26),(48,38)]: dois(branco,[(c+x-10,842-x*.25),(c+x+10,838-x*.3),(c+x,836-h)])
lingua=[(c,800),(c+20,806),(c+22,838),(c,850)]; 
# bigodes
for i in range(3): dois(preto,[(c+74,668+i*18),(c+190,650+i*34),(c+76,674+i*18)])
if VAR=='loboAlfa':
    co=[(c-122,330),(c-150,176),(c-84,244),(c-62,140),(c-22,232),(c,118),(c+22,232),(c+62,140),(c+84,244),(c+150,176),(c+122,330),(c+60,346),(c,350),(c-60,346)]
    m=poly(co); massa(m,X+n2,20,np.where(Y>296,.62,.22),9,10)
    for x,y in ((c-150,176),(c-62,140),(c,118),(c+62,140),(c+150,176)):
        g=np.hypot(X-x,Y-y); tinta[g<24]=False; tinta[g<17]=True; tinta[g<8]=False
if VAR=='loboVidente':
    e=((X-c)/76)**2+(np.abs(Y-372)/44)**1.25<1; tinta[nd.binary_dilation(e,iterations=12)]=True; tinta[e]=False
    g=np.hypot(X-c,Y-372); tinta[g<35]=True; tinta[(g<28)&(g>20)]=False; tinta[np.hypot(X-c-8,Y-364)<6]=False
    for k in range(-4,5):
        t=np.radians(-90+k*17); u=(np.cos(t),np.sin(t)); q=(-u[1],u[0]); r0,r1=64,112
        preto([(c+u[0]*r0+q[0]*7,372+u[1]*r0+q[1]*7),(c+u[0]*r1,372+u[1]*r1),(c+u[0]*r0-q[0]*7,372+u[1]*r0-q[1]*7)])
if VAR!='capa': # carta: só a cabeça, com o pescoço rasgado, dentro do mesmo sol das outras
    m=lobo&(Y<985-ax*.62+26*np.abs(((ax/62)%1)-.5)*2)&(ax<300+18*np.abs(((Y/54)%1)-.5)*2)
    borda=m&(nd.distance_transform_edt(m)<11)
    if VAR=='loboBranco': tinta[m]=~tinta[m]
    if VAR!='loboVidente': tinta[borda]=True
    else:
        tinta[borda&(np.hypot(X-c,Y-372)>95)]=True; m|=nd.binary_dilation(((X-c)/76)**2+(np.abs(Y-372)/44)**1.25<1,iterations=12)
        for k in range(-4,5):
            t=np.radians(-90+k*17); u=(np.cos(t),np.sin(t)); q=(-u[1],u[0]); m|=poly([(c+u[0]*62+q[0]*8,372+u[1]*62+q[1]*8),(c+u[0]*114,372+u[1]*114),(c+u[0]*62-q[0]*8,372+u[1]*62-q[1]*8)])
    if VAR=='loboAlfa': m|=nd.binary_dilation(poly(co),iterations=2)|sum(np.hypot(X-x,Y-y)<19 for x,y in ((c-150,176),(c-62,140),(c,118),(c+62,140),(c+150,176))).astype(bool)
    from personagens import G,imprimir
    g=G(7)
    f=lambda z: nd.affine_transform(z.astype(np.float32),np.diag([1.25,1.25]),np.array([100,c-1.25*c]),output_shape=(840,1170),order=1)>.5
    g.m,g.t=f(m),f(tinta&m); imprimir(g,VAR); sys.exit()
# moldura
b=16; tinta[:b]=tinta[-b:]=True; tinta[:,:b]=tinta[:,-b:]=True
tinta[b:b+10,b:-b]=False; tinta[-b-10:-b,b:-b]=False; tinta[b:-b,b:b+10]=False; tinta[b:-b,-b-10:-b]=False
# impressao: borda irregular e falhas de tinta
g=nd.gaussian_filter(tinta.astype(np.float32),1.7)+ruido(1.6,.055)+ruido(14,.03)
falha=ruido(2.2,1)>2.75
out=(g>.5)&~falha
from saida import gravar
gravar(out,f'../jogo/arte/{VAR}.png')
