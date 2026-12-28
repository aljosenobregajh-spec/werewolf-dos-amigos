# Segunda leva: 43 gravuras. Usa as mesmas ferramentas de personagens.py.
import sys, numpy as np
from personagens import G,cy,po,li,el,arco,olho,raiosc,X,Y,c,imprimir
sin,cos,pi=np.sin,np.cos,np.pi
def esp(p): return [(2*c-x,y) for x,y in p]
def sim(p): return po(*p,*esp(p)[::-1])           # polígono simétrico: meia forma do topo à base
def R(*p): return [(c+x,y) for x,y in p]
def rad(x,y): return np.hypot(X-x,Y-y)
def ang(x,y,k=90): return np.arctan2(Y-y,X-x)*k
def dois(g,m,h=5):                                 # desenha a forma e o espelho
    for q in (m,m[:,::-1]): g.preto(q,h)
def doisb(g,m): g.branco(m); g.branco(m[:,::-1])
def cabeca(g,y=0,esc=None,s=1.):                   # cabeça de lobo de frente, comum aos lobos
    T=lambda p:[(c+x*s,420+(v-420+y)*s) for x,v in p]
    m=sim(T([(0,250),(50,236),(96,120),(142,96),(150,250),(184,330),(156,350),(196,430),(150,440),(166,512),(112,520),(70,600),(0,650)]))
    g.massa(m,np.abs(X-c)*.9-Y*.35,19,np.clip(.42+np.abs(X-c)/420,.1,.86) if esc is None else esc)
    f=lambda *p: dois(g,po(*T(p)),0); w=lambda *p: doisb(g,po(*T(p)))
    f((100,210),(130,136),(134,250),(112,262)); w((8,330),(60,312),(128,330),(70,372),(52,440),(8,440))
    w((40,470),(130,440),(108,500),(60,560),(30,548)); f((32,392),(66,352),(124,336),(104,384),(66,398)); w((58,382),(80,358),(108,348),(94,378))
    f((0,470),(44,470),(34,502),(8,520),(0,520)); f((0,520),(4,520),(4,552),(60,530),(66,540),(36,600),(0,612)); w((14,556),(30,550),(22,582)); w((40,545),(54,539),(46,566))
def pegada(g,x,y,s,h=6):
    m=el(x,y+18*s,44*s,36*s)
    for dx,dy in ((-52,-22),(-20,-52),(20,-52),(52,-22)): m|=el(x+dx*s,y+dy*s,17*s,24*s)
    g.preto(m,h); return m
def rosto(g,y=420,a=120,b=150,olhos=True):
    g.massa(el(c,y,a,b),Y,60,.0)
    if olhos: dois(g,el(c+a*.42,y-12,a*.17,a*.1),0); dois(g,li(arco((c+a*.2,y-44),(c+a*.42,y-60),(c+a*.68,y-40)),8),0)
    g.preto(li(arco((c+2,y-6),(c+a*.24,y+42),(c-6,y+42)),8))
def cupido(g):
    m=sim(arco((c,300),(c+70,190),(c+166,232))+arco((c+166,232),(c+250,360),(c,640))); g.massa(m,ang(c,420)+rad(c,420)*.5,18,np.clip(.4+(X-c)/420,.12,.88))
    q=(np.abs((Y-420)+(X-c)*.45)<13)&(np.abs(X-c)<280); g.preto(q,8); g.preto(po((c-292,551),(c-216,474),(c-196,520)),6)
    for k in range(3): g.preto(li([(c+200+k*28,330-k*13),(c+214+k*28,282-k*13)],11),4); g.preto(li([(c+200+k*28,330-k*13),(c+244+k*28,352-k*13)],11),4)
def escudo(g,s=1,dy=0,esc=None):
    m=sim([(c,180*s+dy),(c+100*s,200*s+dy),(c+190*s,180*s+dy),(c+186*s,420*s+dy),(c+110*s,580*s+dy),(c,670*s+dy)])
    g.massa(m,Y+np.abs(X-c)*.3,19,np.clip(.5+(X-c)/500,.2,.88) if esc is None else esc,14,10); return m
def guardaCostas(g):
    for l in (-1,1): g.preto(li([(c-l*250,680),(c+l*230,170)],22),7); g.massa(po((c+l*196,250),(c+l*170,120),(c+l*286,110),(c+l*300,220),(c+l*236,206)),X+Y,14,.4)
    m=escudo(g); g.branco(po((c-24,250),(c+24,250),(c+24,600),(c-24,600))&m); g.branco((np.abs(Y-390)<24)&(np.abs(X-c)<160)); g.preto(el(c,390,52)); g.branco(el(c,390,30)); g.preto(el(c,390,14))
def carcereiro(g):
    m=sim(arco((c,150),(c+190,160),(c+190,350))+[(c+190,690),(c,690)]); g.massa(m,Y,56,.12,16); n=sim(arco((c,205),(c+134,210),(c+134,350))+[(c+134,630),(c,630)]); g.preto(n)
    for x in (-88,-30,30,88): g.branco(po((c+x-11,180),(c+x+11,180),(c+x+11,632),(c+x-11,632))&n)
    for y in (330,500): g.branco((np.abs(Y-y)<10)&n)
    g.massa(po((c-62,430),(c+62,430),(c+62,560),(c-62,560)),X,15,.35,9,10); g.preto(el(c,482,16)|po((c-8,486),(c+8,486),(c+12,530),(c-12,530))); q=rad(c,430); g.preto((q<54)&(q>32)&(Y<430),6)
def detetive(g):
    q=(np.abs((X-c-120)-(Y-520))<26)&(X>c+66)&(X<c+232); g.massa(q,X-Y,18,.55,8,9); d=rad(c-40,360); g.massa((d<196),ang(c-40,360,110),17,.5); g.branco(d<158)
    for x,y in ((-90,330),(0,420)): pegada(g,c+x,y,.78,0)
    g.preto((d>134)&(d<143)&(np.abs(ang(c-40,360,1)+2.3)<.5))
def padre(g):
    m=sim([(c,300),(c+130,290),(c+120,400)]+arco((c+120,400),(c+100,500),(c+24,520))+[(c+22,600),(c+96,650),(c+100,684),(c,684)]); g.massa(m,Y+np.abs(X-c)*.2,18,np.clip(.45+(X-c)/300,.12,.9)); g.preto(el(c,298,130,17),5)
    g.massa(po(*R((-22,130),(22,130),(22,170),(66,170),(66,210),(22,210),(22,286),(-22,286),(-22,210),(-66,210),(-66,170),(-22,170))),Y,14,.35,9)
    for x,y in ((-190,300),(190,300),(-160,440),(160,440),(-200,560),(200,560)): g.preto(el(c+x,y,19)|po((c+x,y-52),(c+x+17,y-8),(c+x-17,y-8)),5); g.branco(el(c+x-6,y+2,4,8))
def cacadorFeras(g):
    q=rad(c,470); n=np.abs((ang(c,470,1)/(2*pi)*26)%1-.5)*2
    e=((X-c)/250)**2+((Y-470)/150)**2; g.massa(e<1,ang(c,470,120),18,.45,10); g.branco(e<.62); g.preto((e<.62)&(e>.55))
    for k in range(18):
        t=2*pi*k/18+.17; x,y=c+214*cos(t),470+126*sin(t); u=(cos(t+pi/2)*17,sin(t+pi/2)*17); g.preto(po((x+u[0],y+u[1]),(x-u[0],y-u[1]),(c+128*cos(t),440+58*sin(t)-22)),5)
    pegada(g,c,470,.9,8)
    for k in range(5): g.preto((np.abs(((X-c-20*(k%2))/(24 if k%2 else 15))**2+((Y-300+k*38)/(15 if k%2 else 24))**2-1)<.42),4)
def damaVermelha(g):
    g.preto(li(arco((c,430),(c-40,560),(c+16,720)),15),6)
    for l,y in ((-1,570),(1,620)): g.massa(po(*arco((c,y+30),(c+l*70,y-60),(c+l*170,y-30)),*arco((c+l*170,y-30),(c+l*110,y+50),(c,y+30))),X*l+Y,14,.5,7,7)
    d=rad(c,300); a=ang(c,300,1)
    for r,k,f in ((170,5,.3),(128,5,1.),(88,4,.2),(48,3,.9)): 
        m=d<r*(1+.13*np.abs(sin((a+f)*k/2+.4))); g.massa(m,d+a*24,15,.32+.2*(r<130),9,7)
    g.preto(li(arco((c-14,300),(c,270),(c+16,302))+arco((c+16,302),(c,330),(c-24,312)),8))
def bocaGrande(g):
    m=po(*arco((c-250,400),(c-120,200),(c,286)),*arco((c,286),(c+120,200),(c+250,400)),*arco((c+250,400),(c,760),(c-250,400))); g.massa(m,ang(c,420,120),18,.5)
    n=po(*arco((c-190,400),(c,290),(c+190,400)),*arco((c+190,400),(c,640),(c-190,400))); g.preto(n); q=el(c,560,92,84)&n; g.branco(q); g.preto(q&(np.abs(X-c)<5)&(Y>500))
    for x in range(-3,4): g.branco(po((c+x*42-18,300),(c+x*42+18,300),(c+x*42+17,398-abs(x)*4),(c+x*42-17,398-abs(x)*4))&n&(Y>330+abs(x)*6))
def corvo(g):
    m=po(*R((-280,330),(-170,286)),*arco((c-170,286),(c-120,190),(c-20,230)),*arco((c-20,230),(c+80,300),(c+280,560)),*R((180,560),(230,640),(120,600),(60,610)),*arco((c+60,610),(c-150,600),(c-150,360)))
    g.massa(m,X*.6+Y,18,.8); g.branco(el(c-110,284,17)); g.preto(el(c-112,284,8)); g.preto(li([(c-272,332),(c-160,336)],5))
    for k in range(4): g.branco(li(arco((c-60+k*30,390+k*36),(c+40+k*20,410+k*34),(c+120+k*24,470+k*28)),6))
    for x in (-30,40): g.preto(li([(c+x,596),(c+x-6,690)],11),5); g.preto(li([(c+x-46,694),(c+x-6,680),(c+x+34,694)],10),4)
    g.preto(li([(c-250,706),(c+260,706)],18),6)
def atirador(g):
    for r,p in ((220,1),(176,0),(134,1),(92,0),(48,1)):
        d=rad(c,420)<r
        if p: g.massa(d,rad(c,420)*.0+Y,15,.62,8,8)
        else: g.branco(d)
    for dx,dy in ((0,0),(-88,60)):
        x,y=c+dx,420+dy; g.preto(li([(x,y),(x+190,y-190)],15),8)
        for k in (0,26,52): g.preto(li([(x+140+k,y-140-k),(x+140+k,y-190-k)],9),3); g.preto(li([(x+140+k,y-140-k),(x+190+k,y-140-k)],9),3)
def valentao(g):
    m=po(*R((-150,330),(-150,470),(-100,540),(-90,730),(90,730),(100,560),(160,470),(160,330))); g.massa(m,Y+X*.2,18,np.clip(.4+(X-c)/420,.1,.8))
    for k in range(4): g.massa(po(*arco((c-160+k*80,400),(c-160+k*80,240),(c-120+k*80,240)),*arco((c-120+k*80,240),(c-82+k*80,240),(c-82+k*80,400))),X,17,.3+.12*k,9,6)
    g.massa(po(*arco((c-190,440),(c-130,370),(c+60,410)),*arco((c+60,410),(c+90,480),(c-20,490)),(c-170,530)),X*.4+Y,17,.4,9,8); raiosc(g,c,360,215,290,9,-165,-15,12)
    g.massa(po(*R((-112,650),(112,650),(118,700),(-118,700))),X,18,.5)
def durao(g):
    g.massa(po(*R((-250,340),(190,340),(190,420),(90,470),(70,560),(130,620),(130,690),(-130,690),(-130,620),(-70,560),(-80,470),(-150,440)),*arco((c-150,440),(c-230,420),(c-250,340))),Y+X*.15,19,np.clip(.5+(X-c)/600,.2,.9))
    q=(np.abs((X-c)+(Y-230)*1.0)<17)&(rad(c,230)<230)&(Y<330); g.preto(q,7); g.massa(po(*R((60,120),(118,62),(214,158),(156,216))),X+Y,16,.45); raiosc(g,c-70,332,40,130,6,-168,-72,9)
def aprendiz(g):
    for l in (-1,1): g.massa(po(*arco((c,560),(c+l*110,480),(c+l*250,540)),(c+l*250,700),*arco((c+l*250,690),(c+l*110,630),(c,710))),X*.02*l+Y,22,.22,10)
    g.preto(po((c-6,556),(c+6,556),(c+6,712),(c-6,712)))
    olho(g,c,350,160,72); raiosc(g,c,372,130,205,9,-150,-30,10)
def licano(g):
    cabeca(g,-24,None,.9); m=(X>c)&(np.abs(X-c)<150)&el(c,390,136,176); g.massa(m,Y,60,0.,9,0); g.preto(li([(c,216),(c-10,280),(c+10,340),(c-8,420),(c+8,490),(c,566)],8))
    g.preto(el(c+60,372,22,12)); g.preto(li(arco((c+30,340),(c+60,322),(c+94,344)),8)); g.preto(li(arco((c+8,482),(c+50,500),(c+84,470)),9)); g.preto(li(arco((c+4,390),(c+30,440),(c+4,444)),8))
def principe(g):
    m=po(*R((-190,560),(-230,270),(-116,410),(-72,210),(0,390),(72,210),(116,410),(230,270),(190,560))); g.massa(m,X+Y*.2,20,np.clip(.36+(X-c)/500,.1,.85)); g.massa(po(*R((-200,560),(200,560),(192,640),(-192,640))),X,24,.3,10)
    for x,y in ((-230,250),(-72,186),(72,186),(230,250)): g.preto(el(c+x,y,28),6); g.branco(el(c+x-7,y-8,8))
    for x in (-120,0,120): g.preto(po((c+x,572),(c+x+26,600),(c+x,628),(c+x-26,600)),6); g.branco(el(c+x,596,6))
def idiota(g): # burro
    for l in (-1,1): g.massa(po(*arco((c+l*40,320),(c+l*60,150),(c+l*190,90)),*arco((c+l*190,90),(c+l*190,240),(c+l*100,340))),Y,17,.4); g.preto(po((c+l*82,300),(c+l*118,190),(c+l*166,130),(c+l*150,220)))
    g.massa(sim(arco((c,270),(c+110,270),(c+112,390))+[(c+84,520)]+arco((c+84,520),(c+130,690),(c,700))),np.abs(X-c)*.6+Y,19,np.clip(np.abs(X-c)/190-.05,0,.8))
    g.massa(el(c,622,98,72),Y,60,0.); dois(g,el(c+62,402,22,26),0); doisb(g,el(c+56,394,7)); dois(g,el(c+42,596,14,20),0); g.preto(li(arco((c-64,644),(c,686),(c+64,644)),9)); g.branco(po(*R((-24,662),(-2,667),(-2,692),(-24,686)))); g.branco(po(*R((24,662),(2,667),(2,692),(24,686))))
    for k in range(-2,3): g.preto(po((c+k*18-12,300),(c+k*18+12,300),(c+k*26,196+abs(k)*22)),4)
def anciao(g):
    m=sim(arco((c,170),(c+150,170),(c+140,360))+arco((c+170,470),(c+130,650),(c,750))); g.massa(m,(X-c)*1.+sin(Y/26)*16,17,.42); rosto(g,350,104,120); 
    g.massa(sim([(c,430)]+arco((c+20,420),(c+120,410),(c+110,520))+arco((c+110,520),(c+80,680),(c,740))),(X-c)+sin(Y/22)*14,15,.36,7,0); g.preto(el(c,470,34,11)); dois(g,li(arco((c+8,446),(c+60,430),(c+92,470)),16),0)
    for y in (264,284): g.preto(li(arco((c-50,y),(c,y-12),(c+50,y)),6))
def doente(g):
    g.massa(sim(arco((c,190),(c+160,180),(c+150,380))+[(c+190,690),(c,700)]),np.abs(X-c)*.5+Y,20,.82); g.massa(el(c,340,116,124),Y,60,0.); g.massa(po(*R((-46,350),(46,350),(20,560),(-70,680),(-40,540))),Y,17,np.where(X>c,.7,.2),9,6)
    dois(g,el(c+58,322,36),0); doisb(g,el(c+58,322,24)); dois(g,el(c+58,322,9),0); g.massa(el(c,212,210,30),X,20,.6); g.massa(po(*R((-104,210),(-84,110),(84,110),(104,210))),Y,18,.75)
def bode(g):
    for l in (-1,1): p=arco((c+l*50,300),(c+l*90,120),(c+l*220,150))+arco((c+l*220,150),(c+l*300,240),(c+l*220,330)); g.massa(li(p,46),ang(c+l*130,250,90),15,.5,7,7)
    for l in (-1,1): g.massa(po((c+l*70,350),(c+l*210,370),(c+l*170,430),(c+l*80,410)),Y,16,.6)
    g.massa(sim([(c,270),(c+84,290),(c+96,400),(c+60,560),(c+40,610),(c,616)]),np.abs(X-c)*.8+Y*.6,18,np.clip(np.abs(X-c)/130-.05,0,.8)); dois(g,el(c+54,396,24,13),0); doisb(g,(np.abs(X-c-54)<13)&(np.abs(Y-396)<4)); dois(g,el(c+18,560,8,13),0); g.preto(li(arco((c-34,590),(c,602),(c+34,590)),7)); g.preto(po(*R((-34,614),(34,614),(14,670),(4,730),(-16,664))),5)
def defensor(g):
    g.massa(sim(arco((c,180),(c+160,190),(c+160,400))+[(c+150,560),(c+60,690),(c,700)]),Y+np.abs(X-c)*.25,19,np.clip(.42+(X-c)/380,.1,.88)); g.preto(po(*R((-128,372),(128,372),(120,412),(-120,412))),0); g.branco((np.abs(X-c)<12)&(Y>330)&(Y<690))
    for k in range(4):
        for l in (-1,1): g.preto(el(c+l*50,470+k*44,11,14)); g.preto(el(c+l*92,470+k*40,9,12))
    for k in range(7): g.massa(po(*arco((c-10+k*2,184),(c-60-k*34,60+k*12),(c-120-k*24,150+k*30)),(c-90-k*20,150+k*30)),X+Y,12,.4,5,4)
def raposa(g):
    m=sim([(c,300),(c+70,270),(c+190,110),(c+206,330),(c+180,430),(c+60,560),(c,660)]); g.massa(m,np.abs(X-c)*.8+Y*.5,18,.45); dois(g,po(*R((118,266),(172,176),(176,320))),0)
    doisb(g,po(*R((6,470),(70,450),(188,400),(160,450),(56,560),(6,620)))); dois(g,po(*R((50,410),(96,372),(136,374),(110,408))),0); doisb(g,el(c+98,388,8)); g.preto(el(c,640,26,20),5)
    for k in range(3): dois(g,li([(c+40,570-k*16),(c+150,560-k*34)],5),0)
def domador(g):
    dois(g,el(c+142,230,56),8); doisb(g,el(c+142,230,28)); g.massa(sim(arco((c,190),(c+200,180),(c+206,400))+arco((c+206,400),(c+200,600),(c,680))),np.abs(X-c)*.7+Y*.6,18,np.clip(.5+np.abs(X-c)/520,.4,.85))
    g.massa(el(c,520,104,92),Y,60,0.); dois(g,el(c+84,370,19),4); doisb(g,el(c+78,363,6)); g.preto(el(c,466,42,28)); m=el(c,556,58,46); g.preto(m); dois(g,po(*R((0,480),(5,480),(5,520),(0,520))),0); doisb(g,po(*R((22,518),(44,524),(34,556))))
    d=np.abs(((X-c)/212)**2+((Y-560)/60)**2-1)<.12; g.t[d&(Y>560)&(np.abs(X-c)<190)]=False
def crianca(g):
    for k in range(-8,9): g.massa(po((c+k*20-30,430),(c+k*20+30,430),(c+k*31+sin(k*2)*14,170+abs(k)**1.7*6)),X*.9+Y*.3,15,.75,7,3)
    rosto(g,440,130,150); g.massa(po(*arco((c-130,410),(c-90,280),(c,290)),*arco((c,290),(c+90,280),(c+130,410)),(c+84,350),(c+44,392),(c+10,346),(c-30,396),(c-66,348)),X+Y*.2,14,.75,7,0)
    dois(g,li([(c+50,492),(c+108,474)],9),0); dois(g,li([(c+52,514),(c+108,502)],9),0); m=po(*arco((c-48,532),(c,544),(c+48,532)),*arco((c+48,532),(c,584),(c-48,532))); g.preto(m); doisb(g,po(*R((12,540),(28,537),(20,558))))
def caoLobo(g):
    cabeca(g,0,np.where(X<c,.06,.9)); m=(np.abs(Y-630-((X-c)/14)**2*-.6)<20)&(np.abs(X-c)<100); g.massa(m,X,20,.4,7,6); g.preto(el(c,672,27),6); g.branco(el(c,672,14))
def ladrao(g):
    g.massa(sim(arco((c,150),(c+190,170),(c+180,470))+[(c+130,690),(c,720)]),np.abs(X-c)*.4+Y,20,.86); g.massa(el(c,430,116,150),Y,60,0.); g.preto(po(*arco((c-128,350),(c,390),(c+128,350)),*arco((c+128,430),(c+60,470),(c,414)),*arco((c,414),(c-60,470),(c-128,430)))); doisb(g,el(c+56,402,27,15)); dois(g,el(c+60,402,9),0)
    g.preto(li(arco((c-40,520),(c+10,540),(c+52,506)),9)); g.preto(li(arco((c-4,440),(c+20,480),(c-10,482)),7))
def loboJunior(g):
    for l in (-1,1):
        g.massa(li([(c-l*190,690),(c+l*190,590)],30),X-Y*l,18,.2,8,7)
        for x,y in ((-204,674),(-190,712),(204,606),(190,568)): g.massa(el(c+l*x,y,27),Y,60,0.,8,0)
    cabeca(g,-10,None,.86)
def loboXama(g):
    cabeca(g,-30,None,.8)
    for l in (-1,1):
        p=arco((c+l*128,262),(c+l*236,270),(c+l*258,100)); g.preto(li(p,19),8)
        for k,dx,dy in ((6,-4,-92),(11,58,-34),(15,-44,-44)): x,y=p[k]; g.preto(po((x-9,y+4),(x+9,y+4),(x+l*dx,y+dy)),5)
    for x in (-190,190): g.preto(li([(c+x,430),(c+x,520)],7),4); g.massa(po((c+x,510),(c+x+26,580),(c+x,660),(c+x-26,580)),X+Y,11,.5,6,5)
def loboPesadelo(g):
    cabeca(g,60,None,.9)
    for l in (-1,1): g.branco(el(c+l*82,428,40,26)); g.preto(li(arco((c+l*48,424),(c+l*84,452),(c+l*118,410)),10)); [g.preto(li([(c+l*x,436),(c+l*(x+7),458)],6)) for x in (68,86,102)]
    d=rad(c,150); m=(d<74)&(rad(c+34,132)>62); g.massa(m,d,14,.35,8,8)
def loboSombras(g):
    d=rad(c+40,340); g.massa(d<190,d,20,.1,10); m=po(*R((-210,740),(-190,560),(-120,440),(-60,380),(-70,300),(-40,330),(-20,280),(6,320)),*arco((c+6,320),(c+60,250),(c+130,140)),*R((150,160),(100,270),(140,250),(90,340),(60,400),(70,520),(110,640),(120,740))); g.preto(m,10); g.branco(po(*R((26,322),(52,296),(44,326))))
    for x in (-250,-200,190,240): h=120+abs(x)%70; g.preto(po((c+x-34,740),(c+x,740-h*1.6),(c+x+34,740)),5)
def loboBerserk(g):
    for l in (-1,1):
        g.preto(li([(c-l*220,700),(c+l*210,170)],20),7); g.massa(po(*arco((c+l*150,150),(c+l*150,60),(c+l*250,80)),*arco((c+l*250,80),(c+l*330,200),(c+l*290,290)),*arco((c+l*290,290),(c+l*250,260),(c+l*214,250))),X*l+Y,15,.35)
    cabeca(g,20,None,.86)
    for k in range(3): g.t[li([(c-90+k*36,250+k*10),(c-30+k*36,470+k*10)],9)]=False
def loboGuardiao(g):
    escudo(g,1.06,-26,np.full(X.shape,.22)); cabeca(g,-10,None,.72)
def filhote(g):
    for l in (-1,1): g.massa(po(*arco((c+l*60,270),(c+l*150,190),(c+l*232,300)),*arco((c+l*232,300),(c+l*236,430),(c+l*170,470)),(c+l*120,340)),Y+X*l*.4,17,.72)
    g.massa(sim(arco((c,240),(c+170,240),(c+172,430))+arco((c+172,430),(c+160,600),(c,640))),np.abs(X-c)*.8-Y*.3,18,np.clip(.2+np.abs(X-c)/300,.1,.7))
    g.massa(sim(arco((c,440),(c+110,440),(c+112,530))+arco((c+112,530),(c+90,626),(c,628))),Y,60,0.,8,6)
    dois(g,el(c+78,392,31,36),5); doisb(g,el(c+68,380,10)); g.preto(el(c,478,36,24)); g.preto(li([(c,500),(c,540)],8)); dois(g,li(arco((c,540),(c+34,570),(c+64,536)),9),0)
    m=po(*arco((c-24,562),(c-24,620),(c,622)),*arco((c,622),(c+24,620),(c+24,562))); g.massa(m,X-c+8,40,.2,7,3); doisb(g,po(*R((34,556),(52,548),(46,578))))
    for k in range(-2,3): g.preto(po((c+k*20-12,262),(c+k*20+12,262),(c+k*30,196+abs(k)*18)),4)
def feiticeira(g):
    g.massa(po(*R((-120,610),(120,610),(170,710),(-170,710))),X,20,.5); g.massa(el(c,612,130,26),X,18,.4); d=rad(c,410); g.massa(d<196,d,18,np.clip((d-120)/110,0,.8)); 
    for k in range(5):
        t=-pi/2+2*pi*k/5; g.preto(po((c+104*cos(t),410+104*sin(t)),(c+44*cos(t+pi/5),410+44*sin(t+pi/5)),(c,410),(c+44*cos(t-pi/5),410+44*sin(t-pi/5))))
    g.branco(el(c,410,20)); g.branco(po(*arco((c-130,330),(c-110,270),(c-50,250)),*arco((c-50,250),(c-96,290),(c-130,330)))); raiosc(g,c,410,215,290,11,-170,-10,10)
def lacaio(g):
    g.massa(sim([(c,220),(c+168,220)]+arco((c+168,220),(c+150,420),(c+172,610))+[(c,610)]),Y,60,0.,10,9)
    for y in (206,628): g.massa(po(*R((-206,y-32),(206,y-32),(206,y+32),(-206,y+32))),Y+X*.04,14,.5,9,8); dois(g,el(c+206,y,17,34),4); doisb(g,el(c+206,y,7,16))
    for k in range(5): g.preto(li(arco((c-112,290+k*34),(c-20+k*22,280+k*34),(c+(112 if k<4 else 10),290+k*34)),9))
    d=rad(c+52,520); g.preto(d<76*(1+.07*sin(ang(c+52,520,1)*8)),8); g.branco((d<62)&(d>56)); q=el(c+52,534,22,18)
    for dx,dy in ((-27,-12),(-10,-27),(10,-27),(27,-12)): q|=el(c+52+dx,522+dy,8,12)
    g.branco(q)
def recompensas(g):
    m=po(*R((-170,170),(-60,184),(40,168),(172,180),(164,420),(176,690),(60,676),(-50,694),(-174,680),(-164,430))); g.massa(m,Y,60,0.,10,9); g.preto(po(*R((-124,212),(124,212),(124,248),(-124,248)))); 
    g.massa(el(c,372,66,84),Y,14,.25,8,0); dois(g,el(c+26,362,11,7),0); g.preto(li(arco((c-24,412),(c,404),(c+24,412)),7)); g.massa(po(*arco((c-110,540),(c-90,460),(c,456)),*arco((c,456),(c+90,460),(c+110,540))),X,15,.7,8,0); g.massa(po(*R((-72,330),(-50,280),(50,280),(72,330))),X,13,.8,7,0)
    for x in (-60,0,60): g.preto(el(c+x,612,24)); g.branco(el(c+x,612,16)); g.preto((np.abs(X-c-x)<3)&(np.abs(Y-612)<10))
    g.preto(el(c,176,13),6)
def incendiario(g):
    g.massa(po(*R((-34,480),(34,480),(16,740),(-16,740))),Y+X*.5,18,.5); g.massa(po(*R((-72,430),(72,430),(46,520),(-46,520))),X,18,.4)
    g.massa(po(*arco((c-70,436),(c-170,320),(c-70,210)),*arco((c-70,210),(c-60,280),(c-20,270)),*arco((c-20,270),(c-50,160),(c+30,70)),*arco((c+30,70),(c+30,190),(c+90,230)),*arco((c+90,230),(c+190,340),(c+70,436))),np.abs(X-c)+Y*.3,18,.5); g.massa(po(*arco((c-40,436),(c-70,360),(c-4,280)),*arco((c-4,280),(c+80,370),(c+40,436))),Y,60,0.,9,0)
    for x,y in ((-190,200),(170,180),(-150,110),(200,300),(-220,330)): g.preto(po((c+x,y-16),(c+x+9,y),(c+x,y+16),(c+x-9,y)),4)
def corruptor(g):
    g.massa(sim(arco((c,180),(c+160,170),(c+150,400))+arco((c+150,400),(c+130,640),(c,680))),ang(c,420,120),19,np.clip(np.abs(X-c)/160-.35,0,.8)); dois(g,el(c+62,370,38,30),0); doisb(g,el(c+62,370,8)); g.preto(po(*R((0,420),(22,476),(0,470),(-22,476)))); g.preto(li(arco((c-92,560),(c,540),(c+92,560)),10))
    for k in range(-4,5): g.preto(li([(c+k*21-7,526+abs(k)*2),(c+k*21+7,584+abs(k)*2)],8))
    dois(g,li(arco((c+30,320),(c+70,296),(c+112,330)),9),0)
def canibal(g):
    for l in (-1,1):
        x=c+l*170; g.massa(po((x-17,430),(x+17,430),(x+22,710),(x-22,710)),Y,17,.5)
        if l<0:
            for k in (-36,0,36): g.preto(li([(x+k,190),(x+k,340)],13),5)
            g.preto(po((x-44,330),(x+44,330),(x+20,440),(x-20,440)),5)
        else: g.massa(po((x-20,440),*arco((x-20,430),(x-60,260),(x-14,160)),(x+22,160),(x+22,440)),Y+X,17,.22)
    m=li([(c-40,540),(c+40,320)],40)
    for x,y in ((-66,548),(-26,570),(26,290),(66,312)): m|=el(c+x,y,34)
    g.massa(m,X-Y,20,.18,10,9)
def bomba(g):
    d=rad(c,470); g.massa(d<196,d*.0+Y,18,np.clip(.72+(X-c)/500,.4,.95)); g.branco(po(*arco((c-130,420),(c-110,330),(c-40,310)),*arco((c-40,310),(c-86,350),(c-130,420)))); g.massa(po(*R((-46,230),(46,230),(46,290),(-46,290))),X,16,.5); p=arco((c,232),(c+10,130),(c+110,150)); g.preto(li(p,13),6); raiosc(g,c+130,146,18,86,11,-180,150,10)
def zumbi(g):
    m=po(*R((-62,640),(-66,470),(-126,400),(-150,330),(-116,322),(-72,384),(-88,220),(-52,214),(-34,350),(-22,170),(16,170),(18,350),(46,206),(82,216),(62,380),(110,330),(140,350),(90,460),(64,520),(62,640))); g.massa(m,Y+X*.3,17,np.clip(.36+(X-c)/300,.1,.8))
    g.preto(li([(c-30,520),(c+20,545)],8)); g.preto(li([(c-26,560),(c+26,580)],8)); g.massa(po((c-270,650),*arco((c-270,650),(c,570),(c+270,650)),(c+240,740),(c-240,740)),np.abs(X-c)*.3+Y,16,.72)
    for x,y in ((-120,624),(110,620),(170,650),(-190,656)): g.preto(el(c+x,y,20,12),5)
def bandido(g):
    g.massa(po(*R((-120,300),(-96,150),(96,150),(120,300))),Y,18,.6); g.massa(el(c,300,250,40),X,20,.5); g.massa(sim([(c,316),(c+124,316),(c+126,440),(c,440)]),Y,60,0.); dois(g,el(c+56,384,24,13),0); dois(g,li([(c+24,350),(c+90,342)],11),0)
    g.massa(sim([(c,424),(c+134,408),(c+120,540),(c+40,660),(c,690)]),np.abs(X-c)*.5+Y,19,.7); 
    for x,y in ((-70,480),(0,500),(70,480),(-36,560),(36,560),(0,620)): g.branco(el(c+x,y,10))
def seita(g):
    g.massa(sim(arco((c,120),(c+170,190),(c+190,470))+[(c+250,740),(c,740)]),np.abs(X-c)*.9+Y*.25,20,.8); g.preto(el(c,390,104,144)); g.branco(el(c,390,104,144)&~el(c,390,96,136)); olho(g,c,390,70,36)
    g.massa(po(*R((-24,600),(24,600),(24,740),(-24,740))),Y,60,0.,8,8); g.preto(po((c,520),(c+17,564),(c,592),(c-17,564)),7)
def flautista(g):
    u=np.array((.86,-.5)); n=np.array((.5,.86)); P=lambda a,b:(c+u[0]*a+n[0]*b,300+u[1]*a+n[1]*b)
    g.massa(po(P(-270,-27),P(270,-27),P(270,27),P(-270,27)),(X-c)*u[0]+(Y-300)*u[1],54,.12,10)
    for k in range(6): g.preto(el(*P(-130+k*58,0),12))
    for x,y,l in ((-120,560,1),(130,600,-1)): # ratos atrás da música
        g.preto(li(arco((c+x-l*90,y+34),(c+x-l*190,y+50),(c+x-l*170,y-46)),9),5)
        m=el(c+x,y,98,54)|po((c+x+l*60,y-44),(c+x+l*176,y+14),(c+x+l*150,y+34),(c+x+l*50,y+48)); g.massa(m,X*.5*l+Y,15,.68,8,7)
        g.massa(el(c+x+l*76,y-44,26),Y,60,.0,8,5); g.branco(el(c+x+l*110,y-10,8)); [g.preto(li([(c+x+l*q,y+46),(c+x+l*(q+16),y+72)],9),3) for q in (-50,50)]
def macom(g):
    for l in (-1,1): g.massa(li([(c,190),(c+l*150,600)],34),Y,17,.4,8,8); g.preto(po((c+l*140,590),(c+l*172,590),(c+l*172,680)),5)
    g.massa(el(c,186,42),Y,14,.5)
    for l in (-1,1): g.massa(po((c,670),(c+l*230,470),(c+l*206,434),(c,612)),X*l+Y,22,.25,8,8)
    olho(g,c,440,66,34)
def menina(g):
    g.massa(po(*R((-180,170),(180,170),(180,690),(-180,690))),Y,38,.16,12,10); m=el(c,360,112)|po((c-50,430),(c+50,430),(c+86,630),(c-86,630)); g.preto(m,12); olho(g,c,362,84,46); 
    for x,y in ((-150,200),(150,200),(-150,660),(150,660)): g.preto(el(c+x,y,12)); g.branco(el(c+x-3,y-3,4))
def amaldicoado(g):
    m=po(*R((-86,740),(-90,560),(-170,460),(-150,430),(-90,480),(-112,300),(-76,292),(-48,430),(-44,250),(0,250),(6,430),(44,280),(80,292),(62,460),(110,410),(140,430),(90,580),(86,740))); g.massa(m,Y+X*.3,17,np.clip(.3+(Y-420)/420,.1,.85))
    for x,y,k in ((-170,452,-26),(-96,300,-12),(-22,256,0),(64,290,14),(130,424,30)): g.preto(po((c+x-20,y),(c+x+20,y),(c+x+k,y-84)),5)
    d=rad(c,590); g.t[d<46]=False; g.t[(d<40)&(rad(c+20,582)>32)]=True
F={k:v for k,v in list(globals().items()) if k in '''cupido guardaCostas carcereiro detetive padre cacadorFeras damaVermelha bocaGrande corvo atirador valentao durao aprendiz licano principe idiota anciao doente bode defensor raposa domador crianca caoLobo ladrao menina macom amaldicoado
loboJunior loboXama loboPesadelo loboSombras loboBerserk loboGuardiao filhote feiticeira lacaio recompensas incendiario corruptor canibal bomba zumbi bandido seita flautista'''.split()}
if __name__=='__main__':
    for i,(k,f) in enumerate(F.items()):
        if len(sys.argv)>1 and k not in sys.argv[1:]: continue
        g=G(i+40); f(g); imprimir(g,k)
