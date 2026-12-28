"""Une promenade en planche (V4.1, 2026-12-28) : le voyageur marche de point en point, la caméra du jeu le suit ; une image toutes les N images du jeu, rangées dans une seule planche. On y voit d'un coup d'œil ce qui
barre la vue, une étendue vide, un objet qui apparaît.
  python -X utf8 outils/balade/planche.py beppu C:/essais/rue.png "66,2.4;8,0.3;66,2.4" [--tous 50] [--echelle 0.42] [--port 8142] [--q eleve] [--plus "&heure=17&meteo=averse"]"""
import io, sys
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
A=sys.argv[1:]; opt=lambda n,d:(A.pop(A.index(n)+1),A.remove(n))[0] if n in A else d
PORT=opt('--port','8142'); PAS=int(opt('--tous','50')); PLUS=opt('--plus','&heure=10&meteo=clair'); T=float(opt('--echelle','0.42')); Q=opt('--q','eleve')
lieu,sortie,pts=A
P=[[float(v) for v in p.split(',')] for p in pts.split(';')]
JS="""(n)=>{ const e=balade.etat, W=window.__R; for(let k=0;k<n;k++){ if(W.i>=W.p.length) return null; const b=W.p[W.i], dx=b[0]-e.x, dz=b[1]-e.z; if(Math.hypot(dx,dz)<0.7){W.i++;continue;}
 const v=Math.atan2(dx,dz); let d=v-(balade.cam.lacet-Math.PI); d=Math.atan2(Math.sin(d),Math.cos(d)); balade.cam.lacet+=Math.max(-0.03,Math.min(0.03,d)); window.__pas(1/60,['KeyW']); } return [e.x,e.z]; }"""
with sync_playwright() as pw:
    nav=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']); I=[]
    c=nav.new_context(viewport={'width':390,'height':700},device_scale_factor=1); c.add_init_script("localStorage.setItem('modeDev','oui');localStorage.setItem('baladeYakushima','oui')"); p=c.new_page(); p.on('pageerror',lambda e:print('ERREUR',e))
    p.goto(f'http://localhost:{PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style=doux&demo&chantier=oui&graine=7&qualite={Q}{PLUS}'); p.wait_for_function('window.__pret === true',timeout=90000); p.wait_for_timeout(2500); p.evaluate("async()=>{await balade.monde().complet}")
    p.evaluate("""(P)=>{ const e=balade.etat; Object.assign(e,{x:P[0][0],z:P[0][1],y:balade.monde().lieu.monde.hauteur(P[0][0],P[0][1])}); const v=Math.atan2(P[1][0]-P[0][0],P[1][1]-P[0][1]); e.cap=v; balade.cam.lacet=v+Math.PI; balade.camera.userData.place=false; window.__R={p:P,i:1}; for(let i=0;i<30;i++) window.__pas(1/60); }""",P)
    while len(I)<120:
        r=p.evaluate(JS,PAS)
        if not r: break
        i=Image.open(io.BytesIO(p.screenshot())).convert('RGB').crop((0,60,390,640)); i=i.resize((int(i.width*T),int(i.height*T))); ImageDraw.Draw(i).text((4,4),f'{len(I)} {r[0]:.1f};{r[1]:.1f}',fill='red'); I.append(i)
    nav.close()
n=12; w,h=I[0].size; o=Image.new('RGB',(w*n,h*((len(I)+n-1)//n))); [o.paste(i,((k%n)*w,(k//n)*h)) for k,i in enumerate(I)]; o.save(sortie); print(len(I),o.size)
