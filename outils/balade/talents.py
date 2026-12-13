"""Les talents en balade (site/balade/talents.js) essayés tout seuls dans Edge sans fenêtre : pour chaque endroit du lieu, on y va d'abord
avec un autre compagnon (on doit lire ce qu'il faudrait), puis avec le bon (il use de son talent et trouve) ; ce qui est gardé passe d'un
compagnon au suivant, pour voir le koban à la dernière trouvaille et la ligne du carnet.
  python outils/balade/talents.py --lieu isaniwa [--langue fr] [--tel] [--taille 844x390] [--photos dossier] [--seul kon]"""
import sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright
from commun import Balade, opt, ARGS

sys.stdout.reconfigure(encoding='utf-8')
LIEU, LANGUE, SEUL = opt('--lieu', 'isaniwa'), opt('--langue', 'fr'), opt('--seul')
PHOTOS = Path(opt('--photos')) if opt('--photos') else None
if PHOTOS: PHOTOS.mkdir(parents=True, exist_ok=True)
TAILLE = tuple(int(v) for v in opt('--taille', '1280x720').split('x'))
AUTRE = {'kon': 'pon', 'pon': 'kon', 'chapu': 'gao', 'gao': 'chapu', 'fuwa': 'saya', 'saya': 'fuwa'}


def photo(b, nom, attente=50):
    if PHOTOS: b.photo(PHOTOS / f"{nom}{'-tel' if b.tel else ''}.png", attente=attente)


def ouvrir(pw, compagnon, stockage):
    b = Balade(pw, compagnon=compagnon, lieu=LIEU, taille=TAILLE, stockage=stockage)
    if LANGUE != 'fr':
        b.p.goto(b.p.url.replace('langue=fr', f'langue={LANGUE}'))
        b.p.wait_for_function('window.__pret === true', timeout=90000)
        b.finir(quiet=True)
        b.p.evaluate("document.querySelector('.aide')?.classList.add('vue')")
    return b


def lire(b, nom=None, max_tours=260):
    """Appuie jusqu'à la fin de ce qui se dit ; rend les textes vus. nom : des photos pendant que le compagnon agit."""
    vus, calme, pris = [], 0, set()
    for i in range(max_tours):
        b.p.wait_for_timeout(120)
        t = b.texte()
        actif = b.p.evaluate("!!balade.monde().role.talents?.actif")
        if t and (not vus or vus[-1] != t): vus.append(t)
        ouvert = not b.p.evaluate("document.querySelector('.dialogue').hidden")
        if nom and actif and not ouvert and len(pris) < 4 and i % 3 == 0:
            pris.add(i)
            photo(b, f'{nom}-geste{len(pris)}', attente=0)
        if nom and not b.p.evaluate("document.querySelector('.tampon-obtenu').hidden") and 'koban' not in pris:
            pris.add('koban')
            photo(b, f'{nom}-koban', attente=600)
        if ouvert:
            if nom and actif and 'trouve' not in pris and len(vus) >= 3:
                pris.add('trouve')
                photo(b, f'{nom}-trouve')
            b.a()
            calme = 0
        elif not actif and b.p.evaluate("balade.etat.mode !== 'dialogue' && document.querySelector('.tampon-obtenu').hidden"):
            calme += 1
            if calme > 6: break
        else: b.a() if not b.p.evaluate("document.querySelector('.tampon-obtenu').hidden") else None
    else: print('   !!! cela ne finit pas')
    return vus


with sync_playwright() as pw:
    garde, erreurs = {}, []
    b = ouvrir(pw, 'kon', None)
    endroits = b.p.evaluate("(balade.monde().lieu.talents || []).map((q) => ({ id: q.id, x: q.x, z: q.z }))")
    print('talents du lieu :', endroits, '; installés :', b.p.evaluate("!!balade.monde().role.talents"))
    if PHOTOS and '--vues' in ARGS:
        # chaque endroit vu de deux côtés, d'un peu loin (est-il visible, bien posé, hors du passage ?)
        for q in endroits:
            y = b.p.evaluate(f"balade.monde().lieu.monde.hauteur({q['x']}, {q['z']})")
            for i, (dx, dz) in enumerate([(4.5, 4.5), (-4.5, 4.5), (0, -6)]):
                b.cadrer((q['x'] + dx, y + 2.6, q['z'] + dz), (q['x'], y + 0.9, q['z']), 50)
                photo(b, f"vue-{q['id']}-{i}", attente=350)
        b.p.evaluate('balade.jeu.cadrer(null)')
    b.fermer()
    if '--vues' in ARGS: sys.exit()
    for q in endroits:
        if SEUL and q['id'] != SEUL: continue
        e, nom = q['id'], f"talent-{q['id']}"
        # avec un autre compagnon : ce qu'il faudrait
        b = ouvrir(pw, AUTRE[e], garde)
        bulle = b.approcher(nom, 1.0)
        photo(b, f'{nom}-0-autre', attente=300)
        b.a()
        vus = lire(b)
        print(f'--- {e} avec {AUTRE[e]} : bulle {bulle!r}')
        for t in vus: print('   «', t.replace('\n', ' / ')[:200], '»')
        if json.loads(b.p.evaluate("localStorage.getItem('baladeRole')") or '{}').get('talents') != json.loads(garde.get('baladeRole') or '{}').get('talents'):
            print('   !!! quelque chose a été gardé avec le mauvais compagnon :', b.p.evaluate("localStorage.getItem('baladeRole')"))
        garde['baladeRole'] = b.p.evaluate("localStorage.getItem('baladeRole')") or garde.get('baladeRole') or '{}'
        erreurs += b.erreurs
        b.fermer()
        # avec le bon : il trouve
        b = ouvrir(pw, e, garde)
        bulle = b.approcher(nom, 1.0)
        photo(b, f'{nom}-1-avant', attente=300)
        b.a()
        vus = lire(b, nom)
        print(f'--- {e} avec {e} : bulle {bulle!r}')
        for t in vus: print('   «', t.replace('\n', ' / ')[:200], '»')
        photo(b, f'{nom}-9-apres', attente=500)
        encore = b.p.evaluate(f"(() => {{ const i = balade.monde().lieu.interactions.find((k) => k.id === {nom!r}); return !i.si || i.si(); }})()")
        for k in ('baladeRole', 'baladeSecrets'):
            v = b.p.evaluate(f"localStorage.getItem({k!r})")
            if v: garde[k] = v
        print('   gardé :', garde.get('baladeRole'), '; secrets :', garde.get('baladeSecrets'), '; encore proposé :', encore)
        erreurs += b.erreurs
        b.fermer()
    # le carnet
    b = ouvrir(pw, 'kon', garde)
    b.p.evaluate("document.querySelector('.btn-carnet').click()")
    b.p.wait_for_timeout(600)
    print('carnet :', b.p.evaluate("[...document.querySelectorAll('.carnet-role')].map((e) => e.textContent)"))
    photo(b, 'talents-9-carnet')
    erreurs += b.erreurs
    b.fermer()
    print('erreurs :', erreurs or 'aucune')
