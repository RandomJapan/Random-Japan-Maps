"""Le rôle du compagnon (sumo, concours de fête, talents en balade) reste-t-il caché au simple visiteur ? Pour chaque lieu qui déclare un rôle
(infos.role), le lieu est chargé deux fois : en simple visiteur (rien dans le navigateur) et en mode développeur. On lit ce qui est installé
(balade.monde().role), ce que le rôle ajoute au lieu (les endroits à talent, le rival, les trois juges), et les lignes du carnet (.carnet-role).
- Tant que ROLE_EN_ESSAI est vrai (balade.js) : le visiteur ne doit RIEN voir, le mode développeur doit tout voir.
- Après la sortie (ROLE_EN_ESSAI à false) : --sorti, le visiteur doit tout voir aussi.
    python -u outils/balade/role_visiteur.py [--seul a,b] [--sorti] [--port 8127]
Un lieu lui-même en mode développeur (EN_ESSAI) est refusé au visiteur : il est sauté pour lui."""
import re, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path(__file__).resolve().parent))
from commun import Balade, ARGS, opt

RACINE = Path(__file__).resolve().parents[2] / 'site' / 'balade'
moteur = (RACINE / 'balade.js').read_text(encoding='utf-8')
LIEUX = re.findall(r"^import \* as (\w+) from '\./\w+\.js", moteur, re.M) or []
ESSAI = re.search(r"const EN_ESSAI = \[([^\]]*)\]", moteur)
ESSAI = re.findall(r"'(\w+)'", ESSAI.group(1)) if ESSAI else []
SEUL = [x for x in opt('--seul', '').split(',') if x]
SORTI = '--sorti' in ARGS

LIRE = """(() => {
  const M = balade.monde(), L = M.lieu, r = M.role || {};
  const ids = (t) => (t || []).map((x) => x.id);
  return {
    lieu: L.id || null,
    declare: { sumo: !!L.sumo, concours: !!L.concours, talents: (L.talents || []).length },
    installe: { sumo: !!r.sumo, concours: !!r.concours, talents: !!r.talents },
    endroits: ids(L.interactions).filter((i) => /^talent-/.test(i)),
    gens: ids(L.passants).filter((i) => /^(juge|lutteu|rival)/i.test(i) || /Rythme|Saut|Charme/.test(i)),
  };
})()"""


def lire(pw, lieu, visiteur):
    if visiteur: ARGS.append('--visiteur')
    try:
        b = Balade(pw, lieu=lieu, port=int(opt('--port', 8123)))
    finally:
        if visiteur: ARGS.remove('--visiteur')
    charge = b.p.evaluate("new URLSearchParams(location.search).get('lieu')")
    e = b.p.evaluate(LIRE)
    b.p.evaluate("document.querySelector('.btn-carnet').click()")
    b.p.wait_for_timeout(500)
    e['carnet'] = b.p.evaluate("[...document.querySelectorAll('.carnet-role')].map((x) => x.textContent)")
    e['erreurs'] = list(b.erreurs)
    b.fermer()
    return e


def rien(e): return not any(e['installe'].values()) and not e['endroits'] and not e['gens'] and not e['carnet']


def tout(e, jeu, n):
    return e['installe'][jeu] and e['installe']['talents'] and len(e['endroits']) == n and len(e['gens']) >= (1 if jeu == 'sumo' else 3) and len(e['carnet']) >= 2


fautes = []
with sync_playwright() as pw:
    for lieu in LIEUX:
        if SEUL and lieu not in SEUL: continue
        source = (RACINE / f'{lieu}.js').read_text(encoding='utf-8')
        m = re.search(r"role: \{ jeu: '(\w+)', talents: \[([^\]]*)\] \}", source)
        if not m:
            print(f'{lieu:12} : aucun rôle déclaré')
            continue
        jeu, n = m.group(1), len(re.findall(r"'\w+'", m.group(2)))
        dev = lire(pw, lieu, False)
        ok_dev = tout(dev, jeu, n) and not dev['erreurs']
        ligne = f"{lieu:12} {jeu:8} dév. : {'tout y est' if ok_dev else 'IL MANQUE : ' + str(dev)}"
        if not ok_dev: fautes.append(f'{lieu} (mode développeur)')
        if lieu in ESSAI:
            ligne += ' ; visiteur : lieu en mode développeur, refusé'
        else:
            vis = lire(pw, lieu, True)
            ok_vis = (tout(vis, jeu, n) if SORTI else rien(vis)) and not vis['erreurs']
            ligne += f" ; visiteur : {('tout y est' if SORTI else 'rien de visible') if ok_vis else 'FAUTE : ' + str(vis)}"
            if not ok_vis: fautes.append(f'{lieu} (visiteur)')
        print(ligne, flush=True)
print('\nfautes :', fautes or 'aucune')
sys.exit(1 if fautes else 0)
