# -*- coding: utf-8 -*-
"""Les captures « avant / après » de la refonte graphique (2026-12-22), toujours aux mêmes endroits, à la même taille, dans le même style.
    python -X utf8 outils/balade/refonte.py DOSSIER reperes            les quatre vues de référence (village, neige, dunes, sources), comme les captures du propriétaire
    python -X utf8 outils/balade/refonte.py DOSSIER persos             l'héroïne, le garçon, la factrice de Nagoro, Kon : de face, de trois quarts, de profil, de dos
    python -X utf8 outils/balade/refonte.py DOSSIER course [--lieu nagoro] [--compagnon kon] [--allure course|marche]   seize instants d'un pas, de profil
    python -X utf8 outils/balade/refonte.py DOSSIER gestes LIEU:ID[,LIEU:ID…]   une action complète, d'un bout à l'autre (on appuie trois fois de suite) : ses images, combien de fois
                                                                       elle a eu lieu, si le joueur reprend la main ; --interrompre : on marche pendant le geste
    python -X utf8 outils/balade/refonte.py DOSSIER passants LIEU[,LIEU]    tous les habitants d'un lieu, un par un (trois quarts, profil en marchant, dos)
    python -X utf8 outils/balade/refonte.py DOSSIER animaux LIEU[,LIEU]      les animaux du décor, les daims et Bunbuku, un de chaque espèce, de quatre côtés (et leurs triangles)
    python -X utf8 outils/balade/refonte.py DOSSIER tenues [--places tete,dos]   chaque pièce de tenue sur les deux voyageurs, debout et en course
    python -X utf8 outils/balade/refonte.py DOSSIER poses LIEU[,LIEU]        les habitants assis, à genoux, qui pêchent, dansent, balaient… à leur place
    python -X utf8 outils/balade/refonte.py DOSSIER corps [--habit yukata]   le voyageur assis, à cheval, en barque, qui danse, et chaque geste
Options : --style doux|encre (doux), --port 8127 (le serveur « balade-essais » : plusieurs onglets à la fois), --lieux village,neige (seulement celles-là), --tenue 'fille={"tete":"…"}',
--essai DOSSIER2 (les .js de DOSSIER2, rangés comme dans site/, remplacent ceux du site pour cette page seulement : essayer sans rien changer à ce qui est servi).
Chaque commande écrit ses images et une planche dans DOSSIER. Plusieurs onglets travaillent ensemble."""
import sys, json, asyncio, math, re
from pathlib import Path
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw, ImageFont
sys.stdout.reconfigure(encoding='utf-8')
ARGS = sys.argv[1:]
def opt(n, d=None): return ARGS[ARGS.index(n) + 1] if n in ARGS else d
if len(ARGS) < 2: sys.exit(__doc__)
DOSSIER, QUOI = Path(ARGS[0]), ARGS[1]
PORT, STYLE = opt('--port', '8127'), opt('--style', 'doux')
ESSAI = opt('--essai')
DOSSIER.mkdir(parents=True, exist_ok=True)
X_D, Z_D = 100.0, -40.0  # (la crête de la grande dune)
# nom : (lieu, compagnon, le voyageur [x, z, cap], le compagnon [x, z, cap], la caméra de > vers, champ). (y : au-dessus du sol à cet endroit)
VUES = {
    'village': ('nagoro', 'fuwa', (-0.6, -1.4, math.pi), (6.0, 6.0, 0), (2.9, 3.4, -13.0), (-0.9, 0.3, -0.5), 50),
    'neige': ('iiyama', 'fuwa', (0.0, -26.0, math.pi), (1.1, -24.6, 2.6), (0.0, 5.2, -17.6), (0.0, 0.3, -30.5), 50),
    'dunes': ('tottori', 'kon', (X_D, Z_D, 0.9), (X_D + 1.2, Z_D + 0.8, 0.9), (X_D + 5.4, 3.4, Z_D + 4.6), (X_D - 6, 0.4, Z_D - 5.2), 50),
    'sources': ('aogashima', 'gao', (-35.6, -21.5, 3.0), (-36.7, -20.6, 3.0), (-34.6, 2.3, -30.6), (-35.2, 1.1, -21.0), 50),
}
PLACER = """([V, C]) => { const M = balade.monde(), e = balade.etat, r = balade.renard, H = (x, z) => M.lieu.monde.hauteur(x, z);
  Object.assign(e, { x: V[0], z: V[1], cap: V[2], vx: 0, vz: 0, vitesse: 0, mode: 'gele' }); e.y = H(e.x, e.z); if (C) Object.assign(r, { x: C[0], z: C[1], cap: C[2], vitesse: 0 }), r.y = H(r.x, r.z); return [e.x, e.y, e.z]; }"""
SANS = '.aide, .rappel-compagnon, .bulle-action, .titre, .boutons-haut, .joystick, .bouton-a, .rappel-compagnon, .mini-carte { display: none !important; }'

async def charger(p, url, stockage):
    """Ouvre la page avec ce qu'il faut dans la mémoire du navigateur ; un chargement raté se recommence (trois fois)."""
    casse = []; p.on('pageerror', lambda e: casse.append(str(e)[:200]))
    for essai in range(3):
        try:
            await p.goto(url, timeout=20000); await p.evaluate("(m) => { localStorage.clear(); for (const [k, v] of Object.entries(m)) localStorage.setItem(k, v); }", {'modeDev': 'oui', 'baladeYakushima': 'oui', **(stockage or {})})
            await p.goto(url, timeout=20000); 
            for _ in range(200):
                if await p.evaluate('window.__pret === true'): return
                if casse: raise SystemExit('la page ne démarre pas : ' + casse[0])
                await p.wait_for_timeout(200)
            raise TimeoutError('la page ne répond pas')
        except Exception as e:
            if essai == 2: raise
            print('   (chargement raté, on recommence :', str(e)[:80].replace(chr(10), ' '), ')')

def servir(f):
    genre = {'.css': 'text/css', '.html': 'text/html'}.get(f.suffix, 'application/javascript')
    async def rep(r): await r.fulfill(body=f.read_text(encoding='utf-8'), content_type=genre)
    return rep

async def remplacer(ctx):
    """--essai : les fichiers .js, .css et index.html du dossier d'essai prennent la place de ceux du site, pour cette page seulement."""
    for f in (Path(ESSAI).rglob('*.*') if ESSAI else []):
        chemin = f.relative_to(ESSAI).as_posix()
        if f.name == 'index.html': await ctx.route(re.compile(r'^https?://[^/]+/' + re.escape(chemin[:-10]) + r'(\?.*)?$'), servir(f))
        elif f.suffix in ('.js', '.css'): await ctx.route('**/' + chemin + '*', servir(f))

async def ouvrir(nav, lieu, compagnon='kon', perso='fille', taille=(1600, 786), stockage=None):
    ctx = await nav.new_context(viewport={'width': taille[0], 'height': taille[1]}); p = await ctx.new_page()
    await remplacer(ctx)
    p.on('pageerror', lambda e: print('ERREUR page :', e))
    p.on('console', lambda m: print('console :', m.text[:300]) if m.type in ('error', 'warning') and 'supported source' not in m.text and 'GPU stall' not in m.text else None)
    url = f'http://localhost:{PORT}/balade/?lieu={lieu}&perso={perso}&langue=fr&compagnon={compagnon}&style={STYLE}'
    await charger(p, url, stockage)
    for _ in range(60):
        await p.wait_for_timeout(120)
        if await p.evaluate("balade.etat.mode !== 'dialogue' && document.querySelector('.dialogue').hidden"): break
        await p.keyboard.press('Enter' if await p.evaluate("!document.querySelector('.dialogue-choix').hidden") else 'KeyE')
    await p.add_style_tag(content=SANS)
    return p

def planche(ims, sortie, col, larg):
    w0, h0 = ims[0][1].size; H = round(h0 * larg / w0); lig = math.ceil(len(ims) / col)
    P = Image.new('RGB', (col * larg + (col - 1) * 6, lig * H + (lig - 1) * 6), '#1e1e1e'); d = ImageDraw.Draw(P); police = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 18)
    for i, (nom, im) in enumerate(ims):
        x, y = (i % col) * (larg + 6), (i // col) * (H + 6)
        P.paste(im.resize((larg, H), Image.LANCZOS), (x, y)); d.rectangle([x, y, x + 12 + d.textlength(nom, font=police), y + 26], fill='#000'); d.text((x + 6, y + 3), nom, fill='#ffe066', font=police)
    P.save(sortie, quality=90); print(sortie, P.size)

async def reperes(nav):
    noms = [n for n in VUES if n in (opt('--lieux') or ','.join(VUES)).split(',')]
    async def une(nom):
        lieu, comp, V, C, de, vers, champ = VUES[nom]
        p = await ouvrir(nav, lieu, comp)
        await p.evaluate(PLACER, [V, C])
        H = await p.evaluate("([a, b]) => { const m = balade.monde().lieu.monde; return [m.hauteur(a[0], a[2]), m.hauteur(b[0], b[2])]; }", [de, vers])
        await p.evaluate("(c) => balade.jeu.cadrer(c)", {'de': [de[0], de[1] + H[0], de[2]], 'vers': [vers[0], vers[1] + H[1], vers[2]], 'champ': champ})
        await p.wait_for_timeout(2500)
        await p.screenshot(path=str(DOSSIER / f'repere-{nom}.png'))
        await p.context.close()
    await asyncio.gather(*[une(n) for n in noms])
    planche([(n, Image.open(DOSSIER / f'repere-{n}.png').convert('RGB')) for n in noms], DOSSIER / 'reperes.jpg', 2, 1000)

ANGLES = [('face', 0), ('trois quarts', 0.75), ('profil', math.pi / 2), ('dos', math.pi)]
async def demo(nav, perso, taille, compagnon='kon'):
    """La balade en ?demo : le temps n'avance que quand on le dit (window.__pas), donc deux captures prises à des mois d'écart sont comparables."""
    ctx = await nav.new_context(viewport={'width': taille[0], 'height': taille[1]}); p = await ctx.new_page()
    p.on('pageerror', lambda e: print('ERREUR page :', e))
    await charger(p, f'http://localhost:{PORT}/balade/?lieu={opt("--lieu", "nagoro")}&perso={perso}&langue=fr&compagnon={compagnon}&style={STYLE}&demo', {'baladeTenue': opt('--tenue')} if opt('--tenue') else None)
    await p.add_style_tag(content=SANS)
    return p

async def persos(nav):
    """Chacun seul sur la route de Nagoro, vu à hauteur de poitrine ; la caméra tourne autour (l'éclairage du lieu, pas un studio)."""
    async def un(nom, perso, quoi, dist, h, compagnon='kon'):
        p = await demo(nav, perso, (560, 640), compagnon); ims = []
        for a, (ang, da) in enumerate(ANGLES):
            x, y, z, cap = await p.evaluate("""([quoi, da]) => { const M = balade.monde(), e = balade.etat, r = balade.renard, H = (x, z) => M.lieu.monde.hauteur(x, z), D = M.lieu.depart, cap = 2.4, X = D.x + 0.4, Z = D.z + 3;
              Object.assign(e, { x: quoi === 'joueur' ? X : X + 3, z: quoi === 'joueur' ? Z : Z + 3, cap, vx: 0, vz: 0, vitesse: 0 }); e.y = H(e.x, e.z); M.joueur.objet.visible = quoi === 'joueur';
              Object.assign(r, { x: quoi === 'kon' ? X : X - 5, z: quoi === 'kon' ? Z : Z + 5, cap, vitesse: 0 }); r.y = H(r.x, r.z); M.kon.objet.visible = quoi === 'kon';
              for (const q of M.passants) { const ici = q.id === quoi; if (!ici && Math.hypot(q.etat.x - X, q.etat.z - Z) > 6) continue; Object.assign(q.etat, { x: ici ? X : 64, z: ici ? Z : -64, cap, v: 0 }); q.etat.y = H(q.etat.x, q.etat.z); }
              return [X, H(X, Z), Z, cap + da]; }""", [quoi, da])
            await p.evaluate("(c) => { balade.jeu.cadrer(c); for (let i = 0; i < 3; i++) window.__pas(0, []); }", {'de': [x + math.sin(cap) * dist, y + h + 0.12 * dist, z + math.cos(cap) * dist], 'vers': [x, y + h, z], 'champ': 32})
            f = DOSSIER / f'perso-{nom}-{a}.png'; await p.screenshot(path=str(f)); ims.append((f'{nom}, {ang}', Image.open(f).convert('RGB')))
        await p.context.close()
        return ims
    QUI = {'héroïne': ('fille', 'joueur', 3.1, 0.66), 'garçon': ('garcon', 'joueur', 3.1, 0.66), 'factrice': ('fille', 'factrice', 3.1, 0.66), 'Kon': ('fille', 'kon', 1.9, 0.34)}
    noms = [n for n in QUI if n in (opt('--qui') or ','.join(QUI)).split(',')]
    L = await asyncio.gather(*[un(n, *QUI[n]) for n in noms])
    planche([i for l in L for i in l], DOSSIER / 'persos.jpg', 4, 420)

async def course(nav):
    """Un pas complet (une foulée gauche, une droite), en seize instants, l'image du jeu elle-même : le voyageur court sur la route de Nagoro, la caméra
    à côté de lui (--sujet kon : à côté du compagnon, qui le suit)."""
    allure, perso, da, sujet = opt('--allure', 'course'), opt('--perso', 'fille'), float(opt('--angle', '1.5708')), opt('--sujet', 'joueur')
    p = await demo(nav, perso, (460, 520), opt('--compagnon', 'kon'))
    pas = "window.__pas(1 / 60, ['KeyW'" + (", 'ShiftLeft'" if allure == 'course' else '') + '])'
    await p.evaluate("() => { const M = balade.monde(), D = M.lieu.depart, e = balade.etat, r = balade.renard; Object.assign(e, { x: D.x, z: D.z, cap: D.cap, vx: 0, vz: 0 }); e.y = M.lieu.monde.hauteur(D.x, D.z); balade.cam.lacet = D.cap + Math.PI; Object.assign(r, { x: D.x - 1, z: D.z - 1 }); }")
    await p.evaluate(f"() => {{ for (let i = 0; i < 50; i++) {pas}; }}")
    ims, D, H = [], (2.6, 0.32) if sujet == 'kon' else (4.0, 0.64), None
    for i in range(16):
        await p.evaluate(f"""() => {{ for (let k = 0; k < {opt('--images', '2')}; k++) {pas}; const e = {'balade.renard' if sujet == 'kon' else 'balade.etat'}, a = e.cap + {da};
          balade.jeu.cadrer({{ de: [e.x + Math.sin(a) * {D[0]}, e.y + {D[1]} + 0.4, e.z + Math.cos(a) * {D[0]}], vers: [e.x, e.y + {D[1]}, e.z], champ: 26 }}); window.__pas(0, []); }}""")
        f = DOSSIER / f'pas-{sujet}-{allure}-{i:02d}.png'; await p.screenshot(path=str(f)); ims.append((str(i), Image.open(f).convert('RGB')))
    await p.context.close()
    planche(ims, DOSSIER / f'pas-{sujet}-{allure}-{perso}.jpg', 8, 250)

async def passants(nav):
    """Les habitants d'un lieu, un par un, seuls sur la route de Nagoro… à leur place de lumière : de trois quarts, de profil en marchant, de dos."""
    lieux = ARGS[2].split(','); qui = opt('--qui')
    async def un(lieu):
        T = int(opt('--taille', '300')); ctx = await nav.new_context(viewport={'width': T, 'height': T * 6 // 5}); p = await ctx.new_page(); p.on('pageerror', lambda e: print('ERREUR page :', lieu, e))
        await charger(p, f'http://localhost:{PORT}/balade/?lieu={lieu}&perso=fille&langue=fr&compagnon=kon&style={STYLE}&demo', None); await p.add_style_tag(content=SANS)
        ids = await p.evaluate("() => { const M = balade.monde(); M.joueur.objet.visible = M.kon.objet.visible = false; Object.assign(balade.renard, { x: balade.etat.x - 6, z: balade.etat.z - 6 }); return M.passants.map((q) => q.id); }")
        ids = [i for i in ids if not qui or i in qui.split(',')]; ims = []
        for i in ids:
            for a, da in enumerate([0.6, 1.5708, 3.5]):
                await p.evaluate("""([id, da, marche]) => { const M = balade.monde(), D = M.lieu.depart, m = M.lieu.monde, q = M.passants.find((k) => k.id === id), cap = 2.4, y = m.hauteur(D.x, D.z), g = q.perso.objet;
                  for (const k of M.passants) { k.perso.objet.visible = k === q; if (k !== q && Math.hypot(k.etat.x - D.x, k.etat.z - D.z) < 6) { k.etat.x += 40; } }
                  for (let n = 0; n < (marche ? 34 : 14); n++) { window.__pas(0, []); g.visible = true; g.userData.gele = false; g.matrixWorldAutoUpdate = true; g.position.set(D.x, q.etat.assis != null ? y + 0.42 - q.etat.hanche : y, D.z); g.rotation.y = cap; q.perso.animer(1 / 30, marche ? 1.1 : 0, n / 30 + 3, { cap }); g.updateMatrixWorld(true); }
                  const a = cap + da, H = 0.68 * (q.tenue.taille || 1); balade.jeu.cadrer({ de: [D.x + Math.sin(a) * 3.3, y + H + 0.4, D.z + Math.cos(a) * 3.3], vers: [D.x, y + H, D.z], champ: 32 });
                  const C = balade.camera; for (let n = 0; n < 2; n++) window.__pas(0, []); g.visible = true; g.userData.gele = false; g.matrixWorldAutoUpdate = true; g.position.set(D.x, q.etat.assis != null ? y + 0.42 - q.etat.hanche : y, D.z); g.rotation.y = cap; g.updateMatrixWorld(true); balade.monde().finale.rendre(balade.rendu, balade.scene, C); }""", [i, da, a == 1])
                f = DOSSIER / f'passant-{lieu}-{i}-{a}.png'; await p.screenshot(path=str(f)); ims.append((i if a == 0 else '', Image.open(f).convert('RGB')))
        await ctx.close(); planche(ims, DOSSIER / f'passants-{lieu}.jpg', int(opt('--col', '9')), int(opt('--larg', '215')))
    await asyncio.gather(*[un(l) for l in lieux])

HORLOGE = """() => { if (window.__horloge) return; const vrai = window.setTimeout.bind(window), H = window.__horloge = { t: 0, q: [], n: 1, sur: false };
  const stop = window.clearTimeout.bind(window), pose = window.setInterval.bind(window), ote = window.clearInterval.bind(window);
  window.setTimeout = (f, ms = 0, ...a) => { if (!H.sur) return vrai(f, ms, ...a); const id = -(H.n++); H.q.push({ id, t: H.t + ms, f: () => f(...a) }); return id; };
  window.setInterval = (f, ms = 0, ...a) => { if (!H.sur) return pose(f, ms, ...a); const id = -(H.n++); H.q.push({ id, t: H.t + ms, ms, f: () => f(...a) }); return id; };
  window.clearTimeout = (id) => { if (id < 0) H.q = H.q.filter((x) => x.id !== id); else stop(id); };
  window.clearInterval = (id) => { if (id < 0) H.q = H.q.filter((x) => x.id !== id); else ote(id); };
  // avance le jeu et ses minuteurs ensemble, une image à la fois
  window.__avancer = async (s, codes = [], dt = 1 / 60) => { for (let k = 0; k < Math.round(s / dt); k++) { H.t += dt * 1000; for (const x of H.q.filter((q) => q.t <= H.t).sort((a, b) => a.t - b.t)) { if (!H.q.includes(x)) continue; if (x.ms) x.t += Math.max(1, x.ms); else H.q = H.q.filter((q) => q !== x); x.f(); } await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); window.__pas(dt, codes); } };
}"""
async def gestes(nav):
    async def un(lieu, ident):
        ctx = await nav.new_context(viewport={'width': 420, 'height': 440}); await ctx.add_init_script(f'({HORLOGE})()'); p = await ctx.new_page()
        p.on('pageerror', lambda e: print('ERREUR page :', lieu, ident, e))
        await charger(p, f'http://localhost:{PORT}/balade/?lieu={lieu}&perso={opt("--perso", "fille")}&langue=fr&compagnon=kon&style={STYLE}&demo', {'baladeTenue': opt('--tenue')} if opt('--tenue') else None)
        await p.add_style_tag(content=SANS + '.dialogue, .dialogue-choix, .cinema, .tampon-obtenu { opacity: 0 !important; }')
        r = await p.evaluate("""async ([id, sansSi]) => { const M = balade.monde(), e = balade.etat, m = M.lieu.monde; __horloge.sur = true;
          let i = M.lieu.interactions.find((q) => q.id === id), x, z, y, r = 1.5, kon = id === 'compagnon';
          if (id.startsWith('daim')) { const d = M.daims[+id.slice(4) || 0]; x = d.x; z = d.z; y = m.hauteur(x, z); window.__fait = -1; }
          else if (kon) { x = balade.renard.x; z = balade.renard.z; y = balade.renard.y; window.__fait = -1; }
          else { if (!i) return 'introuvable : ' + M.lieu.interactions.map((q) => q.id).join(' '); if (i.passant) { const q = M.passants.find((k) => k.id === i.passant); if (!q) return 'pas là'; if (q.etat.ronde) q.etat.ronde = null; x = q.etat.x; z = q.etat.z; y = q.etat.y; } else { x = i.x; z = i.z; y = i.y ?? m.hauteur(x, z); r = i.rayon || 1.6; }
            if (sansSi) { i.si = null; for (let q = i.objet?.(); q && q !== balade.scene; q = q.parent) q.visible = true; } window.__fait = 0; const a = i.action; i.action = (...o) => { window.__fait++; window.__quand = __horloge.t; return a(...o); }; }
          window.__forcer = i;
          // une place libre autour, tournée vers la chose
          for (const d of [0.8, 0.95, 0.65, 0.45, 0.25, 0]) for (let k = 0; k < 16; k++) { const a = ((k % 2 ? -1 : 1) * Math.ceil(k / 2) / 16) * 2 * Math.PI, X = x + Math.sin(a) * r * d, Z = z + Math.cos(a) * r * d; if (!m.libre(X, Z, y, [])) continue; const h = m.hauteur(X, Z, y + 0.4); if (Math.abs(h - y) > 0.6) continue;
            const v = i?.vers || [x, z]; Object.assign(e, { x: X, z: Z, y: h, vx: 0, vz: 0, cap: Math.atan2((d ? x : v[0]) - X, (d ? z : v[1]) - Z) + 0.6, mode: 'jeu' }); await __avancer(0.2); const b = document.querySelector('.bulle-action'); if (!b || b.hidden) continue; return { verbe: b.textContent.trim(), x: e.x, z: e.z, y: e.y }; }
          return 'pas de place'; }""", [ident, '--sans-condition' in ARGS])
        if isinstance(r, str): print(f'{lieu}:{ident} : {r}'); await ctx.close(); return []
        await p.evaluate("() => { window.__t0 = __horloge.t; __agir(); __agir(); __agir(); }")
        ims, suite, da = [], [], float(opt('--angle', '1.2')); n = int(opt('--n', '14')); pas = float(opt('--pas', '0.16'))
        cam0 = None
        for k in range(n):
            codes = ['KeyW'] if '--interrompre' in ARGS and k > 4 else []
            await p.evaluate("([s, c]) => __avancer(s, c)", [pas, codes])
            e = await p.evaluate("() => { const g = balade.monde().joueur.gesteEnCours, e = balade.etat; return { x: e.x, y: e.y, z: e.z, cap: e.cap, mode: e.mode, g: g ? g.nom + ' ' + g.t.toFixed(2) : '-', fait: window.__fait }; }")
            if cam0 is None or k == 3: cap0 = e['cap']
            cam0 = e; a = cap0 + da; D = float(opt('--dist', '3.6'))
            await p.evaluate("(c) => { const M = balade.monde(), g = M.cadre; balade.jeu.cadrer(c); for (let i = 0; i < 3; i++) window.__pas(0, []); M.cadre = g; }", {'de': [cam0['x'] + math.sin(a) * D, cam0['y'] + 1.0, cam0['z'] + math.cos(a) * D], 'vers': [cam0['x'], cam0['y'] + 0.72, cam0['z']], 'champ': 32})
            f = DOSSIER / f'geste-{lieu}-{ident}-{k:02d}.png'; await p.screenshot(path=str(f)); ims.append((f"{(k + 1) * pas:.2f} {e['g']}", Image.open(f).convert('RGB'))); suite.append(e)
        # la fin : on appuie jusqu'à la fin des phrases, puis on marche
        for _ in range(60):
            if await p.evaluate("balade.etat.mode === 'jeu'"): break
            await p.evaluate("async () => { __appuyer(); await __avancer(0.35); if (!document.querySelector('.dialogue-choix').hidden) { document.querySelector('.dialogue-choix button:last-child')?.click(); await __avancer(0.2); } }")
        f = await p.evaluate("async () => { const e = balade.etat, a = [e.x, e.z]; let d = 0; for (const c of ['KeyW', 'KeyS', 'KeyA', 'KeyD']) { await __avancer(0.5, [c]); d = Math.max(d, Math.hypot(e.x - a[0], e.z - a[1])); } const g = balade.monde().joueur.gesteEnCours; return { mode: e.mode, bouge: +d.toFixed(2), geste: g ? g.nom : null, fait: window.__fait, quand: ((window.__quand - window.__t0) / 1000).toFixed(2) }; }")
        print(f"{lieu}:{ident} ({r['verbe']}) : action faite {f['fait']} fois, {f['quand']} s après l'appui ; à la fin : mode {f['mode']}, il marche de {f['bouge']} m, geste {f['geste']}")
        await ctx.close()
        return [(f'{ident} {n}', i) for n, i in ims]
    L = await asyncio.gather(*[un(*q.split(':')) for q in ARGS[2].split(',')])
    for q, l in zip(ARGS[2].split(','), L):
        if l: planche(l, DOSSIER / f"geste-{q.replace(':', '-')}{'-interrompu' if '--interrompre' in ARGS else ''}.jpg", 7, 270)

async def betes(nav):
    """Les compagnons (betes kon,pon… [--vitesses 0.8,2.4,6]) : assis de quatre côtés, puis debout, puis huit instants d'une foulée à chaque allure, sur place."""
    async def un(e):
        T = int(opt('--taille', '300')); ctx = await nav.new_context(viewport={'width': T, 'height': T}); p = await ctx.new_page(); p.on('pageerror', lambda x: print('ERREUR page :', e, x))
        await charger(p, f'http://localhost:{PORT}/balade/?lieu={opt("--lieu", "nagoro")}&perso=fille&langue=fr&compagnon={e}&style={STYLE}&demo', None); await p.add_style_tag(content=SANS)
        await p.evaluate("() => { const M = balade.monde(); M.joueur.objet.visible = false; for (const k of M.passants) if (Math.hypot(k.etat.x - M.lieu.depart.x, k.etat.z - M.lieu.depart.z) < 7) k.etat.x += 40; window.__cap = 2.4; }")
        ims = []
        async def vue(nom, da, v, images, debout=False, extra=''):
            await p.evaluate("""([da, v, images, debout, extra]) => { const M = balade.monde(), D = M.lieu.depart, y = M.lieu.monde.hauteur(D.x, D.z), k = M.kon, g = k.objet, cap = window.__cap; k.porterSurLeDos(debout); if (extra) (0, eval)(`(k) => { ${extra} }`)(k);
              window.__pas(0, []); g.visible = true; for (let n = 0; n < images; n++) { window.__t = (window.__t || 3) + 1 / 60; k.animer(1 / 60, v, window.__t, false, cap); }
              const a = cap + da, d = 1.75; balade.jeu.cadrer({ de: [D.x + Math.sin(a) * d, y + 0.52, D.z + Math.cos(a) * d], vers: [D.x, y + 0.31, D.z], champ: 32 }); const C = balade.camera; for (let n = 0; n < 2; n++) window.__pas(0, []);
              g.visible = true; g.position.set(D.x, y, D.z); g.rotation.y = cap; g.updateMatrixWorld(true); balade.monde().finale.rendre(balade.rendu, balade.scene, C); }""", [da, v, images, debout, extra])
            f = DOSSIER / f'bete-{e}.png'; await p.screenshot(path=str(f)); ims.append((nom, Image.open(f).convert('RGB')))
        for nom, da in [(f'{e} assis', 0.65), ('face', 0), ('profil', 1.5708), ('dos', 3.5)]: await vue(nom, da, 0, 90 if da == 0.65 else 0)
        for nom, da in [('debout', 0.65), ('face', 0), ('profil', 1.5708), ('dos', 3.5)]: await vue(nom, da, 0, 60 if da == 0.65 else 0, True)
        for a in filter(None, opt('--porte', '').split(',')):
            for nom, da in [(a, 0.5), ('debout', 0.5)]: await vue(nom, da, 0, 40, nom == 'debout', f"k.porter('{a}')")
        await p.evaluate("balade.monde().kon.porter(null)")
        for v in [float(x) for x in opt('--vitesses', '0.8,2.4,6').split(',')]:
            f = 1.9 + 0.62 * min(v, 3.4) + 0.25 * max(0, v - 3.4); await vue(f'{v} m/s', 1.5708, v, 60, True)
            for k in range(7): await vue('', 1.5708, v, max(1, round(60 / f / 8)), True)
        await vue('content', 0.5, 0, 20, False, 'k.danser(true, 0)')
        await ctx.close(); planche(ims, DOSSIER / f'bete-{e}.jpg', 8, int(opt('--larg', '240')))
    await asyncio.gather(*[un(e) for e in ARGS[2].split(',')])

async def poses(nav):
    """Les habitants qui ne font pas que se tenir debout (assis, à genoux, au balai, à la pêche, qui dansent…), chacun à SA place, en deux instants. poses LIEU[,LIEU…] [--sorte balai,assis]"""
    async def un(lieu):
        p = await ouvrir(nav, lieu, taille=(420, 420)); ims = []
        L = await p.evaluate("""() => { const M = balade.monde(); balade.etat.mode = 'gele'; M.joueur.objet.visible = M.kon.objet.visible = false; const vus = new Set();
          return M.passants.map((q, i) => [i, q.id, q.etat.assis != null ? 'assis' : q.tenue.pose || '']).filter(([, id, s]) => { const c = s === 'assis' || s === 'seiza' || s === 'balai' ? s : s + id; if (!s || vus.has(c + c.length * (vus.size % 1))) return false; vus.add(c); return true; }); }""")
        for i, ident, sorte in [q for q in L if not opt('--sorte') or q[2] in opt('--sorte').split(',')]:
            await p.evaluate("""(i) => { const M = balade.monde(), q = M.passants[i], g = q.perso.objet, P = g.getWorldPosition(g.position.clone()), c = g.rotation.y, e = balade.etat; let mieux = null;
              for (const da of [0.6, -0.6, 0.1, 1.2, -1.2, 1.9, -1.9]) { const x = P.x + Math.sin(c + da) * 2.7, z = P.z + Math.cos(c + da) * 2.7; if (!M.lieu.monde.libre || M.lieu.monde.libre(x, z, 0.2)) { mieux = da; break; } } const da = mieux ?? 0.6;
              Object.assign(e, { x: P.x + Math.sin(c + da + 1.2) * 4, z: P.z + Math.cos(c + da + 1.2) * 4 }); balade.jeu.cadrer({ de: [P.x + Math.sin(c + da) * 2.7, P.y + 1.25, P.z + Math.cos(c + da) * 2.7], vers: [P.x, P.y + 0.6, P.z], champ: 34 }); }""", i)
            for k in range(2):
                await p.wait_for_timeout(420 if k == 0 else 650); f = DOSSIER / f'pose-{lieu}.png'; await p.screenshot(path=str(f)); ims.append((f'{ident} {sorte}' if k == 0 else '', Image.open(f).convert('RGB')))
        await p.context.close(); return [(f'{lieu[:5]} {n}' if n else '', im) for n, im in ims]
    L = await asyncio.gather(*[un(l) for l in ARGS[2].split(',')]); planche([i for l in L for i in l], DOSSIER / f'poses-{ARGS[2].split(",")[0]}.jpg', int(opt('--col', '8')), int(opt('--larg', '245')))

async def corps(nav):
    """Le voyageur dans toutes ses attitudes, sur place, six instants chacune : assis, à cheval, en barque, la danse, et chaque geste. corps [--attitudes assis,ramer,prier…] [--habit yukata]"""
    TOUTES = 'assis cheval ramer danse saluer tampon photo victoire coeur coucou prier offrir creuser baguettes boire washi planche kokiriko grimper'.split()
    async def un(perso, liste):
        p = await demo(nav, perso, (640, 760), 'kon'); ims = []
        for q in liste:
            for k in range(6):
                await p.evaluate("""([q, k, habit]) => { const M = balade.monde(), D = M.lieu.depart, H = (x, z) => M.lieu.monde.hauteur(x, z), e = balade.etat, cap = 2.4, X = D.x + 0.4, Z = D.z + 3, J = M.joueur, T = window.__q = (window.__q || 5);
                  if (!k) { J.asseoir(false); J.aCheval(false); J.ramer(null); J.danser(false); J.geste(null); J.porter('habit', habit); }
                  M.kon.objet.visible = false; for (const o of M.passants) if (Math.hypot(o.etat.x - X, o.etat.z - Z) < 7) o.etat.x += 60; e.mode = 'gele'; Object.assign(e, { x: X, z: Z, cap, vx: 0, vz: 0, vitesse: 0, y: H(X, Z) });
                  for (let i = 0; i < 6; i++) window.__pas(1 / 60, []);
                  if (!k) { if (q === 'assis' || q === 'ramer') J.asseoir(true); if (q === 'cheval') { J.asseoir(true); J.aCheval(true); } if (q === 'danse') J.danser(true, 0); if (q === 'saluer') J.saluer(); else if (!['assis', 'ramer', 'cheval', 'danse'].includes(q)) J.geste(q); }
                  const g = J.objet; for (let i = 0; i < (q === 'danse' ? 22 : 11); i++) { window.__q += 1 / 60; if (q === 'ramer') J.ramer(window.__q * 1.1); J.animer(1 / 60, 0, window.__q, { cap }); }
                  const a = cap + 0.65, y = H(X, Z); balade.jeu.cadrer({ de: [X + Math.sin(a) * 3.5, y + 1.15, Z + Math.cos(a) * 3.5], vers: [X, y + 0.68, Z], champ: 32 }); g.visible = true; g.position.set(X, y, Z); g.rotation.y = cap; g.updateMatrixWorld(true); balade.monde().finale.rendre(balade.rendu, balade.scene, balade.camera); }""", [q, k, opt('--habit', 'habit-defaut')])
                f = DOSSIER / f'corps-{perso}-{liste[0]}.png'; await p.screenshot(path=str(f)); ims.append((q if k == 0 else '', Image.open(f).convert('RGB').crop((95, 90, 545, 620))))
        await p.context.close(); return ims
    L = opt('--attitudes').split(',') if opt('--attitudes') else TOUTES; perso = opt('--perso', 'fille')
    R = await asyncio.gather(*[un(perso, L[i::2]) for i in range(2) if L[i::2]]); planche([i for r in R for i in r], DOSSIER / f'corps-{perso}-{opt("--habit", "tous-les-jours")}.jpg', 12, 165)

async def tenues(nav):
    """Chaque pièce de tenue sur les deux voyageurs : debout puis en pleine course (de trois quarts face ; ce qui se porte dans le dos, de trois quarts dos). tenues [--places tete,yeux…] [--pieces yukata,mino] [--instants 40,43,46 : les images de la course] [--col 8] [--larg 240]"""
    async def un(perso):
        p = await demo(nav, perso, (760, 960), 'kon'); ims = []
        L = await p.evaluate("(P) => import('./tenues.js').then((m) => m.PIECES.filter((q) => q.place !== 'compagnon' && q.place !== 'pas' && (!P || P.includes(q.place))).map((q) => [q.place, q.id]))", (opt('--places') or '').split(',') if opt('--places') else None)
        seules = opt('--pieces', '').split(',') if opt('--pieces') else None; pas = [float(x) for x in opt('--instants', '40').split(',')]
        for place, piece in [q for q in L if not seules or q[1] in seules]:
            for k, (v, n) in enumerate([(0, 40)] + [(6.6, x) for x in pas]):
                await p.evaluate("""([place, piece, v, k, dos, n]) => { const M = balade.monde(), D = M.lieu.depart, H = (x, z) => M.lieu.monde.hauteur(x, z), e = balade.etat, cap = 2.4, X = D.x + 0.4, Z = D.z + 3, J = M.joueur;
                  if (!k) { for (const [q, d] of [['tete', 'defaut'], ['yeux', 'aucune'], ['habit', 'habit-defaut'], ['dos', 'sac'], ['main', 'main-rien'], ['cou', 'cou-rien']]) J.porter(q, d); if (piece === 'loup') J.porter('tete', 'nue'); J.porter(place, piece); }
                  M.kon.objet.visible = false; for (const q of M.passants) if (Math.hypot(q.etat.x - X, q.etat.z - Z) < 7) q.etat.x += 60; Object.assign(balade.renard, { x: X - 6, z: Z + 6 }); const a = cap + (dos ? (v ? -2.5 : 2.5) : 0.6);
                  balade.jeu.cadrer({ de: [X + Math.sin(a) * 3.5, H(X, Z) + 1.15, Z + Math.cos(a) * 3.5], vers: [X, H(X, Z) + 0.68, Z], champ: 32 });
                  if (!v) { Object.assign(e, { x: X, z: Z, cap, vx: 0, vz: 0, vitesse: 0 }); e.y = H(X, Z); for (let i = 0; i < 40; i++) window.__pas(1 / 60, []); Object.assign(e, { x: X, z: Z, cap }); window.__pas(0, []); M.kon.objet.visible = false; balade.monde().finale.rendre(balade.rendu, balade.scene, balade.camera); }
                  else { balade.cam.lacet = cap + Math.PI; const x0 = X - Math.sin(cap) * 6.6 * 0.72, z0 = Z - Math.cos(cap) * 6.6 * 0.72; Object.assign(e, { x: x0, z: z0, cap }); for (let i = 0; i < n; i++) { window.__pas(1 / 60, ['KeyW', 'ShiftLeft']); const c = balade.cam; c.lacet = cap + Math.PI; }
                    balade.jeu.cadrer({ de: [e.x + Math.sin(a) * 3.5, e.y + 1.15, e.z + Math.cos(a) * 3.5], vers: [e.x, e.y + 0.68, e.z], champ: 32 }); window.__pas(0, []); } }""", [place, piece, v, k, place == 'dos', n])
                f = DOSSIER / f'tenue-{perso}.png'; await p.screenshot(path=str(f)); im = Image.open(f).convert('RGB'); ims.append((piece if k == 0 else '', im.crop((150, 170, 610, 690))))
        planche(ims, DOSSIER / f'tenues-{perso}{"-" + opt("--places").replace(",", "-") if opt("--places") else ""}.jpg', int(opt('--col', '8')), int(opt('--larg', '240'))); await p.context.close()
    await asyncio.gather(un('fille'), un('garcon'))

async def animaux(nav):
    """Les animaux du décor (betes.js), les daims et Bunbuku, un de chaque espèce, posés au départ du lieu : de trois quarts, de face, de profil, de dos. animaux LIEU[,LIEU…]"""
    async def un(lieu):
        p = await ouvrir(nav, lieu, taille=(420, 420)); ims = []
        noms = await p.evaluate("""() => { const M = balade.monde(), D = M.lieu.depart, vus = new Set(), L = window.__an = []; balade.etat.mode = 'gele'; M.joueur.objet.visible = false; M.kon.objet.visible = false;
          for (const k of M.passants) if (Math.hypot(k.etat.x - D.x, k.etat.z - D.z) < 9) k.etat.x += 60;
          const prendre = (o, nom) => { let g = null, n = 0; o.traverse((q) => { if (q.isMesh) { g ||= q.geometry.uuid; n += q.geometry.attributes.position.count / 3; } }); if (!g || vus.has(g)) return; vus.add(g); const c = o.clone(true); c.traverse((q) => { if (q.isMesh) q.frustumCulled = false; }); c.visible = false; balade.scene.add(c); const b = c.clone(true); b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); b.updateMatrixWorld(true);
            const V = [9, 9, 9, -9, -9, -9]; b.traverse((q) => { if (!q.isMesh || !q.visible || (q.parent && !q.parent.visible)) return; const P = q.geometry.attributes.position, m = q.matrixWorld.elements; for (let i = 0; i < P.count; i += 7) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; for (let k = 0; k < 3; k++) { V[k] = Math.min(V[k], w[k]); V[k + 3] = Math.max(V[k + 3], w[k]); } } });
            L.push({ c, V, nom: nom + ' ' + Math.round(n) }); };
          for (const c of M.betes?.groupe.children || []) if (!c.isPoints) prendre(c, 'bete'); for (const d of M.daims) prendre(d.objet || d.perso?.objet || d.b?.objet, 'daim'); if (M.marchand) prendre(M.marchand.perso.objet, 'Bunbuku'); return L.map((q) => q.nom); }""")
        for i, nom in enumerate(noms):
            for k, da in enumerate([0.6, 0, 1.5708, 3.5]):
                await p.evaluate("""([i, da]) => { const M = balade.monde(), D = M.lieu.depart, y = M.lieu.monde.hauteur(D.x, D.z); window.__an.forEach((q, j) => { q.c.visible = i === j; }); const { c, V } = window.__an[i]; c.position.set(D.x, y - Math.min(0, V[1]), D.z); c.rotation.set(0, 0, 0);
                  const h = (V[4] - V[1]) / 2, m = (V[4] + V[1]) / 2 - Math.min(0, V[1]), r = Math.max(h, (V[3] - V[0]) / 2, (V[5] - V[2]) / 2) * 1.12, d = r / Math.tan(0.26); balade.jeu.cadrer({ de: [D.x + Math.sin(da) * d, y + m + d * 0.16, D.z + Math.cos(da) * d], vers: [D.x, y + m, D.z], champ: 30 }); }""", [i, da])
                await p.wait_for_timeout(140); f = DOSSIER / f'an-{lieu}.png'; await p.screenshot(path=str(f)); ims.append((nom if k == 0 else '', Image.open(f).convert('RGB')))
        planche(ims, DOSSIER / f'animaux-{lieu}.jpg', 8, int(opt('--larg', '250'))); await p.context.close()
    await asyncio.gather(*[un(l) for l in ARGS[2].split(',')])

async def main():
    async with async_playwright() as pw:
        nav = await pw.chromium.launch(channel='msedge', headless=True, args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        await {'reperes': reperes, 'persos': persos, 'course': course, 'gestes': gestes, 'passants': passants, 'betes': betes, 'animaux': animaux, 'tenues': tenues, 'poses': poses, 'corps': corps}[QUOI](nav)
        await nav.close()
asyncio.run(main())
