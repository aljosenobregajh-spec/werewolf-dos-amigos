# Uma xilogravura por personagem: mesmo fundo e mesmo peso, para ninguém adivinhar o papel de longe.
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from saida import gravar
W,H=1170,840; Y,X=np.mgrid[0:H,0:W].astype(np.float32); c,cy=W/2,420
class G:
    def __init__(s,sem):
        s.fig=None; s.m=np.zeros((H,W),bool); s.rs=np.random.RandomState(sem); s.n1=s.r(28,9); s.n2=s.r(6,2.2); s.n3=s.r(60,24)
        d=np.hypot(X-c,Y-cy); ang=np.arctan2(Y-cy,X-c); R=322; nr=30
        s.t=np.abs((((Y+s.n1*1.5+s.n3*.4)/17)%1)-.5)*2<np.clip(.78-(Y/H)*.3,.1,1)
        ra=np.abs(((ang/(2*np.pi)*nr)%1)-.5)*2; alt=np.where(np.floor(ang/(2*np.pi)*nr)%2==0,190,110)
        z=(d<R+20+alt)&(ra<np.clip(1-(d-R-10)/(alt+10),0,1)*.86); s.t[nd.binary_dilation(z,iterations=6)]=True; s.t[z]=False
        s.t[d<R+26]=True; s.t[d<R+13]=False; s.t[(d<R+3)&(d>R-6)]=True
        l=d<R-6; s.t[l]=(np.abs((((d+s.n1)/18)%1)-.5)*2<np.clip((d/R-.9)*3,0,.3))[l]
        s.fundo=s.t; s.t=np.zeros((H,W),bool)   # a figura é gravada à parte e depois posta dentro do sol
    def r(s,a,b):
        n=nd.gaussian_filter(s.rs.randn(H,W).astype(np.float32),a); return n/n.std()*b
    def massa(s,m,fase,passo=17,esc=.45,cont=8,halo=9):
        s.m|=m
        if halo: s.t[nd.binary_dilation(m,iterations=halo)]=False
        l=np.abs((((fase+s.n2)/passo)%1)-.5)*2<esc; s.t[m]=(l|(nd.distance_transform_edt(m)<cont))[m]
    def preto(s,m,h=0):
        s.m|=m
        if h: s.t[nd.binary_dilation(m,iterations=h)]=False
        s.t[m]=True
    def branco(s,m): s.t[m]=False
def po(*p): m=Image.new('L',(W,H)); ImageDraw.Draw(m).polygon([tuple(q) for q in p],fill=255); return np.array(m)>0
def li(p,w): 
    m=Image.new('L',(W,H)); d=ImageDraw.Draw(m); d.line([tuple(q) for q in p],fill=255,width=w,joint='curve')
    for x,y in p: d.ellipse([x-w/2,y-w/2,x+w/2,y+w/2],fill=255)
    return np.array(m)>0
def el(x,y,a,b=None): b=b or a; return ((X-x)/a)**2+((Y-y)/b)**2<1
def arco(p0,p1,p2,n=20): return [((1-t)**2*p0[0]+2*t*(1-t)*p1[0]+t*t*p2[0],(1-t)**2*p0[1]+2*t*(1-t)*p1[1]+t*t*p2[1]) for t in np.linspace(0,1,n)]
def aldeao(g):
    for i,k in enumerate((-4,4,-3,3,-2,2,-1,1,0)):
        tx,ty=c+k*56,170+abs(k)*24; p=arco((c+k*10,470),(c+k*20,330),(tx,ty)); g.preto(li(p,10),6)
        for j in range(6):
            x,y=p[-1-j*2]; 
            for l in (-1,1): 
                e=nd.rotate; a=np.radians(k*9+l*28); u=(X-x-l*13)*np.cos(a)+(Y-y)*np.sin(a); v=-(X-x-l*13)*np.sin(a)+(Y-y)*np.cos(a); q=(u/10)**2+(v/24)**2<1
                g.preto(nd.binary_dilation(q,iterations=5),4); g.branco(q)
    for k in range(-5,6): g.preto(li([(c+k*9,470),(c+k*30,690)],13),4)
    g.massa(po((c-74,440),(c+74,440),(c+66,512),(c-66,512)),Y+X*.5,18,.5)
def olho(g,x,y,a,b):
    m=(np.abs(X-x)/a)**1.6+(np.abs(Y-y)/b)**1.25<1; g.preto(nd.binary_dilation(m,iterations=16),8); g.branco(m)
    d=np.hypot(X-x,Y-y); an=np.arctan2(Y-y,X-x); r=b*.86; i=d<r; g.t[i]=True
    g.t[(d<r*.9)&(d>r*.45)&(np.abs(((an/(2*np.pi)*26)%1)-.5)*2>.42)]=False; g.branco(el(x+r*.18,y-r*.2,r*.13))
def raiosc(g,x,y,r0,r1,n,a0,a1,w):
    for k in range(n):
        t=np.radians(a0+(a1-a0)*k/(n-1)); u,v=np.cos(t),np.sin(t); L=r1 if k%2==0 else (r0+r1)/2
        g.preto(po((x+u*r0-v*w,y+v*r0+u*w),(x+u*L,y+v*L),(x+u*r0+v*w,y+v*r0-u*w)),5)
def vidente(g):
    olho(g,c,430,262,118); raiosc(g,c,470,205,315,11,-150,-30,13)
    for k in range(-3,4): g.preto(po((c+k*62-9,566-abs(k)*14),(c+k*62+9,566-abs(k)*14),(c+k*66,650-abs(k)*24)),5)
def videnteAura(g):
    g.massa(po((c-26,560),(c+26,560),(c+36,740),(c-36,740)),Y,18,.55); g.massa(el(c,370,212,224),np.arctan2(Y-370,X-c)*110,17,.5); g.branco(el(c,370,160,172))
    m=el(c,370,150,162); g.preto(m); g.branco(m&(X<c))
    g.preto(el(c-60,340,24,13)); g.branco(el(c+60,340,24,13)); g.preto(li(arco((c-60,430),(c-30,462),(c,460)),9)); g.branco(li(arco((c,460),(c+30,462),(c+60,430)),9))
    g.preto(li(arco((c-90,308),(c-60,290),(c-34,310)),8)); g.branco(li(arco((c+34,310),(c+60,290),(c+90,308)),8))
def medico(g):
    g.massa(li([(c+60,470),(c+215,165)],46),X*.5+Y,18,.4); g.massa(el(c+222,152,46),Y,16,.5)
    for a,b in ((-150,190),(-70,140),(-215,275)):
        p=arco((c-40,440),(c+a*.4,330),(c+a,b)); g.preto(li(p,9),5)
        for j in range(4,20,3):
            x,y=p[j]
            for l in (-1,1): m=po((x,y),(x+l*22-8,y-30),(x+l*50,y-26),(x+l*30,y-2)); g.massa(m,X+Y,12,.35,5,5)
    m=po((c-210,420),(c+210,420),(c+176,600),(c+90,664),(c-90,664),(c-176,600)); g.massa(m,Y+np.abs(X-c)*.12,18,np.clip(.35+(X-c)/520,.12,.85))
    g.massa(po((c-236,400),(c+236,400),(c+226,452),(c-226,452)),X,20,.4); g.massa(po((c-60,660),(c+60,660),(c+130,726),(c-130,726)),Y,15,.6)
    g.preto(po((c-16,500),(c+16,500),(c+16,534),(c+50,534),(c+50,564),(c+16,564),(c+16,600),(c-16,600),(c-16,564),(c-50,564),(c-50,534),(c-16,534)),8)
def bruxa(g):
    for x,h in ((-90,170),(0,110),(95,190)):
        p=[(c+x+np.sin(k/2.1+x)*26,360-(360-h)*k/12) for k in range(13)]; g.preto(li(p,30),6); g.branco(li(p,12))
    m=el(c,500,226,176)&(Y>370); 
    for l in (-1,1): g.preto(po((c+l*120,630),(c+l*160,610),(c+l*190,722),(c+l*160,722)),7)
    g.massa(m,Y-((X-c)/200)**2*46,19,np.clip(.62+(X-c)/500,.3,.92)); g.massa(el(c,376,236,34),X,20,.35)
    g.preto(el(c,374,200,20)); 
    for x,y,r in ((-110,366,26),(-20,352,34),(80,364,24),(136,372,15)): g.preto(el(c+x,y,r+6)); g.branco(el(c+x,y,r)); g.preto(el(c+x-r*.3,y-r*.3,r*.2))
    for x in (-110,-55,0,55,110): h=70 if x%2 else 92; m=po((c+x-28,735),(c+x-14,735-h*.6),(c+x,735-h),(c+x+16,735-h*.5),(c+x+28,735)); g.preto(m,5); g.branco(po((c+x-10,735),(c+x,735-h*.5),(c+x+10,735)))
def cacador(g):
    g.massa(po((c-30,250),(c+30,250),(c+34,560),(c+52,730),(c-52,730),(c-34,560)),X*.2+Y,18,.4)
    p=arco((c-282,392),(c,130),(c+282,392),40); g.preto(li(p,44),8); g.branco(li(p[2:-2],14))
    g.preto(li([(c-282,392),(c,476),(c+282,392)],9),5); g.preto(li([(c,476),(c,110)],15),5); g.preto(po((c,66),(c+34,140),(c-34,140)),7)
    for l in (-1,1): g.preto(po((c,440),(c+l*28,470),(c+l*28,520),(c,490)),4)
    g.preto(el(c,590,17),6); g.preto(li(arco((c+20,590),(c+86,610),(c+70,676)),13),5)
def prefeito(g):
    g.massa(po((c-28,330),(c+28,330),(c+28,730),(c-28,730)),Y,18,.42)
    for x,y,r in ((0,140,86),(-96,236,86),(96,236,86)): g.massa(el(c+x,y,r),np.hypot(X-c-x,Y-y),16,.45)
    for x,y in ((0,140),(-96,236),(96,236)): g.preto(el(c+x,y,46)); g.branco(el(c+x,y,38)); d=np.hypot(X-c,Y-cy); 
    g.massa(po((c-52,318),(c+52,318),(c+52,366),(c-52,366)),X,16,.5)
    g.massa(po((c+22,560),(c+170,560),(c+170,620),(c+120,620),(c+120,650),(c+170,650),(c+170,716),(c+22,716)),X+Y,18,.45); g.preto(po((c+66,592),(c+96,592),(c+96,684),(c+66,684)))
def medium(g):
    g.massa(po((c-40,120),(c+40,120),(c+40,250),(c-40,250)),Y,60,.12); g.preto(po((c,20),(c+30,72),(c+16,108),(c-16,108),(c-30,72)),6); g.branco(po((c,60),(c+10,86),(c,100),(c-10,86)))
    m=el(c,400,206,180)|po((c-120,520),(c+120,520),(c+104,672),(c-104,672)); g.massa(m,np.abs(X-c)+(Y-400)*.35,19,np.clip(np.abs(X-c)/300-.12,0,.7))
    for l in (-1,1): g.preto(po((c+l*34,410),(c+l*76,370),(c+l*146,384),(c+l*150,446),(c+l*96,482),(c+l*44,462))); g.branco(el(c+l*96,430,10)); g.preto(li([(c+l*150,520),(c+l*120,570)],10))
    g.preto(po((c,470),(c+28,536),(c+6,526),(c-6,526),(c-28,536)))
    g.preto(po((c-96,592),(c+96,592),(c+92,604),(c-92,604))); 
    for k in range(-4,5): g.preto(li([(c+k*21,566),(c+k*20,644)],8))
def pistoleiro(g):
    g.massa(po((c-300,300),(c+110,300),(c+110,362),(c-300,362)),Y,16,.5); g.preto(po((c-322,286),(c-286,286),(c-286,376),(c-322,376)),6)
    m=po((c-190,362),(c+100,340),(c+190,350),(c+262,440),(c+300,590),(c+286,640),(c+212,640),(c+196,580),(c+150,480),(c+60,424),(c-190,404)); g.massa(m,X*.7+Y,19,.45)
    g.massa(el(c+252,640,56,40),X,16,.55); g.massa(el(c+64,350,58),np.arctan2(Y-350,X-c-64)*60,17,.45); g.preto(el(c+64,350,18),5)
    g.preto(li(arco((c+100,310),(c+150,240),(c+90,206)),24),6); g.preto(li(arco((c+20,430),(c+40,520),(c+130,490)),13),6); g.preto(li(arco((c+72,430),(c+64,470),(c+84,488)),11),5)
    raiosc(g,c-330,331,20,120,7,120,240,11)
def bobo(g):
    for l in (-1,1):
        p=po(*(arco((c+l*10,240),(c+l*190,120),(c+l*290,330))+arco((c+l*290,330),(c+l*190,280),(c+l*120,420))+[(c+l*10,420)])); g.massa(p,X+Y*l,24,.5 if l<0 else .85); 
    g.massa(po(*(arco((c-90,410),(c-70,200),(c,90))+arco((c,90),(c+70,200),(c+90,410)))),Y,20,.35)
    m=el(c,480,128,150); g.massa(m,Y,50,.0); g.massa(po((c-140,384),(c+140,384),(c+134,430),(c-134,430)),X,22,.5)
    for l in (-1,1): g.preto(el(c+l*52,480,22,13)); g.preto(li(arco((c+l*26,452),(c+l*52,436),(c+l*84,456)),8)); g.preto(el(c+l*84,530,13,9))
    g.preto(li(arco((c+4,480),(c+30,530),(c-6,530)),8)); m=po(*(arco((c-76,546),(c,570),(c+76,546))+arco((c+76,546),(c,650),(c-76,546)))); g.preto(m); g.branco(po((c-50,560),(c+50,560),(c+38,574),(c-38,574)))
    for k in range(-4,5): g.massa(po((c+k*46-30,634-abs(k)*5),(c+k*46+30,634-abs(k)*5),(c+k*56,736-abs(k)*14)),Y,16,.3 if k%2 else .8,7,5)
    for x,y in ((-294,342),(294,342),(0,82)): g.preto(el(c+x,y,31),6); g.branco(el(c+x-6,y-8,10,7)); g.branco(po((c+x-3,y+6),(c+x+3,y+6),(c+x+3,y+26),(c+x-3,y+26)))
def assassino(g):
    g.massa(po((c,770),(c-58,640),(c-52,330),(c+52,330),(c+58,640)),Y*.8+np.abs(X-c),19,np.where(X>c,.75,.12)); g.preto(li([(c,340),(c,740)],8))
    g.massa(po(*(arco((c-200,268),(c,360),(c+200,268))+arco((c+200,330),(c,400),(c-200,330)))),X,20,.45)
    for l in (-1,1): g.preto(el(c+l*204,300,34),6); g.branco(el(c+l*204,300,12))
    g.massa(po((c-34,130),(c+34,130),(c+42,300),(c-42,300)),Y+(X-c)*.6,26,.55); g.massa(el(c,104,54,46),X,17,.5)
    for x,y,k in ((-150,520,1),(150,600,1.15),(-130,680,.8),(140,470,.75)): g.preto(el(c+x,y,24*k)|po((c+x,y-66*k),(c+x+21*k,y-10*k),(c+x-21*k,y-10*k)),6); g.branco(el(c+x-8*k,y+4*k,5*k,9*k))
F=dict(aldeao=aldeao,vidente=vidente,videnteAura=videnteAura,medico=medico,bruxa=bruxa,cacador=cacador,prefeito=prefeito,medium=medium,pistoleiro=pistoleiro,bobo=bobo,assassino=assassino)
DENTRO=284   # raio máximo da figura; o sol tem 322
def encaixar(g,k):
    """Centra a figura e a escala para caber inteira no sol, sem tocar a borda."""
    ys,xs=np.nonzero(g.m)
    a=np.linspace(0,2*np.pi,240,endpoint=False); p=np.stack([xs,ys],1).astype(float)
    p=np.unique(p[[int(np.argmax(p@np.array([np.cos(t),np.sin(t)]))) for t in a]],axis=0)
    o=p.mean(0)
    for i in range(1,3000): o+=(p[np.argmax(((p-o)**2).sum(1))]-o)/(i+1)
    raio=np.sqrt(((p-o)**2).sum(1).max()); e=min(DENTRO/raio,1.3)
    M=np.diag([1/e,1/e]); des=np.array([o[1],o[0]])-M@np.array([cy,c])
    f=lambda z: nd.affine_transform(z.astype(np.float32),M,des,order=1)>.5
    m,t=f(g.m),f(g.t); out=g.fundo.copy(); out[nd.binary_dilation(m,iterations=7)]=False; out[m]=t[m]
    d=np.hypot(X-c,Y-cy)[m].max(); assert d<=DENTRO+2,(k,d)
    print(f'{k}: escala {e:.2f}, raio {d:.0f} de 322'); return out
def imprimir(g,k):
    b=16; t=encaixar(g,k); t[:b]=t[-b:]=True; t[:,:b]=t[:,-b:]=True
    t[b:b+10,b:-b]=False; t[-b-10:-b,b:-b]=False; t[b:-b,b:b+10]=False; t[b:-b,-b-10:-b]=False
    o=(nd.gaussian_filter(t.astype(np.float32),1.6)+g.r(1.6,.05)+g.r(14,.03)>.5)&~(g.r(2.2,1)>2.8); gravar(o,f'../jogo/arte/{k}.png')
if __name__=='__main__':
    for i,(k,f) in enumerate(F.items()):
        if len(sys.argv)>1 and k not in sys.argv[1:]: continue
        g=G(i+11); f(g); imprimir(g,k)
