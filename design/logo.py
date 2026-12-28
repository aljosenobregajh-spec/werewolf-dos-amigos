"""Logo e ícones do aplicativo: poucos cortes e grossos, para ler bem no tamanho de um ícone. Uso: python3 logo.py"""
from PIL import Image, ImageDraw
import numpy as np, scipy.ndimage as nd
T=2048; c=T/2; TINTA=(24,19,16); PAPEL=(217,211,195); SANGUE=(184,38,15)
rs=np.random.RandomState(4)
def mascara(ps):
    im=Image.new('L',(T,T)); d=ImageDraw.Draw(im)
    for p in ps: d.polygon([tuple(q) for q in p],fill=255)
    return np.array(im)>0
esp=lambda p:[(2*c-x,y) for x,y in p]
dois=lambda *ps: mascara([q for p in ps for q in (p,esp(p))])
Y,X=np.mgrid[:T,:T]; R=np.hypot(X-c,Y-c)
raios=[]
for k in range(24):
    a=2*np.pi*k/24; r1=1016 if k%2==0 else 960; w=.1
    raios.append([(c+np.sin(a-w)*820,c-np.cos(a-w)*820),(c+np.sin(a)*r1,c-np.cos(a)*r1),(c+np.sin(a+w)*820,c-np.cos(a+w)*820)])
cy=40 # o lobo desce um pouco: as orelhas pesam
P=lambda l:[(c+x*1.42,c+cy+y*1.42) for x,y in l]
cabeca=dois(P([(0,-190),(70,-215),(128,-300),(214,-520),(268,-330),(276,-190),(330,-120),(300,-96),(380,20),(326,28),(396,160),(330,158),(368,284),(292,268),(300,372),(214,340),(196,436),(110,420),(0,520)]))
orelha=dois(P([(168,-292),(212,-420),(236,-300),(226,-226)]))
olho=dois(P([(64,-10),(120,-72),(244,-108),(214,-26),(128,14)])); pupila=dois(P([(146,-14),(150,-78),(182,-84),(180,-26)]))
face=dois(P([(20,70),(66,44),(150,58),(262,30),(204,104),(258,120),(180,170),(214,214),(122,206),(70,150),(56,120)]))
testa=dois(P([(10,-40),(44,-110),(62,-116),(30,-34)]),P([(14,-100),(52,-172),(72,-176),(36,-98)]))
focinho=dois(P([(0,150),(62,150),(74,182),(28,232),(0,238)]))
boca=dois(P([(0,262),(74,284),(168,236),(150,318),(84,392),(0,418)]))
dentes=dois(P([(22,268),(58,282),(42,330)]),P([(74,284),(126,262),(108,350)]),P([(16,410),(52,398),(36,352)]))
pelo=dois(*[P(l) for l in ([(286,66),(352,120),(300,104)],[(276,196),(336,240),(282,228)],[(226,280),(262,336),(212,306)],[(250,-170),(284,-96),(240,-130)])])
base=np.zeros((T,T,3),np.uint8); base[:]=TINTA
def tinge(m,cor): base[m]=cor
tinge(mascara(raios),PAPEL); tinge(R<856,TINTA); tinge(R<832,PAPEL); tinge(R<800,SANGUE)
tinge(cabeca,TINTA)
for m in (orelha,face,testa,pelo): tinge(m,SANGUE)
tinge(olho,PAPEL); tinge(pupila,TINTA); tinge(focinho,TINTA); tinge(boca,PAPEL)
tinge(boca&~nd.binary_erosion(boca,iterations=9),TINTA); tinge(boca&~dentes&nd.binary_erosion(boca,iterations=9),TINTA)
# borda de goiva: desloca de leve cada contorno
dx,dy=(nd.gaussian_filter(rs.randn(T,T),22)*22*9 for _ in range(2))
base=np.stack([nd.map_coordinates(base[...,i],[Y+dy,X+dx],order=0,mode='nearest') for i in range(3)],-1)
im=Image.fromarray(base)
def salvar(n,nome,cores=48): im.resize((n,n),Image.LANCZOS).quantize(cores).save(f'../jogo/icones/{nome}.png',optimize=True)
for n in (192,512): salvar(n,f'icone-{n}')
salvar(180,'icone-apple'); salvar(48,'favicon'); im.resize((1024,1024),Image.LANCZOS).quantize(48).save('logo.png',optimize=True)
