import json,os,sys
from arte import *
FONTE=dict(a='Manufacturing+Consent&family=IM+Fell+DW+Pica:ital@0;1',b='Grenze+Gotisch:wght@500;800&family=Grenze:wght@400;600;700',c='Texturina:wght@400;700;900')
def svg(w,h,vb,m,st='',rot=None): 
    ac=f'role="img" aria-label="{rot}"' if rot else 'aria-hidden="true"'
    return f'<svg width="{w}" height="{h}" viewBox="{vb}" {ac} style="display:block;{st}">{m}</svg>'
def botao(t,st,**k): return f'<button type="button" style="min-height:52px;cursor:pointer;margin:0;{st}">{t}</button>'
def abas(ativa,base,on,off):
    return f'<nav aria-label="Partida" style="position:absolute;left:0;right:0;bottom:0;display:flex;{base}">'+''.join(f'<button type="button" {"aria-current=\"page\"" if t==ativa else ""} style="flex:1;min-height:60px;margin:0;border:0;cursor:pointer;{on if t==ativa else off}">{t}</button>' for t in('Discussão','Votação','Papéis'))+'</nav>'
T={}
# ================= A · folheto de xilogravura
P1='#d9d3c3'; I='#181310'; V='#b8260f'
A_TIT="font-family:'Manufacturing Consent',serif;font-weight:400;margin:0;"
A_TX="font-family:'IM Fell DW Pica',serif;"
A_BT=f"{A_TX}font-size:21px;background:{I};color:{P1};border:0;border-radius:0;"
A_BL=f"{A_TX}font-size:19px;background:transparent;color:{I};border:2px solid {I};border-radius:0;"
def rA(m): return f'<div style="position:relative;width:390px;height:844px;box-sizing:border-box;overflow:hidden;background:{P1};color:{I};{A_TX}font-size:18px;line-height:1.35">{m}</div>'
abA=lambda x: abas(x,f'border-top:4px double {I};background:{P1}',f"{A_TX}font-size:18px;background:{I};color:{P1}",f"{A_TX}font-size:18px;background:transparent;color:{I}")
T['Main']=('A1 Seu papel','a',rA(f'''
<div style="position:relative;height:410px"><div style="position:absolute;left:83px;top:36px;width:222px;height:222px;border-radius:50%;background:{V}"></div>
<img src="@XILO@" alt="Xilogravura de um lobo de frente, com a lua cheia atrás" style="position:absolute;left:0;top:0;width:390px;height:410px;display:block"></div>
<div style="padding:16px 24px 0">
<p style="margin:0;font-style:italic;font-size:19px">Duda, esta é a tua sorte:</p>
<h1 style="{A_TIT}font-size:76px;line-height:.98;color:{V}">Lobisomem</h1>
<p style="margin:10px 0 0;font-size:20px">À noite escolhes, com a alcateia, quem não verá a manhã. Vences quando os lobos forem metade da vila.</p>
<p style="margin:14px 0 0;padding-top:12px;border-top:2px solid {I};font-size:19px">Caça contigo: <b style="font-weight:400;font-style:italic">Gil</b></p>
</div>
<div style="position:absolute;left:24px;right:24px;bottom:28px">{botao('Já vi. Esconder e passar adiante',A_BT+'width:100%;min-height:58px')}</div>'''))
def vela():
    s=P('M14 74 L46 74 L46 196 L14 196Z',P1,stroke=I,stroke_width=4)+P('M14 74 Q10 88 16 96 Q22 104 20 84 L30 80 Q34 110 40 92 L46 74Z',I)
    for i in range(5): s+=P(f'M34 {104+i*20} L46 {104+i*20}','none',stroke=I,stroke_width=3)
    s+=P('M30 74 L30 60','none',stroke=I,stroke_width=4)+P('M30 8 Q50 36 40 54 Q34 64 26 60 Q12 52 20 34 Q24 24 30 8Z',V,stroke=I,stroke_width=3.5)+P('M30 34 Q36 46 30 54 Q24 48 30 34Z',P1)
    s+=P('M4 196 L56 196 L48 212 L12 212Z',I)
    return svg(76,268,'0 0 60 214',s)
vivos=['Ana','Beto','Duda','Edu','Fabi','Gil','Helo']
T['A2']=('A2 Discussão','a',rA(f'''
<div style="position:relative;height:187px;overflow:hidden"><div style="position:absolute;left:138px;top:34px;width:114px;height:114px;border-radius:50%;background:#e0930f"></div><img src="@VILA@" alt="Xilogravura da vila ao nascer do sol" style="position:absolute;left:0;top:0;width:390px;height:187px;display:block"></div>
<div style="padding:14px 24px 0">
<h1 style="{A_TIT}font-size:40px;line-height:1">Segundo dia</h1>
<p style="margin:6px 0 0;font-size:20px">Caio foi achado morto ao amanhecer. <span style="color:{V}">Era o Caçador.</span></p>
<div style="display:flex;align-items:center;justify-content:space-between;margin-top:16px;border-top:4px double {I};border-bottom:4px double {I};height:286px">
<div><div role="timer" style="{A_TIT}font-size:132px;line-height:1">2:14</div><p style="margin:2px 0 0;font-size:19px;font-style:italic">até a vela apagar</p>
<div style="display:flex;gap:10px;margin-top:16px">{botao('Pausar',A_BL+'min-height:48px;padding:0 18px')}{botao('Mais um min',A_BL+'min-height:48px;padding:0 16px')}</div></div>{vela()}</div>
<p style="margin:14px 0 0;font-size:19px">Sete ainda vivem: {', '.join(vivos[:-1])} e {vivos[-1]}.</p>
<div style="margin-top:16px">{botao('Encerrar a conversa e votar',A_BT+'width:100%')}</div></div>{abA('Discussão')}'''))
def cruz(): return svg(44,40,'0 0 44 40',P('M4 6 Q8 2 12 6 Q22 16 38 33 Q41 37 36 38 Q31 38 27 32 Q16 18 4 6Z',V)+P('M39 3 Q42 6 38 10 Q24 22 10 37 Q6 40 4 35 Q4 31 9 27 Q22 16 34 3 Q37 0 39 3Z',V))
def linA(n,s): return f'<button type="button" aria-pressed="{"true" if s else "false"}" style="{A_TX}display:flex;align-items:center;justify-content:space-between;width:100%;min-height:58px;padding:0 4px;margin:0;border:0;border-bottom:2px solid {I};background:transparent;color:{I};font-size:27px;text-align:left;cursor:pointer"><span>{n}</span>{cruz() if s else f"<span aria-hidden=\"true\" style=\"width:26px;height:26px;margin-right:9px;border:2px solid {I}\"></span>"}</button>'
T['A3']=('A3 Voto individual','a',rA(f'''
<div style="background:{I};color:{P1};padding:22px 24px 20px"><p style="margin:0;font-size:19px;font-style:italic">Só Ana olha agora</p>
<h1 style="{A_TIT}font-size:52px;line-height:1.02">Quem vai à forca?</h1></div>
<div style="padding:8px 24px 0">{''.join(linA(n,n=='Edu') for n in vivos if n!='Ana')}
<div style="margin-top:20px">{botao('Votar em Edu',A_BT+f'width:100%;min-height:58px;background:{V};color:#fff')}</div>
<div style="margin-top:10px">{botao('Não voto em ninguém',A_BL+'width:100%')}</div>
<p style="margin:14px 0 0;font-size:18px">Dois de sete já votaram. Os votos só são lidos em voz alta quando todos terminarem.</p></div>{abA('Votação')}'''))
# ================= B · baralho alemão
VM,VD,AM,PP='#b8231a','#17603a','#eeb01a','#f5f1e6'
B_T="font-family:'Grenze Gotisch',serif;font-weight:800;margin:0;"
B_X="font-family:'Grenze',serif;"
def rB(f,c,m): return f'<div style="position:relative;width:390px;height:844px;box-sizing:border-box;overflow:hidden;background:{f};color:{c};{B_X}font-size:19px;line-height:1.3">{m}</div>'
B_BT=f"{B_X}font-weight:700;font-size:20px;border:3px solid {K};border-radius:9px;background:{K};color:{PP};"
B_BL=f"{B_X}font-weight:700;font-size:19px;border:3px solid {K};border-radius:9px;background:{PP};color:{K};"
abB=lambda x: abas(x,f'background:{K};padding:6px;gap:6px;box-sizing:border-box',f"{B_X}font-weight:700;font-size:18px;border-radius:7px;background:{PP};color:{K}",f"{B_X}font-weight:600;font-size:18px;background:transparent;color:{PP}")
T['B1']=('B1 Seu papel','b',rB(VM,PP,f'''
<p style="margin:0;padding:22px 24px 12px;font-size:22px;font-weight:600">Duda, esta é a sua carta</p>
<div style="position:relative;box-sizing:border-box;width:338px;height:520px;margin:0 26px;background:{PP};border:4px solid {K};border-radius:20px">
<div style="position:absolute;left:14px;top:12px">{svg(44,44,'0 0 100 100',bolota())}</div><div style="position:absolute;right:14px;bottom:12px;transform:rotate(180deg)">{svg(44,44,'0 0 100 100',bolota())}</div>
<h1 style="{B_T}position:absolute;left:0;right:0;top:6px;text-align:center;color:{K};font-size:46px;line-height:1.1">Lobisomem</h1>
<div style="position:absolute;left:14px;top:66px">{svg(302,427,'0 0 300 424',carta_lobo(),'','Carta de figura dupla: lobo coroado com uma alabarda')}</div></div>
<div style="padding:16px 26px 0"><p style="margin:0;font-size:20px">À noite, a alcateia escolhe uma vítima. Vocês vencem quando forem metade da vila.</p>
<p style="margin:8px 0 0;font-size:20px;font-weight:700">Naipe de bolota, com você: Gil</p></div>
<div style="position:absolute;left:26px;right:26px;bottom:24px">{botao('Virar a carta e passar o celular',B_BT+'width:100%;min-height:58px')}</div>'''))
def guizos(): return ''.join(svg(38,38,'-4 0 108 100',guizo() if i<5 else f'<circle cx="50" cy="54" r="38" fill="none" stroke="{K}" stroke-width="5" stroke-dasharray="10 9"/>') for i in range(8))
def verso(w,h,n):
    l=''.join(P(f'M{x} -10 L{x+140} 130 M{x} 130 L{x+140} -10','none',stroke=VM,stroke_width=4) for x in range(-130,90,16))
    return f'<div style="width:{w}px"><div style="box-sizing:border-box;width:{w}px;height:{h}px;padding:4px;background:{PP};border:3px solid {K};border-radius:9px">{svg(w-14,h-14,"0 0 80 110",l,"border-radius:4px")}</div><div style="text-align:center;font-weight:700;font-size:18px;margin-top:3px">{n}</div></div>'
def virada(w,h,n,p): return f'<div style="width:{w}px"><div style="box-sizing:border-box;width:{w}px;height:{h}px;background:{PP};border:3px solid {K};border-radius:9px;display:flex;flex-direction:column;align-items:center;justify-content:center;transform:rotate(-6deg)">{svg(36,36,"0 0 100 100",folha())}<span style="font-size:15px;font-weight:700">{p}</span></div><div style="text-align:center;font-weight:600;font-size:18px;margin-top:3px;text-decoration:line-through">{n}</div></div>'
T['B2']=('B2 Discussão','b',rB(AM,K,f'''
<div style="padding:24px 24px 0"><h1 style="{B_T}font-size:40px;line-height:1">Segundo dia</h1>
<p style="margin:6px 0 0;font-size:21px">Caio saiu do jogo durante a noite. Era o Caçador.</p>
<div role="timer" style="{B_T}font-size:178px;line-height:.92;margin-top:10px;letter-spacing:-3px">2:14</div>
<div role="img" aria-label="Restam 5 de 8 guizos" style="display:flex;justify-content:space-between;margin-top:14px">{guizos()}</div>
<div style="display:flex;gap:12px;margin-top:18px">{botao('Pausar',B_BL+'flex:1')}{botao('Mais 1 minuto',B_BL+'flex:1')}</div>
<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 14px;margin-top:22px">{''.join(verso(75,84,n) for n in ('Ana','Beto'))}{virada(75,84,'Caio','Caçador')}{''.join(verso(75,84,n) for n in ('Duda','Edu','Fabi','Gil','Helo'))}</div>
<div style="margin-top:16px">{botao('Encerrar e votar',B_BT+'width:100%')}</div></div>{abB('Discussão')}'''))
def cartaV(n,s):
    return f'<button type="button" aria-pressed="{"true" if s else "false"}" style="{B_X}position:relative;box-sizing:border-box;height:150px;margin:0;padding:0;cursor:pointer;border:4px solid {K};border-radius:13px;background:{AM if s else PP};color:{K};{"transform:translateY(-12px) rotate(-4deg)" if s else ""}"><span style="position:absolute;left:9px;top:3px;font-family:\'Grenze Gotisch\',serif;font-weight:800;font-size:38px;line-height:1.1">{n[0]}</span><span style="position:absolute;right:9px;bottom:3px;transform:rotate(180deg);font-family:\'Grenze Gotisch\',serif;font-weight:800;font-size:38px;line-height:1.1">{n[0]}</span><span style="font-weight:700;font-size:25px">{n}</span></button>'
T['B3']=('B3 Voto individual','b',rB(VD,PP,f'''
<div style="padding:24px 24px 0"><p style="margin:0;font-size:20px;font-weight:600">Vez de Ana. Os outros não olham.</p>
<h1 style="{B_T}font-size:50px;line-height:1.05">Puxe uma carta</h1>
<p style="margin:6px 0 0;font-size:20px">A carta puxada é o seu voto para sair do jogo.</p>
<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px 14px;margin-top:30px">{''.join(cartaV(n,n=='Edu') for n in vivos if n!='Ana')}</div>
<div style="margin-top:26px">{botao('Votar em Edu',B_BT+f'width:100%;min-height:58px;background:{AM};color:{K}')}</div>
<div style="margin-top:12px">{botao('Passar sem votar',B_BL+f'width:100%;background:transparent;color:{PP};border-color:{PP}')}</div>
<p style="margin:16px 0 0;font-size:19px">2 de 7 já votaram. As cartas viram todas juntas no fim.</p></div>{abB('Votação')}'''))
# ================= C · recorte em papel
E='#17110f'; CV,CA,CZ='#cf3a1c','#eba61c','#3f7fa6'
C_T="font-family:'Texturina',serif;font-weight:900;margin:0;"
C_X="font-family:'Texturina',serif;"
def rC(f,m): return f'<div style="position:relative;width:390px;height:844px;box-sizing:border-box;overflow:hidden;background:{f};color:{E};{C_X}font-size:17px;line-height:1.4">{m}</div>'
abC=lambda x,f: abas(x,f'background:{E}',f"{C_X}font-weight:700;font-size:16px;background:{E};color:{f};text-decoration:underline;text-underline-offset:6px;text-decoration-thickness:3px",f"{C_X}font-weight:400;font-size:16px;background:{E};color:#fff")
def passaro(x,y,k,f): return f'<g transform="translate({x} {y}) scale({k})">'+P('M0 20 L10 14 Q12 2 24 4 Q36 6 44 20 L74 34 L46 36 Q34 44 22 38 L20 50 L16 50 L16 34 Q8 28 8 20Z',E)+P('M22 20 Q34 20 42 30 Q30 32 22 20Z',f)+f'<circle cx="17" cy="13" r="2" fill="{f}"/></g>'
def cena(f):
    h=ramo([(195,330),(186,230),(140,130),(50,112)],E,11,14,16,1)+ramo([(193,260),(176,170),(154,90),(98,42)],E,9,13,11,2)+ramo([(196,250),(190,150),(188,100),(160,32)],E,8,12,9,3)+ramo([(192,330),(160,262),(110,216),(30,200)],E,10,13,10,4)
    h+=P('M196 470 L196 190 L188 210 Q190 340 178 398 Q170 432 128 446 Q60 440 0 452 L0 500 L196 500Z',E)
    h+=passaro(8,50,.72,f)+f'<g transform="translate(146 276) scale(-.68 .68)">{lobo_sentado(E,f)}</g>'
    for y in (300,336,372,408): h+=P(f'M195 {y-12} Q188 {y} 195 {y+12}Z',f)
    # flores no chão
    for x,a in ((158,34),): h+=P(f'M{x-1.5} 456 L{x-1.5} {456-a} L{x+1.5} {456-a} L{x+1.5} 456Z',E)+''.join(f'<ellipse cx="{x}" cy="{456-a-8}" rx="4" ry="8" fill="{E}" transform="rotate({r} {x} {456-a})"/>' for r in (-70,-35,0,35,70))
    for x in range(16,200,30): h+=P(f'M{x} 470 q-7 -9 -11 -1 q-1 7 11 14 q12 -7 11 -14 q-4 -8 -11 1Z',f)
    return espelho(h)
T['C1']=('C1 Seu papel','c',rC(CV,f'''
<div style="position:absolute;left:0;top:8px">{svg(390,500,'0 0 390 500',cena(CV),'','Recorte de papel: dois lobos uivam sob uma árvore com pássaros')}</div>
<div style="position:absolute;left:0;right:0;top:506px;bottom:0;background:{E};color:#fff;padding:14px 26px 0;box-sizing:border-box">
<p style="margin:0;font-size:18px">Duda, você é</p><h1 style="{C_T}font-size:56px;line-height:1.05;color:#f4693f">Lobisomem</h1>
<p style="margin:8px 0 0;font-size:18px">À noite, a alcateia escolhe uma vítima. Vocês vencem quando forem metade da vila.</p>
<p style="margin:8px 0 0;font-size:18px;font-weight:700">Seu par na alcateia: Gil</p></div>
<div style="position:absolute;left:26px;right:26px;bottom:26px">{botao('Dobrar o papel e passar',f"{C_X}width:100%;min-height:58px;font-size:18px;font-weight:700;background:{CV};color:{E};border:0;border-radius:0")}</div>'''))
def vilaC(f):
    s=P('M0 206 Q90 176 195 188 Q300 200 390 170 L390 378 L0 378Z',E)
    for i,(x,y,k) in enumerate(((6,112,.95),(80,96,1.05),(166,104,1),(248,96,1.06),(322,86,.9))): s+=f'<g transform="translate({x} {y}) scale({k})">{casinha(E,f,None,i)}</g>'
    return s
raios=''.join(f'<path d="M0 -168 L-9 -140 L9 -140Z" fill="{E}" transform="rotate({i*15})"/>' if i<15 else f'<path d="M0 -160 L-3 -140 L3 -140Z" fill="{E}" transform="rotate({i*15})"/>' for i in range(24))
C_BL=f"{C_X}font-weight:700;font-size:17px;background:transparent;color:{E};border:3px solid {E};border-radius:0;"
T['C2']=('C2 Discussão','c',rC(CA,f'''
<div style="padding:24px 26px 0"><h1 style="{C_T}font-size:36px;line-height:1.05">Segundo dia</h1>
<p style="margin:8px 0 0;font-size:18px">Caio não acordou. Era o Caçador.</p></div>
<div style="position:absolute;left:20px;top:104px">{svg(350,350,'-175 -175 350 350',f'<circle r="132" fill="{E}"/>'+raios)}</div>
<div style="position:absolute;left:20px;top:104px;width:350px;height:350px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:{CA}"><div role="timer" style="{C_T}font-size:92px;line-height:1.25">2:14</div><div style="font-size:18px;color:#fff">para o sol se pôr</div></div>
<div style="position:absolute;left:0;top:466px">{svg(390,378,'0 0 390 378',vilaC(CA),'','Silhueta das casas da vila')}</div>
<div style="position:absolute;left:26px;right:26px;top:676px;display:flex;gap:12px">{botao('Pausar',C_BL+f'flex:1;min-height:46px;color:{CA};border:2px solid {CA}')}{botao('Mais 1 min',C_BL+f'flex:1;min-height:46px;color:{CA};border:2px solid {CA}')}</div>
<div style="position:absolute;left:26px;right:26px;top:730px">{botao('Encerrar e votar',f"{C_X}width:100%;min-height:48px;font-size:18px;font-weight:700;background:{CA};color:{E};border:0;border-radius:0")}</div>{abC('Discussão',CA)}'''))
def casaV(n,i,s): return f'<button type="button" aria-pressed="{"true" if s else "false"}" style="{C_X}display:flex;flex-direction:column;align-items:center;margin:0;padding:8px 0 6px;border:0;cursor:pointer;background:transparent;color:{E};font-size:20px;font-weight:{900 if s else 700}">{svg(104,119,"0 0 84 96",casinha(E,CZ,"#ffd34a" if s else CZ,i))}<span style="{"background:"+E+";color:#ffd34a;" if s else ""}padding:0 12px">{n}</span></button>'
T['C3']=('C3 Voto individual','c',rC(CZ,f'''
<div style="padding:24px 26px 0"><p style="margin:0;font-size:18px;font-weight:700">Agora é só Ana</p>
<h1 style="{C_T}font-size:36px;line-height:1.1">Em qual porta a vila vai bater?</h1></div>
<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 4px;padding:16px 16px 0">{''.join(casaV(n,i,n=='Edu') for i,n in enumerate(x for x in vivos if x!='Ana'))}</div>
<div style="position:absolute;left:0;right:0;bottom:60px;background:{E};color:#fff;padding:22px 26px 18px"><p style="margin:0 0 14px;font-size:17px">2 de 7 já votaram. Os votos aparecem juntos, depois do último.</p>
{botao('Votar em Edu',f"{C_X}width:100%;font-size:19px;font-weight:700;background:#ffd34a;color:{E};border:0;border-radius:0;min-height:56px")}
<div style="margin-top:10px">{botao('Não votar em ninguém',f"{C_X}width:100%;font-size:17px;font-weight:700;background:transparent;color:#fff;border:2px solid #fff;border-radius:0")}</div></div>{abC('Votação','#7fc0e6')}'''))
def pagina(tit,f,corpo,sub):
    for a,b in sub.items(): corpo=corpo.replace(a,b)
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>{tit}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family={FONTE[f]}&display=swap">
<style>
body{{margin:0}}
a{{color:inherit}}a:hover{{color:inherit}}
</style>
</helmet>
{corpo.strip()}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":844}}}}'>
class Component extends DCLogic {{
renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
if __name__=='__main__':
    sub={'@XILO@':sys.argv[1],'@VILA@':sys.argv[2]}
    os.makedirs('tela/project',exist_ok=True); boards={}; notes={}
    nomes={'a':('A. Folheto de xilogravura',0),'b':('B. Baralho alemão',1),'c':('C. Recorte em papel',2)}; col={'a':0,'b':0,'c':0}
    for k,(t,f,c) in T.items():
        open(f'tela/project/{k}.dc.html','w').write(pagina(t,f,c,sub))
        boards[k+'.dc.html']=dict(x=col[f]*470,y=nomes[f][1]*1260,w=390,h=844,title=t); col[f]+=1
    for f,(t,i) in nomes.items(): notes['t'+f]=dict(x=0,y=i*1260-240,text=t,kind='title1',maxW=1330)
    json.dump({"v":3,"createdOnFiles":{"v":1,"at":"2026-12-28T17:20:00Z"},"title":"Lobisomem: opções visuais","launch":{"view":"canvas"},"pages":[],"boards":boards,"order":list(boards),"notes":notes,"designSystems":[]},open('tela/project/canvas.json','w'),ensure_ascii=False,indent=1)
    links=''.join(f'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family={v}&display=swap">' for v in FONTE.values())
    corpo=''.join(c.replace('@XILO@','arte/xilo.png').replace('@VILA@','arte/vila.png') for _,_,c in T.values())
    open('todas.html','w').write(f'<!doctype html><meta charset=utf-8>{links}<body style="margin:0;display:grid;grid-template-columns:repeat(3,390px);gap:20px;background:#888">{corpo}')
