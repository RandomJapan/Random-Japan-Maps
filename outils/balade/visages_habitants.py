# -*- coding: utf-8 -*-
"""Le visage vivant des habitants (visages.js), de près : une planche.
  python -X utf8 outils/balade/visages_habitants.py SORTIE.jpg repos  --lieux nagoro,dogo [--max 8]           son visage d'avant, puis le vivant au repos : l'échange ne doit pas se voir
  python -X utf8 outils/balade/visages_habitants.py SORTIE.jpg noms   --lieux dogo --noms joie,rire,triste [--ids a,b] [--max 4]    les expressions sur plusieurs habitants
  python -X utf8 outils/balade/visages_habitants.py SORTIE.jpg parler --lieux nagoro [--ids a] [--pas 0.3]     on lui parle pour de vrai : son visage pendant la conversation
  python -X utf8 outils/balade/visages_habitants.py SORTIE.jpg temps  --lieux dogo --ids a,b [--quand averse,neige,vent,nuit,salut] [--images 8] [--pas 0.8]    ce qu'il fait sous la pluie, la neige, le vent, la nuit, et quand on vient vers lui
Options : --port 8142, --larg 260, --angle 0.25 (la caméra, à côté de la face), --dist 1.5"""
import sys, asyncio, io
from pathlib import Path
RACINE = Path(__file__).resolve().parents[2]; sys.stdout.reconfigure(encoding='utf-8')
A = sys.argv[1:]
if len(A) < 2: sys.exit(__doc__)
def opt(n, d=None): return A[A.index(n) + 1] if n in A else d
sys.path.insert(0, str(RACINE / 'outils' / 'balade'))
src = (RACINE / 'outils/balade/refonte.py').read_text(encoding='utf-8')
src = src[:src.index('\nasync def principal') if '\nasync def principal' in src else src.rindex('\nasync def ')]
def outils(lieu):
    sys.argv = ['refonte', str(Path(A[0]).parent), 'persos', '--port', opt('--port', '8142'), '--lieu', lieu]
    G = {'__name__': 'x', '__doc__': ''}; exec(compile(src, 'refonte', 'exec'), G); return G
from PIL import Image
from playwright.async_api import async_playwright
SORTIE, QUOI, LARG, MAX = Path(A[0]), A[1], int(opt('--larg', '260')), int(opt('--max', '6'))
NOMS, IDS = opt('--noms', 'joie,rire,surprise,triste').split(','), [i for i in opt('--ids', '').split(',') if i]
VISER = """([id, da, dist]) => { const M = balade.monde(), g = M.visages.gens.find((q) => (q.id ?? '') + '' === id) || M.visages.gens[+id], e = balade.etat; window.__g = g;
  for (let o = g.objet; o; o = o.parent) o.visible = true;
  const p = M.passants.find((q) => q.perso.visage === g), c = p ? p.etat : g.objet.position; if (p) { p.quand = null; p.dedans = null; p.etat.ronde = null; p.etat.trajet = null; p.cadence = 1; }
  const X = c.x, Z = c.z; e.x = X + 6; e.z = Z + 6; balade.renard.x = X + 7; balade.renard.z = Z + 7; balade.camera.userData.place = false; window.__pas(0, []); window.__pas(0, []);
  const q = g.tete.matrixWorld.elements, x = q[12] + q[4] * 0.2, y = q[13] + q[5] * 0.2, z = q[14] + q[6] * 0.2, a = Math.atan2(q[8], q[10]) + da;
  window.__viser = () => balade.jeu.cadrer({ de: [x + Math.sin(a) * dist, y + 0.06 * dist, z + Math.cos(a) * dist], vers: [x, y, z], champ: 32 }); __viser(); }"""
async def prendre(p): return Image.open(io.BytesIO(await p.screenshot())).convert('RGB')
async def un(nav, lieu):
    G = outils(lieu); p = await G['demo'](nav, 'fille', (520, 520)); ims = []
    gens = await p.evaluate("() => balade.monde().visages.gens.map((g, i) => String(g.id ?? i))")
    choisis = [i for i in (IDS or gens) if i in gens][:MAX]
    for id in choisis:
        try: await p.evaluate(VISER, [id, float(opt('--angle', '0.25')), float(opt('--dist', '1.5'))])
        except Exception as e: print(lieu, id, 'raté :', str(e)[:120]); continue
        if QUOI == 'repos':
            await p.evaluate("() => { balade.monde().visages.combien = 0; for (let i = 0; i < 30; i++) window.__pas(1 / 30, []); window.__g.etat.fige = true; window.__pas(0, []); }"); ims.append((f'{lieu} {id} avant', await prendre(p)))
            await p.evaluate("() => { const V = balade.monde().visages; V.combien = 3; window.__pas(0, []); window.__pas(0, []); }"); ims.append((f'{id} vivant ' + str(await p.evaluate("() => balade.monde().visages.portes().some(([g]) => g === window.__g)")), await prendre(p)))
        else:
            for nom in NOMS:
                await p.evaluate("(nom) => { const V = balade.monde().visages; for (let i = 0; i < 3; i++) window.__pas(1 / 30, []); const m = window.__g.masque; if (!m) return; m.figure.imposer(nom); for (let i = 0; i < 16; i++) window.__pas(1 / 30, []); window.__viser(); window.__pas(0, []); }", nom)
                ims.append((f'{id} {nom}', await prendre(p)))
    await p.context.close(); return ims
async def parler(nav, lieu):
    G = outils(lieu); p = await G['demo'](nav, 'fille', (420, 760)); ims = []
    ids = IDS or await p.evaluate("() => balade.monde().lieu.interactions.filter((i) => i.passant).map((i) => i.passant)")
    for id in ids[:MAX]:
        ok = await p.evaluate("""(id) => { const M = balade.monde(), q = M.passants.find((k) => k.id === id), e = balade.etat; if (!q) return false; window.__p = q; const c = q.etat.cap; Object.assign(e, { x: q.etat.x + Math.sin(c) * 1.2, z: q.etat.z + Math.cos(c) * 1.2, cap: c + Math.PI, vx: 0, vz: 0, vitesse: 0 }); Object.assign(balade.cam, { lacet: c - 0.45, distance: 4 }); balade.camera.userData.place = false; e.y = M.lieu.monde.hauteur(e.x, e.z, q.etat.y); Object.assign(balade.renard, { x: e.x + 1, z: e.z + 1 });
          for (let i = 0; i < 12; i++) window.__pas(1 / 30, []); return true; }""", id)
        if not ok: print(lieu, id, 'absent'); continue
        await p.keyboard.press('KeyE')
        for k in range(int(opt('--images', '14'))):
            await p.evaluate("async (n) => { for (let i = 0; i < n; i++) { window.__pas(1 / 30, []); await new Promise((r) => setTimeout(r, 33)); } }", round(float(opt('--pas', '0.35')) * 30))
            q = await p.evaluate("""() => { const g = window.__p.perso.visage, v = balade.camera.position.clone(); if (!g) return null; v.set(0, 0.25, 0.1).applyMatrix4(g.tete.matrixWorld); const d = v.distanceTo(balade.camera.position); v.project(balade.camera);
              return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, r: 0.62 / d / Math.tan(balade.camera.fov * Math.PI / 360) * innerHeight / 2, n: g.masque ? g.masque.figure.nom : 'sans', t: document.querySelector('.dialogue').hidden ? '' : document.querySelector('.dialogue-texte').textContent }; }""")
            if q:
                im = await prendre(p); r = q['r']; ims.append((f"{id} {q['n']}", im.crop((int(q['x'] - r), int(q['y'] - r), int(q['x'] + r), int(q['y'] + r))).resize((LARG * 2, LARG * 2), Image.LANCZOS)))
                if k % 4 == 3: print(lieu, id, q['n'], '|', q['t'][:90])
            if k % 5 == 4: await p.keyboard.press('KeyE'); await p.keyboard.press('KeyE')
        for _ in range(14): await p.keyboard.press('KeyE')
    await p.context.close(); return ims
QUAND = { 'averse': "{ meteo: 'averse', heure: 14 }", 'neige': "{ saison: 'hiver', meteo: 'neige', heure: 14 }", 'vent': "{ vent: 1, meteo: 'clair', heure: 15 }", 'nuit': "{ heure: 22, meteo: 'clair' }", 'salut': "{ meteo: 'clair', heure: 11 }" }
async def temps(nav, lieu):
    G = outils(lieu); p = await G['demo'](nav, 'fille', (420, 420)); ims = []
    gens = await p.evaluate("() => balade.monde().visages.gens.map((g, i) => String(g.id ?? i))")
    for id in [i for i in (IDS or gens) if i in gens][:MAX]:
        for q in opt('--quand', 'averse,neige,vent,nuit,salut').split(','):
            await p.evaluate("() => { " + ("balade.changerSaison?.('hiver'); " if q == 'neige' else '') + "balade.vie.forcer(" + QUAND[q] + "); }")
            await p.evaluate("([id, pres]) => { const M = balade.monde(), g = window.__g = M.visages.gens.find((k) => String(k.id) === id) || M.visages.gens[+id], p = window.__p = M.passants.find((k) => k.perso.visage === g), e = balade.etat; if (p) p.quand = null; const c = p ? p.etat : g.objet.position, a = p ? p.etat.cap : 0, D = pres ? 2 : 5; e.x = c.x + Math.sin(a + 0.5) * D; e.z = c.z + Math.cos(a + 0.5) * D; e.y = c.y; }", [id, q == 'salut'])
            for k in range(int(opt('--images', '8'))):
                n = await p.evaluate("""(n) => { const g = window.__g, viser = () => { const q = g.tete.matrixWorld.elements, x = q[12] + q[4] * 0.2, y = q[13] + q[5] * 0.2, z = q[14] + q[6] * 0.2, a = Math.atan2(q[8], q[10]) + 0.3; balade.jeu.cadrer({ de: [x + Math.sin(a) * 1.5, y + 0.1, z + Math.cos(a) * 1.5], vers: [x, y, z], champ: 34 }); };
                  for (let i = 0; i < n; i++) { viser(); window.__pas(1 / 30, []); } viser(); window.__pas(0, []); return g.masque ? g.masque.figure.nom + (g.etat.abrite ? ' abrité' : '') + (g.etat.fuit ? ' fuit' : '') : 'sans'; }""", round(float(opt('--pas', '0.8')) * 30))
                ims.append((f'{id} {q} : {n}', await prendre(p)))
    await p.context.close(); return ims
async def tout():
    async with async_playwright() as pw:
        nav = await pw.chromium.launch(channel='msedge', args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'])
        lieux = opt('--lieux', 'nagoro').split(','); L = []
        for i in range(0, len(lieux), 2): L += await asyncio.gather(*[{ 'parler': parler, 'temps': temps }.get(QUOI, un)(nav, l) for l in lieux[i:i + 2]])
        await nav.close()
    ims = [i for l in L for i in l]
    outils(lieux[0])['planche'](ims, SORTIE, int(opt('--col', '8')), LARG)
asyncio.run(tout())
