"""La rencontre du pont (yokai.js, 2026-12-23), jouée image par image (?demo) : le kappa, puis les cas où elle ne doit pas avoir lieu.
  python -X utf8 -u outils/balade/rencontre.py nagoro DOSSIER --port 8127 [--cas arret,fuite,carte,dialogue,sec,regard,double] [--compagnon kon] [--tel]
arret : le joueur s'arrête (la scène entière) ; fuite : il court ; ignore : il traverse en marchant sans s'arrêter ; dialogue : il ouvre la grande carte ; sec : une journée claire (Kon seul regarde la rivière) ; double : la
même zone aussitôt après (rien ne doit revenir).
Les deux autres (rencontres.js) : iiyama --temps "heure=21&meteo=neige" --ou=14,-42,3.1416 ; beppu --temps "heure=17&apres=5" --ou=41,2,0."""
import json, sys
from pathlib import Path
from commun import Balade, opt, sync_playwright, ARGS, PORT, TEL

LIEU, D = ARGS[0], Path(ARGS[1]); D.mkdir(parents=True, exist_ok=True)
X0, Z0, CAP = [float(v) for v in (opt('--ou') or next((a[5:] for a in ARGS if a.startswith('--ou=')), '-10,6,-1.5708')).split(',')]
def ouvrir(pw, params):
    b = Balade(pw, lieu=LIEU, compagnon=opt('--compagnon', 'kon'), perso=opt('--perso', 'fille')); p = b.p
    p.goto(f"http://localhost:{PORT}/balade/?lieu={LIEU}&perso={opt('--perso', 'fille')}&langue=fr&compagnon={opt('--compagnon', 'kon')}&demo&{params}")
    p.wait_for_function('window.__pret === true', timeout=60000)
    p.evaluate("""() => { document.querySelector('.aide')?.classList.add('vue'); window.__va = (t, codes, voir) => { const out = []; for (let k = 0; k < Math.round(t * 30); k++) { __pas(1 / 30, codes || []); if (voir) voir(k / 30, out); } return out; }; }""")
    LAC = opt('--lacet', '0')
    p.evaluate(f"""() => {{ const M = balade.monde(), e = balade.etat; e.x = {X0}; e.z = {Z0}; e.cap = {CAP}; e.y = M.lieu.monde.hauteur(e.x, e.z, 1); balade.cam.lacet = e.cap + Math.PI + {LAC}; balade.cam.tangage = 0.3; balade.cam.distance = {opt('--dist', '6.4')}; balade.camera.userData.place = false;
      const r = balade.renard; r.x = e.x - Math.sin(e.cap) * 1.1; r.z = e.z + 0.9; r.y = e.y; }}""")
    return b, p
etat = "(() => { const V = balade.vie, S = V.kappa.S, r = balade.renard; return `${S.etape} ${S.t.toFixed(1)} · tirages ${JSON.stringify(V.tirage.T)} · regard ${V.regard.t.toFixed(1)} éveil ${V.regard.eveil.toFixed(2)} · joueur ${balade.etat.x.toFixed(1)},${balade.etat.z.toFixed(1)}`; })()"
with sync_playwright() as pw:
    for cas in opt('--cas', 'arret,ignore,fuite,dialogue,sec').split(','):
        b, p = ouvrir(pw, opt('--sec', 'heure=18.1&meteo=clair') + '&graine=5' if cas == 'sec' else opt('--temps', 'heure=18.05&apres=20') + '&graine=5&rencontre=non')
        p.evaluate("async () => { __va(0.3); for (let k = 0; k < 60 && balade.etat.mode !== 'jeu'; k++) { __appuyer(); __va(0.4); await new Promise((ok) => setTimeout(ok, 5)); } }")
        print('==', cas)
        if cas != 'sec': p.evaluate("__va(1); balade.vie.forcer({ rencontre: true })")
        if cas == 'dialogue': pass
        if cas in ('arret', 'sec', 'double'):
            der = ''
            for k in range(int(float(opt('--duree', '15' if cas != 'sec' else '9')) * 2)):
                p.evaluate("__va(0.5)")
                e = p.evaluate(etat); ee = e.split(' ')[0]
                if ee != der or cas == 'sec' and k in (3, 6, 9, 12): print(f'  {k / 2 + 0.5:.1f} s', e); der = ee
                if k % 2 == 1 or cas == 'sec': p.screenshot(path=str(D / f'{cas}-{k / 2 + 0.5:04.1f}.png'))
            print('  étapes :', p.evaluate("balade.vie.kappa.S.journal"))
        elif cas in ('fuite', 'ignore'):
            p.evaluate(f"__va(4.5, ['ArrowUp'{', \"ShiftLeft\"' if cas == 'fuite' else ''}])"); print('  ', p.evaluate(etat)); p.screenshot(path=str(D / f'{cas}.png'))
            print('  étapes :', p.evaluate("balade.vie.kappa.S.journal"))
        elif cas == 'dialogue':
            # (la grande carte s'ouvre au beau milieu : le jeu passe avant, il plonge ; refermée, rien ne recommence)
            p.evaluate("__va(3.4)"); print('  ', p.evaluate(etat)); p.locator('.mini-carte, .minicarte, .mc').first.dispatch_event('click') if p.locator('.mini-carte, .minicarte, .mc').count() else p.keyboard.press('KeyM')
            p.evaluate("__va(1.2)"); print('   carte ouverte :', p.evaluate("balade.etat.mode"), p.evaluate(etat)); p.screenshot(path=str(D / 'dialogue.png'))
            print('  étapes :', p.evaluate("balade.vie.kappa.S.journal"))
        print('  erreurs :', b.erreurs or 'aucune'); b.nav.close()
