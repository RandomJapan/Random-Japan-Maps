# -*- coding: utf-8 -*-
"""Les ouvriers du chantier (chantier-ouvrier.js) finissent-ils leur part du décor, dans chaque lieu ? Quand l'un tombe en panne, la page refait tout le décor, seule : rien ne se voit, mais
le lieu s'ouvre trois fois plus lentement (Yakushima, 2026-12-26 : 17 s au lieu de 6, un atelier muet à qui l'on demandait ses verts ; Udo, le même jour : innerWidth, qu'un ouvrier n'a pas).
À lancer après tout changement du code d'un lieu.   python -X utf8 -u outils/balade/ouvriers.py [lieu1,lieu2] [--port 8123] [--styles doux,encre]"""
import sys
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
TOUS = 'itsukushima,aogashima,gokayama,himeji,takachiho,kinkakuji,beppu,motonosumi,sanjubutsu,udo,yakushima,tottori,tsubosaka,iiyama,dogo,isaniwa,nagoro'
LIEUX = (ARGS[0] if ARGS and not ARGS[0].startswith('--') else TOUS).split(',')
ESPION = """try { localStorage.setItem('modeDev', 'oui'); localStorage.setItem('baladeYakushima', 'oui'); } catch {}
window.__ouvriers = { finis: 0, pannes: [] };
const W = window.Worker; window.Worker = class extends W { constructor(...a) { super(...a); if (!String(a[0]).includes('chantier-ouvrier')) return;
  this.addEventListener('error', (e) => __ouvriers.pannes.push(e.message)); this.addEventListener('message', ({ data }) => { if (data?.panne) __ouvriers.pannes.push(data.panne.split('\\n').slice(0, 2).join(' ')); else if (data?.plan) __ouvriers.finis++; }); } };"""
mauvais = 0
with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
    for lieu in LIEUX:
        for style in opt('--styles', 'doux,encre').split(','):
            ctx = nav.new_context(viewport={'width': 390, 'height': 844}); p = ctx.new_page(); p.add_init_script(ESPION)
            p.goto(f"http://localhost:{opt('--port', '8123')}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style={style}"); p.wait_for_function('window.__pret === true', timeout=120000)
            r = p.evaluate('__ouvriers'); bon = r['finis'] >= 1 and not r['pannes']; mauvais += not bon
            print(f"{lieu:12} {style:6} {'ok' if bon else 'EN PANNE'} ({r['finis']} ouvriers ont fini) {' | '.join(r['pannes'])[:260]}", flush=True); ctx.close()
    nav.close()
print('tous les ouvriers finissent' if not mauvais else f'{mauvais} EN PANNE'); sys.exit(bool(mauvais))
