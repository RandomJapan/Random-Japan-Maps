"""Le Japon vivant (2026-12-23) : des images d'un lieu à une heure et par un temps donnés, avec les commandes d'essai du jeu (balade.vie.forcer).
  python -X utf8 -u outils/balade/vivant_vues.py nagoro DOSSIER --port 8127 [--tel] [--vues midi,soir,nuit,pluie…] [--ou "x,z,cap[,tangage,distance]"] [--essai '{"heure":18}']
Affiche aussi ce que coûte la carte des flaques au chargement, et les erreurs de la page."""
import json, sys
from pathlib import Path
from commun import Balade, opt, sync_playwright, ARGS

LIEU, SORTIE = ARGS[0], Path(ARGS[1]); SORTIE.mkdir(parents=True, exist_ok=True)
# nom : (essai, [x, z, cap, tangage, distance], attente ms) ; cap : vers où il regarde (0 : le sud, z +)
PONT_O, PONT_E, RUE, COUR = [-9, 6, -1.5708, 0.26, 6.4], [-24, 6, 1.5708, 0.26, 6.4], [0.4, -30, 3.14, 0.2, 7], [-44, 4, 1.5708, 0.2, 7]
VUES = {
    'midi': ({'heure': 12, 'meteo': 'clair'}, RUE, 900), 'aprem': ({'heure': 16.6, 'meteo': 'clair'}, RUE, 900), 'dore': ({'heure': 17.6, 'meteo': 'clair'}, RUE, 900),
    'soir': ({'heure': 18.2, 'meteo': 'clair'}, RUE, 900), 'bleu': ({'heure': 18.7, 'meteo': 'clair'}, RUE, 900), 'nuit': ({'heure': 21, 'meteo': 'clair'}, RUE, 900),
    'aube': ({'heure': 5.7, 'meteo': 'clair'}, RUE, 900), 'matin': ({'heure': 6.6, 'meteo': 'clair'}, RUE, 900),
    'pluie': ({'heure': 14, 'meteo': 'averse'}, RUE, 1500), 'pluiesoir': ({'heure': 18, 'meteo': 'averse'}, RUE, 1500), 'apres': ({'heure': 17.8, 'apres': 20}, RUE, 1500), 'pluienuit': ({'heure': 21, 'meteo': 'averse'}, RUE, 1500),
    'pontsoir': ({'heure': 17.7, 'meteo': 'clair'}, PONT_O, 900), 'pontpluie': ({'heure': 15, 'meteo': 'averse'}, PONT_O, 1500), 'pontest': ({'heure': 17.7, 'apres': 20}, PONT_E, 1200), 'cour': ({'heure': 18.1, 'meteo': 'clair'}, COUR, 900),
}
with sync_playwright() as pw:
    b = Balade(pw, lieu=LIEU, compagnon=opt('--compagnon', 'kon'), perso=opt('--perso', 'fille'))
    p = b.p
    print('flaques :', p.evaluate("balade.vie ? [balade.vie.flaques.liste.length, Math.round(balade.vie.dureeFlaques) + ' ms'] : 'pas vivant'"))
    voulues = opt('--vues', ','.join(VUES)).split(',')
    if opt('--ou'): VUES = {'ici': (json.loads(opt('--essai', '{}')), (lambda q: q + [0.24, 6.4][len(q) - 3:])([float(v) for v in opt('--ou').split(',')]), int(opt('--attente', '900')))}; voulues = ['ici']
    p.evaluate("document.body.classList.add('photo')") if '--nu' in ARGS else None
    for nom in voulues:
        essai, (x, z, cap, tangage, distance), att = VUES[nom]
        r = p.evaluate("(o) => balade.vie.forcer({ gele: true, ...o })", essai)
        if r: print('refusé', r)
        b.aller(x, z, cap=cap)
        p.evaluate(f"Object.assign(balade.cam, {{ tangage: {tangage}, distance: {distance} }}); balade.camera.userData.place = false")
        p.wait_for_timeout(att)
        p.screenshot(path=str(SORTIE / f"{opt('--prefixe', '')}{nom}.png"))
        print(nom, p.evaluate("(() => { const E = balade.vie.E, R = balade.vie.R; return JSON.stringify({ h: +E.heure.toFixed(2), pluie: +E.pluie.toFixed(2), mouille: +E.mouille.toFixed(2), flaques: +E.flaques.toFixed(2), nuit: +R.nuit.toFixed(2), lampes: +R.lampes.toFixed(2), or: +R.or.toFixed(2) }); })()"))
    print('erreurs :', b.erreurs or 'aucune')
    b.nav.close()
