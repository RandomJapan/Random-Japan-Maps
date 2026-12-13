"""Le concours de fête (site/balade/concours.js) joué tout seul dans Edge sans fenêtre : on va au juge du rythme, on monte sur scène, et
l'on appuie aux bons moments (lus dans la page : la place des ronds, la jauge, les temps comptés), avec un peu de maladresse (--adresse,
de 0 : parfait, à 1 : n'importe quand). Affiche les textes, les notes, le classement, ce qui est gardé ; des photos (--photos dossier).
  python outils/balade/concours.py --lieu dogo [--compagnon kon] [--langue fr] [--tel] [--taille 844x390] [--photos dossier] [--adresse 0.2] [--fois 1]"""
import sys, random
from pathlib import Path
from playwright.sync_api import sync_playwright
from commun import Balade, opt, ARGS

sys.stdout.reconfigure(encoding='utf-8')
LIEU, COMP, LANGUE = opt('--lieu', 'dogo'), opt('--compagnon', 'kon'), opt('--langue', 'fr')
PHOTOS = Path(opt('--photos')) if opt('--photos') else None
ADRESSE, FOIS = float(opt('--adresse', '0.15')), int(opt('--fois', '1'))
if PHOTOS: PHOTOS.mkdir(parents=True, exist_ok=True)
random.seed(int(opt('--graine', '3')))

# le joueur automatique, dans la page : à chaque image il regarde la piste de l'épreuve et appuie (un appui = la touche E, ou le bouton A)
ROBOT = """(maladresse) => {
  const appuyer = () => { const b = document.querySelector('.bouton-a'); if (window.__tel && b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); else window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', key: 'e', bubbles: true })); };
  const etat = { faits: new WeakSet(), vise: null, pose: null, n: 0 };
  window.__robot = setInterval(() => {
    const p = document.querySelector('.epreuve');
    if (!p || p.hidden) return;
    const r = p.querySelector('.epreuve-piste.rythme'), j = p.querySelector('.epreuve-piste.jauge'), t = p.querySelector('.epreuve-piste.temps');
    const ecart = () => (Math.random() * 2 - 1) * maladresse;
    if (r) {
      // un rond qui arrive dans le cercle (18 % de la piste) : on appuie quand il y est, à peu près
      for (const i of r.querySelectorAll('i')) {
        if (etat.faits.has(i) || i.className) continue;
        const x = parseFloat(i.style.left);
        if (!etat.cibles) etat.cibles = new WeakMap();
        if (!etat.cibles.has(i)) etat.cibles.set(i, 18 + ecart() * 12);
        if (x <= etat.cibles.get(i)) { etat.faits.add(i); appuyer(); etat.n++; }
      }
    } else if (j) {
      // la jauge : on vise le haut (moins la maladresse), à la montée
      const plein = j.querySelector('.plein'), v = parseFloat(plein.style.width) || 0;
      if (etat.jauge !== j) { etat.jauge = j; etat.vise = 97 - Math.abs(ecart()) * 45; etat.avant = 0; etat.fait = false; }
      if (!etat.fait && v >= etat.vise && v >= etat.avant) { etat.fait = true; appuyer(); etat.n++; }
      etat.avant = v;
    } else if (t) {
      // le charme : on mesure l'écart entre « un » et « deux », et l'on appuie un écart après « trois »
      const dits = t.querySelectorAll('span.dit').length, now = performance.now();
      if (etat.temps !== t) { etat.temps = t; etat.t = []; etat.fait = false; }
      while (etat.t.length < dits) etat.t.push(now);
      if (!etat.fait && etat.t.length >= 3) {
        const e = (etat.t[2] - etat.t[0]) / 2;
        if (now >= etat.t[2] + e * (1 + ecart() * 0.6) - 12) { etat.fait = true; appuyer(); etat.n++; }
      }
    }
  }, 8);
}"""


def photo(b, nom):
    if PHOTOS: b.photo(PHOTOS / f"{nom}{'-tel' if b.tel else ''}.png", attente=30)


def choisir(b, i):
    if b.tel: b.p.locator('.dialogue-choix button').nth(i).dispatch_event('pointerdown')
    else: b.p.evaluate(f"document.querySelectorAll('.dialogue-choix button')[{i}].dispatchEvent(new PointerEvent('pointerdown', {{ bubbles: true }}))")


def concours(b, n):
    print(f'--- concours {n} : bulle =', repr(b.approcher('concours', 1.0)))
    b.a()
    vus, pris, notes = [], set(), None
    for _ in range(1500):
        b.p.wait_for_timeout(120)
        t = b.texte()
        if t and (not vus or vus[-1] != t):
            if vus and t.startswith(vus[-1]): vus[-1] = t
            else: vus.append(t)
        if b.p.evaluate("!document.querySelector('.dialogue-choix').hidden"):
            choisir(b, 0)
            continue
        e = b.p.evaluate("(() => { const p = document.querySelector('.epreuve'); if (!p || p.hidden) return null; const q = p.querySelector('.epreuve-piste'); return q.className.split(' ')[1]; })()")
        if e and e not in pris and b.p.evaluate("(() => { const p = document.querySelector('.epreuve'); return !!p.querySelector('i:not([class=\"\"]), .plein[style], span.dit'); })()"):
            b.p.wait_for_timeout(700 if e == 'rythme' else 250)
            pris.add(e)
            photo(b, f'concours-{n}-{e}')
        b.p.evaluate("(() => { const n = [...document.querySelectorAll('.concours-notes b')].map((x) => x.textContent); if (n.length) window.__notes = n; })()")
        liste = b.p.evaluate("[...document.querySelectorAll('.concours-liste li')].map((l) => l.textContent + (l.classList.contains('moi') ? ' ←' : ''))")
        if liste and 'liste' not in pris and not b.p.evaluate("document.querySelector('.arene.concours').hidden"):
            pris.add('liste')
            notes = liste
            b.p.wait_for_timeout(300)
            photo(b, f'concours-{n}-classement')
        if not b.p.evaluate("document.querySelector('.tampon-obtenu').hidden") and 'koban' not in pris:
            pris.add('koban')
            photo(b, f'concours-{n}-koban')
        if not b.p.evaluate("document.querySelector('.dialogue').hidden"): b.a()
        elif 'liste' in pris and b.p.evaluate("balade.etat.mode !== 'dialogue' && document.querySelector('.tampon-obtenu').hidden && document.querySelector('.arene.concours').hidden"): break
    else: print('   !!! le concours ne finit pas')
    for t in vus: print('   «', t.replace('\n', ' / ')[:200], '»')
    print('   classement :', notes)
    print('   notes :', b.p.evaluate("window.__notes || null"), '; gardé :', b.p.evaluate("localStorage.getItem('baladeRole')"), '; secrets :', b.p.evaluate("localStorage.getItem('baladeSecrets')"))


with sync_playwright() as pw:
    b = Balade(pw, compagnon=COMP, lieu=LIEU, taille=tuple(int(v) for v in opt('--taille', '1280x720').split('x')))
    if LANGUE != 'fr':
        b.p.goto(b.p.url.replace('langue=fr', f'langue={LANGUE}'))
        b.p.wait_for_function('window.__pret === true', timeout=90000)
        b.finir(quiet=True)
        b.p.evaluate("document.querySelector('.aide')?.classList.add('vue')")
    C = b.p.evaluate("(() => { const c = balade.monde().lieu.concours; return c && { x: c.x, z: c.z, cap: c.cap }; })()")
    print('concours du lieu :', C, '; installé :', b.p.evaluate("!!balade.monde().role.concours"))
    if C and PHOTOS:
        import math
        fx, fz = math.sin(C['cap']), math.cos(C['cap'])
        b.aller(C['x'] + fx * 9 + 3, C['z'] + fz * 9, (C['x'], C['z']))
        photo(b, 'concours-0-arrivee')
        b.cadrer((C['x'] + fx * 6.5 - 2.5, 2.4, C['z'] + fz * 6.5), (C['x'], 1.4, C['z']), 50)
        photo(b, 'concours-0-pres')
        b.p.evaluate('balade.jeu.cadrer(null)')
    b.p.evaluate(f'window.__tel = {str(b.tel).lower()}')
    b.p.evaluate(f'({ROBOT})({ADRESSE})')
    for n in range(1, FOIS + 1): concours(b, n)
    photo(b, 'concours-9-apres')
    b.p.evaluate("document.querySelector('.btn-carnet').click()")
    b.p.wait_for_timeout(600)
    print('carnet :', b.p.evaluate("[...document.querySelectorAll('.carnet-role')].map((e) => e.textContent)"))
    print('erreurs :', b.erreurs or 'aucune')
    b.fermer()
