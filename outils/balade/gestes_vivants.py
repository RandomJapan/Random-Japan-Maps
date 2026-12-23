"""Les gestes du temps vivant (personnages.js, 2026-12-23) : le vent dans les cheveux et les habits, la main au chapeau, les yeux plissés sous la pluie, le compagnon ; de près, de face, de côté.
  python -X utf8 -u outils/balade/gestes_vivants.py nagoro DOSSIER --port 8127 [--perso garcon] [--compagnon chapu] [--tenue '{"tete":"paille"}'] [--scenes calme,rafale,pluie,course]"""
import json, sys
from pathlib import Path
from commun import Balade, opt, sync_playwright, ARGS, PORT

LIEU, D = ARGS[0], Path(ARGS[1]); D.mkdir(parents=True, exist_ok=True)
SC = {'calme': ('heure=15&meteo=clair', '', 1.5), 'rafale': ('heure=15&meteo=clair', "balade.vie.forcer({ vent: 1 })", 2.6), 'pluie': ('heure=15&meteo=averse', '', 2.0), 'course': ('heure=17.4&meteo=clair', "balade.vie.forcer({ vent: 1 })", 2.2)}
with sync_playwright() as pw:
    b = Balade(pw, lieu=LIEU, compagnon=opt('--compagnon', 'kon'), perso=opt('--perso', 'fille')); p = b.p
    if opt('--tenue'): p.evaluate("(t) => { const k = Object.keys(localStorage).find((q) => /tenue/i.test(q)) || 'baladeTenue'; localStorage.setItem(k, t); }", opt('--tenue'))
    for nom in opt('--scenes', ','.join(SC)).split(','):
        q, js, t = SC[nom]
        p.goto(f"http://localhost:{PORT}/balade/?lieu={LIEU}&perso={opt('--perso', 'fille')}&langue=fr&compagnon={opt('--compagnon', 'kon')}&demo&{q}&graine=5&gele=oui")
        p.wait_for_function('window.__pret === true', timeout=60000)
        p.evaluate("document.querySelector('.aide')?.classList.add('vue')")
        x, z, cap = [float(v) for v in opt('--ou', '4,-1,0.6').split(',')]
        p.evaluate(f"""() => {{ const M = balade.monde(), e = balade.etat; Object.assign(e, {{ x: {x}, z: {z}, cap: {cap} }}); e.y = M.lieu.monde.hauteur(e.x, e.z, 3); const r = balade.renard; r.x = e.x + 0.9; r.z = e.z + 0.5; r.y = e.y; r.cap = e.cap;
          for (let k = 0; k < 20; k++) __pas(1 / 30, []); {js}; for (let k = 0; k < {t} * 30; k++) __pas(1 / 30, {"['ArrowUp']" if nom == 'course' else '[]'}); }}""")
        for vue, dl, dist, tg in [('face', 0.35, 2.7, 0.06), ('cote', 1.7, 2.7, 0.08)]:
            p.evaluate(f"Object.assign(balade.cam, {{ lacet: balade.etat.cap + {dl}, distance: {dist}, tangage: {tg} }}); balade.camera.userData.place = false; for (let k = 0; k < 3; k++) __pas(1 / 60, []);")
            p.screenshot(path=str(D / f"{opt('--prefixe', '')}{nom}-{vue}.png"))
        print(nom, p.evaluate("JSON.stringify({ brise: +balade.vie.brise.toFixed(2), vent: +balade.vie.E.vent.toFixed(2), rafale: +balade.vie.E.bourrasque.force.toFixed(2), heros: balade.vie.heros(1, balade.etat.cap) })"))
    print('erreurs :', b.erreurs or 'aucune'); b.nav.close()
