"""La même vue du jeu dans deux versions, côte à côte (V4.1, 2026-12-28) : deux serveurs, deux ports, la version d'avant à gauche.
  python -X utf8 outils/balade/avant_apres.py motonosumi C:/essais/parking.png "24,41,-1.57" "0,40.5,3.14" [--ports 8143,8142] [--q eleve] [--plus "&heure=22&meteo=clair"] [--l 390 --h 700]
Un point : x, z, cap du voyageur [, hauteur]. Style doux, mode développeur, décor complet."""
import io, sys
from playwright.sync_api import sync_playwright
from PIL import Image
A=sys.argv[1:]; opt=lambda n,d:(A.pop(A.index(n)+1),A.remove(n))[0] if n in A else d
PLUS=opt('--plus','&heure=10&meteo=clair'); Q=opt('--q','eleve'); PORTS=opt('--ports','8143,8142').split(','); L=int(opt('--l','390')); H=int(opt('--h','700'))
lieu,sortie,*V=A
with sync_playwright() as pw:
    nav=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']); I=[]
    P=[]
    for port in PORTS:
        c=nav.new_context(viewport={'width':L,'height':H},device_scale_factor=1.6); c.add_init_script("localStorage.setItem('modeDev','oui');localStorage.setItem('baladeYakushima','oui')"); p=c.new_page(); p.on('pageerror',lambda e:print('ERREUR',e))
        p.goto(f'http://localhost:{port}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style=doux&demo&chantier=oui&graine=7&gele=oui&qualite={Q}{PLUS}'); P.append(p)
    for p in P: p.wait_for_function('window.__pret === true',timeout=90000)
    for p in P:
        p.wait_for_timeout(5000)
        p.evaluate("async()=>{ await balade.monde().complet; const s=document.createElement('style'); s.textContent='body>*:not(canvas):not(.scene){opacity:0!important}'; }")
    for v in V:
        x,z,cap,*r=[float(q) for q in v.split(',')]
        for p in P:
            p.evaluate("""([x,z,cap,y])=>{ const e=balade.etat; Object.assign(e,{x,z,y:balade.monde().lieu.monde.hauteur(x,z,y??undefined),cap,vx:0,vz:0}); balade.cam.lacet=cap+Math.PI; balade.camera.userData.place=false; for(let i=0;i<110;i++) window.__pas(1/60); }""",[x,z,cap,r[0] if r else None])
            I.append(Image.open(io.BytesIO(p.screenshot())).convert('RGB'))
    nav.close()
w,h=I[0].size; n=len(I); o=Image.new('RGB',(w*n,h)); [o.paste(i,(k*w,0)) for k,i in enumerate(I)]; k=min(1,2400/(w*n)); o.resize((int(w*n*k),int(h*k))).save(sortie)
