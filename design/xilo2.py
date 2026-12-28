# Xilogravura procedural: massas em 1 bit, com sulcos que seguem a forma
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
W,H=1170,560
rs=np.random.RandomState(7)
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
rs=np.random.RandomState(3)

tinta=np.zeros((H,W),bool)
cx,cy,R=W/2,262,150
d=np.hypot(X-cx,Y-cy)
tinta=linhas(Y+n1*1.2+n3*.3,17,np.clip(.72-(Y/H)*.55,.1,1))
ang=np.arctan2(Y-cy,X-cx); nr=32
raio=np.abs(((ang/(2*np.pi)*nr)%1)-.5)*2
alt=np.where((np.floor(ang/(2*np.pi)*nr)%2)==0,190,110)
zona=(d<R+20+alt)&(raio<np.clip(1-(d-R-10)/(alt+10),0,1)*.86)
b0=nd.binary_dilation(zona,iterations=6); tinta[b0]=True; tinta[zona]=False
tinta[d<R+18]=True; tinta[d<R+8]=False
def el(x,y,a,b): return ((X-x)/a)**2+((Y-y)/b)**2<1
for sx in (-1,1):
    tinta[el(cx+sx*54,232,26,13)]=True; tinta[el(cx+sx*54,232,17,7)]=False; tinta[el(cx+sx*54,232,8,8)]=True
    k=np.hypot(X-(cx+sx*50),Y-246); tinta[(np.abs(k-46)<5)&(Y<222)]=True
    tinta[linhas(d+n1*.4,13,np.clip((d/R-.78)*2.2,0,.5))&(d<R)&((X-cx)*sx>0)]=True
tinta[(np.abs((X-cx)-(Y-240)*.10)<4)&(Y>225)&(Y<290)&(d<R)]=True
tinta[(np.abs(np.hypot(X-cx,Y-290)-46)<5)&(Y>308)]=True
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
def pinheiro(x,base,alt,l):
    ps=[]
    for i in range(6):
        t=i/6; y0=base-alt+t*alt*.86; w=l*(.22+.78*(i+1)/6)
        ps.append([(x,y0-14),(x+w*.55,y0+alt*.13),(x+w,y0+alt*.235),(x+w*.45,y0+alt*.2),(x,y0+alt*.24),(x-w*.45,y0+alt*.2),(x-w,y0+alt*.235),(x-w*.55,y0+alt*.13)])
    m=poly(*ps); massa(m,Y-np.abs(X-x)*.75+n2*1.4,20,np.where(X>x,.90,.62),6,8)

def torre(x,y,l,a,t):
    m=poly([(x,y),(x+l,y),(x+l,y+a),(x,y+a)]); massa(m,Y+n2,20,np.where(X>x+l*.55,.72,.18),7,7)
    m=poly([(x-14,y+4),(x+l/2,y-t),(x+l+14,y+4)]); massa(m,Y+np.abs(X-(x+l/2))*1.2+n2,14,np.full((H,W),.7),7,6)
    j=el(x+l/2,y+46,12,22); tinta[nd.binary_dilation(j,iterations=6)]=False; tinta[j]=True
torre(cx+190,250,88,290,170)
for a in [(40,350,150,170,110),(930,350,160,170,120),(300,340,150,180,120),(500,390,150,150,105),(180,385,150,150,110),(845,392,140,140,105),(405,400,130,130,95),(640,405,130,130,92)]: casa(*a)
for a in [(28,540,230,60),(1142,540,240,60)]: pinheiro(*a)
m=Y>505+np.abs(X-cx)*.02+n1*.5; massa(m,Y*1.0+np.abs(X-cx)*.12+n1,15,np.full((H,W),.5),6,5)
# moldura
b=16; tinta[:b]=tinta[-b:]=True; tinta[:,:b]=tinta[:,-b:]=True
tinta[b:b+10,b:-b]=False; tinta[-b-10:-b,b:-b]=False; tinta[b:-b,b:b+10]=False; tinta[b:-b,-b-10:-b]=False
# impressao: borda irregular e falhas de tinta
g=nd.gaussian_filter(tinta.astype(np.float32),1.7)+ruido(1.6,.055)+ruido(14,.03)
falha=ruido(2.2,1)>2.75
out=(g>.5)&~falha
a=np.zeros((H,W,4),np.uint8); a[...,:3]=(24,19,16); a[...,3]=out*255
Image.fromarray(a).resize((W*2//3*1,H*2//3*1),Image.LANCZOS).save('arte/vila.png',optimize=True)
bg=Image.new('RGBA',(W,H),(214,208,192,255)); bg.alpha_composite(Image.fromarray(a)); bg.convert('RGB').resize((780,373),Image.LANCZOS).save('arte/vila_prev.png')
