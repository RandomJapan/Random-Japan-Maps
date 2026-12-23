"""Le film du temps vivant (2026-12-23) : un seul plan, la promenade de Nagoro du plein jour au soir (lumière, averse, abris, éclaircie, bourrasque, Kon et le kappa), filmée
en temps réel avec l'interface, par l'écran du navigateur. Le scénario presse les touches ; la caméra suit.
  python -X utf8 -u outils/balade/film_vivant.py nagoro SORTIE.mp4 --port 8127 [--scene promenade|ignore] [--tel] [--compagnon kon] [--perso fille] [--duree s]
promenade : la scène entière (80 s) ; ignore : il traverse le pont en courant, sans regarder (16 s)."""
import base64, json, subprocess, sys, time
from pathlib import Path
from commun import Balade, opt, sync_playwright, ARGS, PORT, TEL

LIEU, SORTIE, SCENE = ARGS[0], Path(ARGS[1]), opt('--scene', 'promenade')
# (t : quand, en secondes ; js : ce qu'on demande au monde ; vers : où il va [x, z] ; court ; regarde : la caméra tourne vers ce cap)
SCENES = {
    'promenade': dict(duree=82, debut=dict(x=-8.6, z=-46, cap=0.2, q='heure=15.8&meteo=clair&graine=7&rencontre=non'), plan=[
        dict(t=0, js="balade.vie.T.allerA(17.5, 16)"), dict(t=0.6, vers=[-5.4, -31]), dict(t=5, js="balade.vie.forcer({ meteo: 'averse', net: false })"),
        dict(t=7.5, regarde=0.75), dict(t=14, vers=[-3.2, -20]), dict(t=19, regarde=1.1), dict(t=30, vers=[-1.2, -9]), dict(t=35, regarde=0.45),
        dict(t=38, js="balade.vie.forcer({ meteo: 'clair', net: false }); balade.vie.T.allerA(18.1, 16)"), dict(t=42, vers=[2.2, 3.2]), dict(t=47.5, vers=[0.8, 6]), dict(t=49.5, regarde=-1.4),
        dict(t=51, js="balade.vie.forcer({ vent: 1 })"), dict(t=57, js="balade.vie.forcer({ rencontre: true })"), dict(t=57, vers=[-10, 6]), dict(t=76, vers=[-20, 6])]),
    'ignore': dict(duree=16, debut=dict(x=3.4, z=5.5, cap=-1.5708, q='heure=18.05&apres=20&graine=5&rencontre=oui'), plan=[dict(t=1.2, vers=[-34, 6], court=True)]),
}
S = SCENES[SCENE]; DUREE = float(opt('--duree', S['duree']))
JS = """(S) => { const e = balade.etat, M = balade.monde(), r = balade.renard, d = S.debut, plan = S.plan.slice(); let vers = null, court = false, regarde = null, t = 0, der = 0;
  document.querySelector('.aide')?.classList.add('vue');
  Object.assign(e, { x: d.x, z: d.z, cap: d.cap }); e.y = M.lieu.monde.hauteur(e.x, e.z, 3); r.x = e.x + 0.9; r.z = e.z - 0.8; r.y = e.y; Object.assign(balade.cam, { lacet: d.cap + Math.PI, tangage: 0.3 }); balade.camera.userData.place = false;
  const tourne = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k; window.__journal = []; window.__images = 0; let vise = d.cap;
  const pas = () => { while (plan.length && plan[0].t <= t) { const q = plan.shift(); if (q.js) (0, eval)(q.js); if (q.vers) { vers = q.vers; court = !!q.court; regarde = null; } if (q.regarde != null) regarde = q.regarde; }
    const codes = []; if (vers) { const dx = vers[0] - e.x, dz = vers[1] - e.z, l = Math.hypot(dx, dz); if (l < 0.35) vers = null; else { vise = Math.atan2(dx, dz); const ecart = Math.atan2(Math.sin(vise + Math.PI - balade.cam.lacet), Math.cos(vise + Math.PI - balade.cam.lacet)); if (Math.abs(ecart) < 0.5) { codes.push('ArrowUp'); if (court) codes.push('ShiftLeft'); } } }
    if (regarde != null && !vers) vise = regarde;
    balade.cam.lacet = tourne(balade.cam.lacet, vise + Math.PI, 1 - Math.exp(-(vers ? 2.6 : 1.1) / 30)); __pas(1 / 30, codes); t += 1 / 30; window.__images++;
    const et = balade.vie.kappa.S.etape; if (et !== window.__et) { window.__et = et; __journal.push([+t.toFixed(1), et, +e.x.toFixed(1), +e.z.toFixed(1)]); } };
  window.__film = () => { const t0 = performance.now(); const b = () => { while (t * 1000 < performance.now() - t0) { pas(); if (performance.now() - t0 - t * 1000 > 400) break; } if (t < S.duree) requestAnimationFrame(b); else window.__fini = true; }; requestAnimationFrame(b); };
  for (let k = 0; k < 30; k++) __pas(1 / 30, []); }"""
with sync_playwright() as pw:
    b = Balade(pw, lieu=LIEU, compagnon=opt('--compagnon', 'kon'), perso=opt('--perso', 'fille')); p = b.p
    if not TEL: p.set_viewport_size({'width': 1280, 'height': 720})
    p.goto(f"http://localhost:{PORT}/balade/?lieu={LIEU}&perso={opt('--perso', 'fille')}&langue=fr&compagnon={opt('--compagnon', 'kon')}&demo&{S['debut']['q']}")
    p.wait_for_function('window.__pret === true', timeout=60000)
    p.evaluate(JS, {**S, 'duree': DUREE})
    images, cdp = [], p.context.new_cdp_session(p)
    def recu(m):
        images.append((m['metadata']['timestamp'], m['data'])); cdp.send('Page.screencastFrameAck', {'sessionId': m['sessionId']})
    cdp.on('Page.screencastFrame', recu)
    cdp.send('Page.startScreencast', {'format': 'jpeg', 'quality': 92, 'everyNthFrame': 1})
    p.evaluate('__film()'); t0 = time.time()
    while time.time() - t0 < DUREE + 20 and not p.evaluate('window.__fini === true'): p.wait_for_timeout(500)
    cdp.send('Page.stopScreencast'); print('durée réelle', round(time.time() - t0, 1), 's |', len(images), 'images reçues |', p.evaluate('__images'), 'calculées')
    print('rencontre :', p.evaluate('__journal')); print('erreurs :', b.erreurs or 'aucune'); b.nav.close()
SORTIE.parent.mkdir(parents=True, exist_ok=True)
f = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(SORTIE)], stdin=subprocess.PIPE)
d0, k = images[0][0], 0
for n in range(int((images[-1][0] - d0) * 30)):
    while k + 1 < len(images) and images[k + 1][0] - d0 <= n / 30: k += 1
    f.stdin.write(base64.b64decode(images[k][1]))
f.stdin.close(); f.wait(); print(SORTIE, round(SORTIE.stat().st_size / 1e6, 1), 'Mo')
