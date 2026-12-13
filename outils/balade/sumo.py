"""Le sumo des compagnons (site/balade/sumo.js) joué tout seul dans Edge sans fenêtre : on va au rival, on accepte le duel, on choisit à
chaque tour la technique qui bat ce que le compagnon d'en face annonce (à la revanche, quand il hésite entre deux sortes : celle des deux
qui bat l'autre, qui ne perd jamais), jusqu'à la fin ; puis la revanche. Affiche les textes, prend des photos (--photos dossier), vérifie
ce qui est gardé (le niveau battu, le koban), et à chaque tour que le panneau est du même côté que la scène (le nom et le pion du
compagnon du joueur du côté de l'image où il lutte ; « !!! côtés » sinon).
  python outils/balade/sumo.py --lieu isaniwa [--compagnon kon] [--langue fr] [--tel] [--taille 844x390] [--photos dossier] [--perdre] [--duels 2]
--perdre : on choisit exprès ce qui perd, pour voir la défaite."""
import sys, json, random
from pathlib import Path
from playwright.sync_api import sync_playwright
from commun import Balade, opt, ARGS

sys.stdout.reconfigure(encoding='utf-8')
LIEU, COMP, LANGUE = opt('--lieu', 'isaniwa'), opt('--compagnon', 'kon'), opt('--langue', 'fr')
PHOTOS = Path(opt('--photos')) if opt('--photos') else None
PERDRE, DUELS = '--perdre' in ARGS, int(opt('--duels', '2'))
if PHOTOS: PHOTOS.mkdir(parents=True, exist_ok=True)
random.seed(int(opt('--graine', '7')))

# ce que bat chaque sorte ; le nom des sortes dans le texte du tour (il doit y être en toutes lettres : c'est ce que lit le joueur)
BAT = {'charge': 'ruse', 'ruse': 'garde', 'garde': 'charge'}
NOMS = {'fr': {'Charge': 'charge', 'Ruse': 'ruse', 'Garde': 'garde'}, 'en': {'Charge': 'charge', 'Trick': 'ruse', 'Guard': 'garde'}, 'ja': {'つっこみ': 'charge', 'わざ': 'ruse', 'まもり': 'garde'}}[LANGUE]
# la scène et le panneau du même côté ? (l'abscisse à l'écran des deux compagnons ; celle de leurs noms et de leurs pions dans le panneau)
COTES = """(() => { const M = balade.monde(), cam = balade.camera, x = (e) => M.compagnons[e].objet.position.clone().project(cam).x;
  const lui = Object.keys(M.compagnons).find((e) => e !== %r && M.compagnons[e].objet.visible), g = (q) => { const b = document.querySelector(q).getBoundingClientRect(); return b.left + b.width / 2; };
  return { scene: Math.sign(x(%r) - x(lui)), noms: Math.sign(g('.arene-noms .moi b') - g('.arene-noms .lui b')), pions: Math.sign(g('.arene-pion.moi') - g('.arene-pion.lui')), lui }; })()""" % (COMP, COMP)


def photo(b, nom):
    if PHOTOS: b.photo(PHOTOS / f"{nom}{'-tel' if b.tel else ''}.png", attente=50)


def choisir(b, i):
    """Appuie sur l'option i du menu."""
    if b.tel: b.p.locator('.dialogue-choix button').nth(i).dispatch_event('pointerdown')
    else: b.p.evaluate(f"document.querySelectorAll('.dialogue-choix button')[{i}].dispatchEvent(new PointerEvent('pointerdown', {{ bubbles: true }}))")


def menu(b):
    return b.p.evaluate("document.querySelector('.dialogue-choix').hidden ? null : [...document.querySelectorAll('.dialogue-choix button')].map((x) => x.textContent)")


def duel(b, n):
    print(f'--- duel {n} : bulle =', repr(b.approcher('sumo', 1.0)))
    b.a()
    tours, fin, vus, photos = 0, None, [], set()
    for _ in range(900):
        b.p.wait_for_timeout(150)
        t = b.texte()
        if t and (not vus or vus[-1] != t):
            vus.append(t)
            print('   «', t.replace('\n', ' / ')[:170], '»')
        m = menu(b)
        if m:
            if len(m) == 2:  # oui / non
                choisir(b, 0)
                continue
            # un tour : ce que le rival laisse voir
            tours += 1
            signe = (b.p.evaluate("document.querySelector('.arene').dataset.signe") or '').split()
            dit = sorted(g for nom, g in NOMS.items() if nom in t)
            if sorted(signe) != dit: print(f'   !!! le texte du tour ne nomme pas ce que le rival prépare : {signe} / {t!r}')
            elan = b.p.evaluate("document.querySelectorAll('.arene-noms .moi .arene-elan i.plein').length")
            c = b.p.evaluate(COTES)
            if not (c['scene'] == c['noms'] == c['pions']): print('   !!! côtés : scène', c['scene'], '; noms', c['noms'], '; pions', c['pions'])
            elif tours == 1: print('   côtés : le compagnon du joueur est à', 'droite' if c['scene'] > 0 else 'gauche', 'dans la scène et dans le panneau')
            if tours == 1 and not b.tel:
                # les quatre techniques sont en deux colonnes : droite, bas, gauche, haut font le tour des quatre cases
                actif = "[...document.querySelectorAll('.dialogue-choix button')].findIndex((x) => x.classList.contains('actif'))"
                tour = [b.p.evaluate(actif)]
                for k in ('ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'):
                    b.p.keyboard.press(k)
                    tour.append(b.p.evaluate(actif))
                print('   flèches :', 'le tour des quatre cases' if tour == [0, 1, 3, 2, 0] else f'!!! {tour}')
            if len(signe) == 1:
                cible = signe[0]
                bon = next(g for g, v in BAT.items() if v == cible)       # la sorte qui bat celle du rival
                if PERDRE: bon = BAT[cible]                                 # … ou celle qu'elle bat
            elif len(signe) == 2:
                # il hésite : celle des deux qui bat l'autre ne perd jamais (égalité ou victoire) ; pour perdre, l'autre
                sure = next(g for g in signe if BAT[g] in signe)
                cible, bon = '/'.join(signe), (next(g for g in signe if g != sure) if PERDRE else sure)
            else:
                cible, bon = None, random.choice(list(BAT))
                print('   !!! rien d’annoncé')
            i = ['charge', 'ruse', 'garde'].index(bon)
            # (la botte secrète, si l'élan est plein et qu'elle est de la bonne sorte : son nom de sorte n'est pas dans le bouton, on l'essaie au 4e tour)
            if tours == 1: photo(b, f'sumo-{n}-menu')
            if tours == 4 and not PERDRE and elan >= 3: i = 3
            if tours == 2 and elan < 3 and 'refus' not in photos:
                # (sans élan : la botte est refusée, et le menu revient)
                photos.add('refus')
                choisir(b, 3)
                b.p.wait_for_timeout(500)
                print('   botte sans élan →', repr(b.texte()))
                for _ in range(8):
                    if menu(b): break
                    b.a()
                    b.p.wait_for_timeout(350)
                m = menu(b)
                assert m and len(m) == 4, 'le menu doit revenir après le refus'
            print(f'   tour {tours} : élan {elan}, vu {cible} → {m[i]!r}')
            choisir(b, i)
            b.p.wait_for_timeout(450)
            if tours <= 3: photo(b, f'sumo-{n}-tour{tours}')
            continue
        if not b.p.evaluate("document.querySelector('.tampon-obtenu').hidden") and 'koban' not in photos:
            photos.add('koban')
            photo(b, f'sumo-{n}-koban')
        if not b.p.evaluate("document.querySelector('.dialogue').hidden"):
            if any(k in t for k in ['a gagné', 'wins', 'かち']) and 'fin' not in photos:
                photos.add('fin')
                fin = t
                photo(b, f'sumo-{n}-fin')
            b.a()
        elif tours and b.p.evaluate("balade.etat.mode !== 'dialogue' && document.querySelector('.tampon-obtenu').hidden && document.querySelector('.arene').hidden"): break
    else: print('   !!! le duel ne finit pas')
    mot = b.p.evaluate("document.querySelector('.arene-mot')?.textContent")
    print(f'   fin : {fin!r} en {tours} tours ; gardé :', b.p.evaluate("localStorage.getItem('baladeRole')"), '; secrets :', b.p.evaluate("localStorage.getItem('baladeSecrets')"))
    return fin, tours


with sync_playwright() as pw:
    b = Balade(pw, compagnon=COMP, lieu=LIEU, taille=tuple(int(v) for v in opt('--taille', '1280x720').split('x')))
    if LANGUE != 'fr':
        b.p.goto(b.p.url.replace('langue=fr', f'langue={LANGUE}'))
        b.p.wait_for_function('window.__pret === true', timeout=90000)
        b.finir(quiet=True)
        b.p.evaluate("document.querySelector('.aide')?.classList.add('vue')")
    S = b.p.evaluate("(() => { const s = balade.monde().lieu.sumo; return s && { x: s.x, z: s.z, cap: s.cap, cote: s.cote }; })()")
    print('sumo du lieu :', S, '; installé :', b.p.evaluate("!!balade.monde().role.sumo"))
    if S and PHOTOS:
        # le cercle vu par le joueur qui arrive, et de près
        import math
        nx, nz = math.cos(S['cap']) * S['cote'], -math.sin(S['cap']) * S['cote']
        b.aller(S['x'] + nx * 6, S['z'] + nz * 6, (S['x'], S['z']))
        photo(b, 'sumo-0-arrivee')
        b.cadrer((S['x'] + nx * 3.2 - 1.5, b.pos()[2] + 1.5, S['z'] + nz * 3.2), (S['x'] + 0.8, b.pos()[2] + 0.5, S['z']), 50)
        photo(b, 'sumo-0-pres')
        b.p.evaluate('balade.jeu.cadrer(null)')
    for n in range(1, DUELS + 1): duel(b, n)
    photo(b, 'sumo-9-apres')
    # le carnet : la ligne du sumo du lieu
    b.p.evaluate("document.querySelector('.btn-carnet').click()")
    b.p.wait_for_timeout(600)
    print('carnet :', b.p.evaluate("[...document.querySelectorAll('.carnet-role')].map((e) => e.textContent)"))
    photo(b, 'sumo-9-carnet')
    print('erreurs :', b.erreurs or 'aucune')
    b.fermer()
