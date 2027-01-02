# -*- coding: utf-8 -*-
"""Parler aux habitants comme un joueur (arrivé devant eux, la caméra dans le dos) et voir l'écran entier : la caméra de côté (balade.js, glisserVers) les montre-t-elle tous les deux ?
  python -X utf8 -u outils/balade/conversations.py SORTIE.jpg lieu1,lieu2 [--max 4] [--depuis 0] [--ids a,b] [--ecran 390x760] [--port 8142] [--style doux]
Une image par habitant, une seconde après le début. Sous chaque image : vu (son visage vivant est à l'écran) ou PAS VU ; les erreurs de la page sont écrites."""
import sys, asyncio, io
from PIL import Image, ImageDraw, ImageFont
from playwright.async_api import async_playwright
sys.stdout.reconfigure(encoding='utf-8'); A = sys.argv[1:]
if len(A) < 2: sys.exit(__doc__)
opt = lambda n, d: A[A.index(n) + 1] if n in A else d
L, H = map(int, opt('--ecran', '390x760').split('x')); MAX, DEPUIS = int(opt('--max', '4')), int(opt('--depuis', '0'))
DEVANT = """(id) => { const M = balade.monde(), q = window.__p = M.passants.find((k) => k.id === id), e = balade.etat; if (!q) return false; q.quand = null; const c = q.etat.cap;
  // (à la portée de la parole, là où un joueur peut se tenir : devant, sinon un peu de côté)
  for (const d of [1.35, 1.55, 1.75, 2.1, 2.5]) for (const b of [0, 0.25, -0.25, 0.5, -0.5, 1, -1, 2, -2, 3]) { const x = q.etat.x + Math.sin(c + b) * d, z = q.etat.z + Math.cos(c + b) * d, y = M.lieu.monde.hauteur(x, z, q.etat.y); if (Math.abs(y - q.etat.y) > 1.2 || !M.lieu.monde.libre(x, z, y) || M.lieu.monde.visee({ x, y: y + 1, z }, { x: 0, y: 0, z: 1 }, 0.3) < 0.3) continue;
    Object.assign(e, { x, z, y, cap: c + b + Math.PI, vx: 0, vz: 0, vitesse: 0 }); Object.assign(balade.renard, { x: x + Math.sin(c + b) + 0.7, z: z + Math.cos(c + b) }); balade.cam.lacet = c + b; balade.camera.userData.place = false;
    for (let i = 0; i < 6; i++) window.__pas(1 / 30, []); if (balade.cible?.p === q) return true; }
  return false; }"""
async def un(nav, lieu, sem):
    async with sem:
        c = await nav.new_context(viewport={'width': L, 'height': H}, is_mobile=True, has_touch=True); p = await c.new_page(); ims = []; await p.add_init_script("localStorage.setItem('baladeYakushima', 'oui')"); p.on('pageerror', lambda e: print('ERREUR', lieu, str(e)[:200]))
        await p.goto(f"http://localhost:{opt('--port', '8142')}/balade/?lieu={lieu}&perso=garcon&langue=fr&compagnon=kon&style={opt('--style', 'doux')}&demo"); await p.wait_for_function('window.__pret === true', timeout=60000)
        # (la scène d'arrivée d'un lieu, ses dialogues l'un après l'autre : on la passe)
        calme = 0
        for _ in range(90):
            if await p.evaluate("() => { for (let i = 0; i < 4; i++) window.__pas(1 / 30, []); return balade.etat.mode === 'jeu' && !balade.monde().cadre; }"):
                calme += 1
                if calme > 5: break
            else: calme = 0; await p.keyboard.press('KeyE')
            await p.wait_for_timeout(30)
        ids = await p.evaluate("() => balade.monde().passants.filter((q) => q.id && balade.monde().lieu.interactions.some((i) => i.passant === q.id)).map((q) => q.id)")
        voulus = [i for i in opt('--ids', '').split(',') if i]
        for id in [i for i in voulus if i in ids] if voulus else ids[DEPUIS:DEPUIS + MAX]:
            for _ in range(3):
                la = await p.evaluate(DEVANT, id)
                if la: break
                # (une conversation s'est ouverte toute seule : on la finit, et on recommence)
                for _ in range(40):
                    if await p.evaluate("() => { window.__pas(1 / 30, []); return balade.etat.mode === 'jeu'; }"): break
                    await p.keyboard.press('KeyE'); await p.wait_for_timeout(25)
            if not la: print(lieu, id, ': pas à portée'); continue
            await p.keyboard.press('KeyE')
            vu = await p.evaluate("async () => { for (let i = 0; i < 26; i++) { window.__pas(1 / 30, []); await new Promise((r) => setTimeout(r, 12)); } const g = window.__p.perso.visage; return !g ? 'masque' : g.masque ? 'vu (' + g.masque.figure.nom + ')' : 'PAS VU'; }")
            ims.append((f'{lieu} {id} : {vu}', Image.open(io.BytesIO(await p.screenshot())).convert('RGB')))
            for _ in range(40):
                if await p.evaluate("() => { window.__pas(1 / 30, []); return balade.etat.mode === 'jeu'; }"): break
                await p.keyboard.press('KeyE'); await p.wait_for_timeout(25)
            else: break
        await c.close(); return ims
async def tout():
    async with async_playwright() as pw:
        nav = await pw.chromium.launch(channel='msedge', args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist']); sem = asyncio.Semaphore(2)
        R = await asyncio.gather(*[un(nav, l, sem) for l in A[1].split(',')]); await nav.close()
    ims = [i for l in R for i in l]; w = 230; h = round(w * H / L); col = 9; F = ImageFont.truetype('arialbd.ttf', 12)
    P = Image.new('RGB', (col * (w + 4), -(-len(ims) // col) * (h + 20)), '#202020'); D = ImageDraw.Draw(P)
    for i, (nom, im) in enumerate(ims): x, y = i % col * (w + 4), i // col * (h + 20); P.paste(im.resize((w, h), Image.LANCZOS), (x, y + 17)); D.text((x + 3, y + 1), nom, font=F, fill='#ff6b6b' if 'PAS' in nom else '#ffe27a')
    P.save(A[0], quality=90); print(A[0], P.size, len(ims), 'conversations,', sum('PAS' in n for n, _ in ims), 'sans visage')
asyncio.run(tout())
