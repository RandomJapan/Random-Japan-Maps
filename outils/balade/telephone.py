# -*- coding: utf-8 -*-
"""Essayer et mesurer la balade sur un vrai téléphone, par le Wi-Fi de la maison (V3.1, 2026-12-24). Rien n'est mis en ligne, rien n'est ajouté au site : ce petit serveur
glisse les mesures dans la page au moment de l'envoyer au téléphone. Les résultats reviennent tout seuls sur le PC (outils/balade/essais-telephone/, hors de git).
  python outils/balade/telephone.py                 donne l'adresse à ouvrir sur le téléphone ; Ctrl + C pour arrêter
  python outils/balade/telephone.py --bilan         le tableau de tout ce qui est revenu
  python outils/balade/telephone.py --csv FICHIER   le même, une ligne par essai, pour un tableur (V4.1 : révision, météo, temps d'ouverture un par un, mémoire, avis)
  [--port 8150] [--ref AUTRE/site]                  la version de comparaison (par défaut la V4, .claude/worktrees/balade-v4-temoin/site, si elle est là)
  [--site AUTRE/site]                               la version essayée (par défaut celle de ce dossier ; une copie fixe, pendant qu'on y travaille : git worktree add)
  [--ici]                                           ce PC seulement (pour essayer l'outil : le téléphone ne le verrait pas)
Cinq essais : l'ouverture (première visite puis retour, l'ancienne version puis celle d'ici, tout s'enchaîne), dix minutes de marche automatique (toujours le même chemin, celui de parcours.py),
ce qui freine (deux minutes et demie : au même endroit, on ôte tour à tour les ombres, des triangles, des points, l'interface… ; 2026-12-27, un S20 FE à 29,5 images par seconde sans que rien, sur ce PC, ne l'explique),
la marche libre, et le tour des quatre lieux (Tsubosaka, Beppu, Yakushima, Himeji, puis Tsubosaka de nouveau : la mémoire, 2026-12-28).
Le temps qu'il fait : comme il vient, dix heures par beau temps, ou dix-sept heures sous la pluie. En haut de l'écran : images par seconde, 95e et 99e centiles, part des images de plus de 33,3 ms, pauses de plus de 100 ms, points vraiment dessinés. Une
tranche de deux secondes sous 29 images par seconde se sent : « lentes », leur part. L'avis (plan V4.1, pour 30 images par seconde) : tenu si 95e ≤ 40 ms, 99e ≤ 50 ms, lentes ≤ 5 %, aucune pause de plus de 100 ms.
« Première visite » : des adresses neuves et le décor gardé effacé ; seul three.js (pris sur un autre site) peut rester en mémoire d'une fois sur l'autre."""
import csv, gzip, hashlib, json, mimetypes, re, socket, subprocess, sys, threading, time
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
sys.stdout.reconfigure(encoding='utf-8'); mimetypes.add_type('text/javascript', '.js')
ARGS = sys.argv[1:]; opt = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
if '--help' in ARGS or '-h' in ARGS: sys.exit(__doc__)
ICI = Path(__file__).resolve().parent; RACINE = ICI.parents[1]; SORTIE = ICI / 'essais-telephone'; PORT = int(opt('--port', '8150'))
AUTRE = Path(opt('--ref')) if opt('--ref') else RACINE.parent / 'balade-v4-temoin' / 'site'
ICI_SITE = Path(opt('--site')) if opt('--site') else RACINE / 'site'
SITES = {'ici': ICI_SITE} | ({'avant': AUTRE} if (AUTRE / 'balade/index.html').is_file() and AUTRE.resolve() != ICI_SITE.resolve() else {})
def git(site, *q): return subprocess.run(['git', '-C', str(site), *q], capture_output=True, text=True).stdout.strip()
def nom(site):
    """« V4.1 » : d'après la branche (balade-v4.1), sinon le dossier (balade-v4-temoin : « V4 »)."""
    d = git(site, 'branch', '--show-current') or site.resolve().parent.name; m = re.match(r'balade-v([\d.]+)', d)
    if d == 'balade-sortie': return 'la sortie'  # (tout ce qui partirait en ligne)
    return 'V' + m[1] if m else site.resolve().parent.name
REVISIONS = {k: git(v, 'rev-parse', '--short', 'HEAD') + ('+' if git(v, 'status', '--porcelain', '--', '.') else '') for k, v in SITES.items()}  # (+ : avec des changements pas encore enregistrés)
NOMS = {'ici': nom(ICI_SITE), 'avant': nom(AUTRE), 'v31': 'V3.1', 'v3': 'V3'}; GENRES = {'ouverture': 'première visite', 'retour': 'retour', 'marche': 'marche seule', 'libre': 'marche libre', 'freins': 'ce qui freine', 'tour': 'tour des lieux'}
morceau = lambda fichier, nom: re.search(nom + r' = """(.*?)"""', (ICI / fichier).read_text(encoding='utf-8'), re.S).group(1)
MESURE = r"""(() => {
  const Q = new URLSearchParams(location.search), genre = Q.get('mesure'); if (!genre) return;
  try { if (Q.get('style') === 'doux') localStorage.setItem('modeDev', 'oui'); else localStorage.removeItem('modeDev'); localStorage.setItem('baladeYakushima', 'oui'); } catch {}
  // (la page d'avant, gardée vivante par le navigateur, prend de la mémoire et freine la suivante : elle est jetée, pour les deux versions ; à une première visite, la qualité automatique repart de zéro)
  try { const canal = new BroadcastChannel('balade-3d'); canal.onmessage = () => {}; canal.postMessage('essai'); window.canalEssai = canal; } catch {}
  // (et le décor gardé : la version d'avant, dans la même suite, a pu le laisser là)
  if (genre === 'ouverture') try { localStorage.removeItem('baladeAuto'); localStorage.removeItem('baladePalier'); indexedDB.deleteDatabase('balade-chantier'); } catch {}
  const version = location.pathname.split('/')[1].split('-')[0], minutes = +Q.get('minutes') || 10, numero = Date.now();
  const J = { numero, version, genre, lieu: Q.get('lieu'), style: Q.get('style'), qualite: Q.get('qualite') || 'auto', ecran: [screen.width, screen.height, devicePixelRatio], coeurs: navigator.hardwareConcurrency, appareil: navigator.userAgent, pret: null, marche: null, tranches: [], cachee: 0, erreurs: [], fini: false, chaleur: null, temps: Q.get('meteo') ? Q.get('heure') + ' h ' + Q.get('meteo') : null, etape: +Q.get('etape') || null, complet: null, octets: null, memoire: null, lots: Q.get('lots') };
  const envoyer = () => { const t = JSON.stringify(J); if (!navigator.sendBeacon?.('/mesures', t)) fetch('/mesures', { method: 'POST', body: t, keepalive: true }).catch(() => {}); };
  addEventListener('error', (e) => J.erreurs.push(String(e.message).slice(0, 200))); addEventListener('unhandledrejection', (e) => J.erreurs.push(String(e.reason).slice(0, 200)));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { J.cachee++; envoyer(); } });
  const bande = document.createElement('div'); bande.style.cssText = 'position:fixed;z-index:99999;left:50%;top:env(safe-area-inset-top,0);transform:translateX(-50%);padding:3px 8px;border-radius:0 0 8px 8px;background:#000b;color:#fff;font:11px/1.35 ui-monospace,Menlo,Consolas,monospace;pointer-events:none;white-space:pre;text-align:center';
  addEventListener('DOMContentLoaded', () => document.body.append(bande));
  const c = (L, q) => L[Math.min(L.length - 1, Math.floor(L.length * q))], a1 = (v) => Math.round(v * 10) / 10;
  const resumer = (T) => { const L = [...T].sort((a, b) => a - b), s = L.reduce((a, b) => a + b, 0); let n = 0, d = 0, f = 0, lentes = 0; for (const x of T) { n++; d += x; if (d >= 2000) { f++; if ((n * 1000) / d < 29) lentes++; n = d = 0; } } return { images: L.length, ips: a1((L.length * 1000) / s), mediane: a1(c(L, 0.5)), p95: a1(c(L, 0.95)), p99: a1(c(L, 0.99)), plus33: a1((100 * L.filter((x) => x > 33.4).length) / L.length), plus50: a1((100 * L.filter((x) => x > 50).length) / L.length), pauses50: L.filter((x) => x > 50).length, pauses: L.filter((x) => x > 100).length, lentes: f ? a1((100 * lentes) / f) : null, pire: a1(L.at(-1)), points: toile() }; };
  const toile = () => { const e = window.balade?.rendu.domElement; return e ? e.width + '×' + e.height : ''; };
  const palier = () => { try { return window.balade?.paliers?.palier ?? localStorage.getItem('baladeAuto') ?? localStorage.getItem('baladePalier'); } catch { return null; } };
  const mots = (r) => `${r.ips} i/s   95e ${r.p95}   99e ${r.p99} ms\n>33 ms : ${r.plus33} %   pauses : ${r.pauses}   ${r.points}`;
  const suivant = () => { let S = []; try { S = JSON.parse(localStorage.getItem('essaiSuite') || '[]'); } catch {} const u = S.shift(); localStorage.setItem('essaiSuite', JSON.stringify(S)); location.href = u || '/'; };
  // ce qui freine : au même endroit, à la même qualité, on ôte une chose à la fois ; ce qui rend la vitesse est ce qui coûte. js : le temps du jeu par image ; carte : celui de la carte graphique, si le téléphone le dit
  let js = 0, lance = false; const cartes = [], attendues = []; let glq = null, extq = null, essai = -1;
  if (genre === 'freins') { const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf((t) => {
    const q = extq && attendues.length < 6 ? glq.createQuery() : null; if (q) glq.beginQuery(extq.TIME_ELAPSED_EXT, q);
    const a = performance.now(); try { f(t); } finally { js += performance.now() - a; if (q) { glq.endQuery(extq.TIME_ELAPSED_EXT); attendues.push([q, essai]); } } }); }
  const relever = () => { while (attendues.length && glq.getQueryParameter(attendues[0][0], glq.QUERY_RESULT_AVAILABLE)) { const [q, e] = attendues.shift(); if (!glq.getParameter(extq.GPU_DISJOINT_EXT)) cartes[e] = (cartes[e] || 0) + glq.getQueryParameter(q, glq.QUERY_RESULT) / 1e6; glq.deleteQuery(q); } };
  const freins = async () => {
    const B = balade, R = B.rendu, gl = R.getContext(), e = B.etat, { PALIERS } = await import(new URL('./qualite.js', location.href).href), dormir = (ms) => new Promise((f) => setTimeout(f, ms)), modele = { ...PALIERS[0] };
    for (let i = 0; i < 80 && !document.querySelector('.dialogue').hidden; i++) { touche('keydown', 'Enter'); touche('keyup', 'Enter'); await dormir(150); }
    const H = {}, rendre = R.render, ombres = R.shadowMap.render;
    // (2026-12-28 : lissage, le nombre d'échantillons par point de l'image, quatre d'ordinaire ; uni : tout d'une couleur, la forme sans la matière ; après : sans les retouches de l'image)
    let grande = null; const viser = R.setRenderTarget; R.setRenderTarget = function (c, ...q) { if (c && (c.samples > 0 || c === grande)) { grande = c; const n = H.lissage ?? 4; if (c.samples !== n) { c.dispose(); c.samples = n; } } return viser.call(R, c, ...q); };
    const { MeshBasicMaterial } = await import('https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js'), unie = new MeshBasicMaterial({ color: 0x88aa77 });
    R.render = (...a) => { if (H.dessin || (H.apres && a[0] !== B.scene && R.getRenderTarget())) return; const jeu = a[0] === B.scene; if (jeu && H.uni) B.scene.overrideMaterial = unie; rendre.apply(R, a); if (jeu) B.scene.overrideMaterial = null; }; R.shadowMap.render = (...a) => { if (!H.ombres) ombres.apply(R.shadowMap, a); };
    for (const [nom, k] of [['drawElements', 1], ['drawArrays', 2], ['drawElementsInstanced', 1], ['drawArraysInstanced', 2]]) { const v = gl[nom].bind(gl); gl[nom] = (...a) => { if (H.triangles) return; if (H.moitie && a[k] > 6) a[k] = Math.floor(a[k] / 6) * 3; v(...a); }; }
    const poser = (n, plus = {}) => { Object.assign(PALIERS[0], PALIERS[n], plus); const c = localStorage.getItem('baladeQualite'); B.paliers.choisir('eleve'); if (c == null) localStorage.removeItem('baladeQualite'); else localStorage.setItem('baladeQualite', c); if (!n) Object.assign(PALIERS[0], modele); };
    const autour = [...document.body.children].filter((x) => x !== bande && !x.contains(R.domElement) && !/^(SCRIPT|STYLE)$/.test(x.tagName)), interface_ = (non) => { for (const x of autour) x.style.display = non ? 'none' : ''; };
    const P = PALIERS.length - 1, ESSAIS = [['tel quel', {}], ['sans rien dessiner', { dessin: 1 }], ['sans les triangles', { triangles: 1 }], ['la moitié des triangles', { moitie: 1 }], ['sans les ombres', { ombres: 1 }], ['la moitié des points', { points: 1 }], ['sans l’interface', { interface: 1 }], ['lissage à 2', { lissage: 2 }], ['sans lissage', { lissage: 0 }], ['d’une seule couleur', { uni: 1 }], ['sans les retouches', { apres: 1 }], ['tout dessiné, même caché', { caches: 1 }], ['tel quel, à la fin', {}], ['palier 3', { palier: 3 }], ['palier 1', { palier: 1 }], ['palier 1, sans lissage', { palier: 1, lissage: 0 }]];
    pts = (CHEMIN)().pts; const aller = pts.slice(0, Math.ceil(pts.length / 2)), m = B.monde().lieu.monde; J.freins = [];
    glq = gl; extq = gl.getExtension('EXT_disjoint_timer_query_webgl2'); let y = e.y, i0 = 0;
    for (const part of [0.04, 0.5]) {
      const i = Math.min(aller.length - 8, Math.max(2, Math.floor(aller.length * part))), [x, z] = aller[i], [vx, vz] = aller[i + 6]; for (; i0 <= i; i0++) y = m.hauteur(aller[i0][0], aller[i0][1], y + 0.4);
      for (const [nomE, h] of ESSAIS) {
        poser(h.palier ?? P, h.points ? { pixels: PALIERS[P].pixels * 0.7 } : {}); Object.assign(H, { dessin: 0, triangles: 0, moitie: 0, ombres: 0, lissage: 4, uni: 0, apres: 0 }, h); interface_(h.interface); const caches = B.monde().caches; if (caches) caches.arrete = !!h.caches;
        Object.assign(e, { x, z, y, vx: 0, vz: 0, cap: Math.atan2(vx - x, vz - z) }); B.cam.lacet = e.cap + Math.PI; B.camera.userData.place = false; await dormir(900);
        const n = essai = J.freins.length, L = []; js = 0; let d = performance.now(); const T1 = d + 3200;
        await new Promise((f) => { const u = () => { const t = performance.now(); L.push(t - d); d = t; if (extq) relever(); t < T1 ? requestAnimationFrame(u) : f(); }; requestAnimationFrame(u); });
        L.shift(); if (nomE === 'tel quel') tout.push(...L); J.freins.push({ endroit: part, essai: nomE, ...resumer(L), js: a1(js / L.length), images_: L.length }); bande.textContent = `${n + 1} sur ${ESSAIS.length * 2}\n${nomE} : ${J.freins[n].ips} i/s`;
      }
    }
    Object.assign(H, { dessin: 0, triangles: 0, moitie: 0, ombres: 0, lissage: 4, uni: 0, apres: 0 }); interface_(false); poser(P); await dormir(800); if (extq) relever(); J.freins.forEach((f, n) => { f.carte = cartes[n] ? a1(cartes[n] / f.images_) : null; delete f.images_; });
    finir();
  };
  const decrire = async () => { try { const g = balade.rendu.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); J.puce = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; } catch {} try { const b = await navigator.getBattery(); J.batterie = [Math.round(b.level * 100), b.charging]; } catch {}
    J.octets = Math.round(performance.getEntriesByType('resource').reduce((s, e) => s + (e.transferSize || 0), 0) / 1024); window.chantier?.tranquille?.then(() => { J.complet = Math.round(performance.now()); }); };
  const memoire = () => { const m = performance.memory; J.memoire = m ? Math.round(m.usedJSHeapSize / 1048576) : null; };
  let avant = 0, debut = 0, attente = 0, dessinee = 0, T = [], tout = [], derniers = [], T0 = 0, vu = 0;
  const finir = () => {
    J.fini = true; J.total = resumer(tout); memoire(); envoyer(); arreter();
    const f = document.createElement('div'); f.style.cssText = 'position:fixed;z-index:99999;inset:0;background:#000d;color:#fff;font:17px/1.5 system-ui;display:grid;place-content:center;text-align:center;gap:12px;padding:20px';
    f.innerHTML = '<b>C’est fini, merci.</b><div style="white-space:pre;font:12px/1.5 ui-monospace,monospace"></div><div>Au dos, le téléphone est…</div>'; f.children[1].textContent = mots(J.total);
    for (const q of ['froid', 'tiède', 'chaud', 'brûlant']) { const b = document.createElement('button'); b.textContent = q; b.style.cssText = 'font:inherit;padding:12px 28px;border:0;border-radius:10px;background:#fff;color:#111'; b.onclick = () => { J.chaleur = q; envoyer(); setTimeout(suivant, 400); }; f.append(b); }
    document.body.append(f);
  };
  // la marche automatique : le chemin de parcours.py, marche et course par tranches de six secondes, un dialogue passé dès qu'il s'ouvre
  const touche = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
  let pts = null, k = 0, court = false, bloque = 0, px = 0, pz = 0, marche = false; const arreter = () => { if (marche) { touche('keyup', 'KeyW'); touche('keyup', 'ShiftLeft'); marche = false; } };
  const guider = (dt, s) => {
    const e = balade.etat; if (!marche) { marche = true; touche('keydown', 'KeyW'); }
    const boite = document.querySelector('.dialogue'), choix = document.querySelector('.dialogue-choix'); if ((boite && !boite.hidden) || (choix && !choix.hidden)) { if (Math.floor(s * 4) !== vu) { vu = Math.floor(s * 4); touche('keydown', 'Enter'); touche('keyup', 'Enter'); } return; }
    while (k < pts.length - 1 && Math.hypot(pts[k][0] - e.x, pts[k][1] - e.z) < 1) k++;
    if (k >= pts.length - 1) k = 0;
    const [x, z] = pts[Math.min(pts.length - 1, k + 1)], v = Math.atan2(x - e.x, z - e.z) + Math.PI, a = Math.atan2(Math.sin(v - balade.cam.lacet), Math.cos(v - balade.cam.lacet)); balade.cam.lacet += a * Math.min(1, dt * 6);
    const veut = Math.floor(s / 6) % 2 === 1; if (veut !== court) { court = veut; touche(court ? 'keydown' : 'keyup', 'ShiftLeft'); }
    bloque = Math.hypot(e.x - px, e.z - pz) < 0.002 ? bloque + dt : 0; px = e.x; pz = e.z; if (bloque > 1) { k = Math.min(pts.length - 1, k + 2); [e.x, e.z] = pts[k]; bloque = 0; }
  };
  const image = (t) => {
    requestAnimationFrame(image);
    if (J.fini) return;
    if (!J.pret && window.__pret) { J.pret = Math.round(performance.now()); decrire(); }
    if (genre === 'freins') { if (J.pret && !lance) { lance = true; bande.textContent = 'l’essai commence, ne touche à rien'; setTimeout(() => freins().catch((x) => { J.erreurs.push(String(x?.stack || x).slice(0, 300)); envoyer(); bande.textContent = 'raté : ' + x; }), 3000); } return; }
    const R = window.__robot;
    if (genre !== 'libre') { if (!R?.marche) { bande.textContent = J.pret ? 'ouvert en ' + (J.pret / 1000).toFixed(1) + ' s' : 'ouverture… ' + (performance.now() / 1000).toFixed(0) + ' s'; return; } J.marche ??= Math.round(R.marche); }
    else if (!J.pret) return;
    if (genre === 'ouverture' || genre === 'retour' || genre === 'tour') { if (!R.fini) return; J.dix = resumer(R.ecarts.slice(1)); J.dix.palier = palier(); J.qualite_ = (balade.paliers?.journal || []).slice(0, 12); memoire(); J.fini = true; envoyer(); setTimeout(suivant, 900); return; }
    if (!T0) { if (genre === 'marche') { if (!R.fini) return; if (!pts) { touche('keyup', 'ArrowUp'); pts = (CHEMIN)().pts; return; } } T0 = debut = avant = t; return; }
    const dt = t - avant; avant = t;
    if (document.hidden || dt > 3000) { debut += dt; T0 += dt; return; } // (l'écran éteint, une autre appli : cette attente ne compte pas)
    // (on compte les images que le jeu a vraiment dessinées : bridé à 30 régulières, il saute un rafraîchissement de l'écran sur deux, et l'outil disait encore 58 ; 2026-12-30)
    attente += dt; const vue = balade.rendu.info.render.frame, neuve = vue !== dessinee; if (neuve) { dessinee = vue; T.push(attente); tout.push(attente); derniers.push(attente); attente = 0; if (derniers.length > 120) derniers.shift(); }
    const s = (t - T0) / 1000; if (genre === 'marche') guider(dt / 1000, s);
    if (neuve && tout.length % 30 === 0) bande.textContent = mots(resumer(derniers)) + `\n${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} sur ${minutes}`;
    if (t - debut >= 60000) { J.tranches.push({ ...resumer(T), palier: palier(), bride: !!balade.paliers?.pose }); J.qualite_ = (balade.paliers?.journal || []).slice(0, 40); T = []; debut = t; envoyer(); if (J.tranches.length >= minutes) finir(); }
  };
  requestAnimationFrame(image);
})();"""
def glisser(page):
    robot = morceau('jalons.py', 'ROBOT'); mesure = MESURE.replace('(CHEMIN)()', '(' + morceau('parcours.py', 'CHEMIN') + ')()')  # (deux fois : la marche, ce qui freine)
    # (la marche libre : le robot ne touche à rien)
    return page.replace('<head>', "<head><script>if (new URLSearchParams(location.search).get('mesure') && new URLSearchParams(location.search).get('mesure') !== 'libre' && new URLSearchParams(location.search).get('mesure') !== 'freins') " + robot + ';\n' + mesure + '</script>', 1)
MEM, DITS = {}, {}
def corps(version, chemin):
    # (la date du fichier compte : sans elle, l'outil lancé à midi servait encore à 15 h 30 la version de midi ; 2026-12-27)
    base = SITES[version].resolve(); f = (base / chemin).resolve()
    if base not in f.parents or not f.is_file(): return None
    cle = (version, chemin); date = f.stat().st_mtime_ns
    if cle not in MEM or MEM[cle][3] != date:
        b = f.read_bytes(); texte = f.suffix in ('.js', '.css', '.html', '.json', '.csv', '.svg')
        if chemin == 'balade/index.html': b = glisser(b.decode('utf-8')).encode('utf-8')
        MEM[cle] = (gzip.compress(b, 6) if texte else b, texte, '"' + hashlib.md5(b).hexdigest() + '"', date)
    return MEM[cle][:3]
VERROU = threading.Lock()  # (un téléphone renvoie parfois deux fois de suite le même essai : deux écritures à la fois abîmaient le fichier, et la page ne s'ouvrait plus ; 2026-12-30)
def lire():
    L = []
    for f in SORTIE.glob('*.json') if SORTIE.is_dir() else []:
        try: L.append(json.loads(f.read_text(encoding='utf-8')))
        except ValueError: print('illisible, laissé de côté :', f.name, flush=True)
    return sorted(L, key=lambda q: q['numero'])
def appareil(q):
    u = q['appareil']; return ('iPhone' if 'iPhone' in u else 'iPad' if 'iPad' in u else (re.search(r'Android [\d.]+(; [^);]+)?', u) or [u[:24]])[0])
def ligne(q):
    s = lambda v: '–' if v is None else f'{v / 1000:.1f} s'; r = q.get('total') or (q['tranches'][-1] if q['tranches'] else q.get('dix')); T = q['tranches']
    etat = 'fini' if q['fini'] else f"interrompu après {len(T)} min"; evolution = f"{T[0]['ips']} → {T[-1]['ips']}" if len(T) > 1 else '–'
    return [time.strftime('%d/%m %H:%M', time.localtime(q['numero'] / 1000)), appareil(q), (q.get('site') or NOMS.get(q['version'], q['version'])) + (' en deux fois' if q.get('lots') == '2' else ''), q['lieu'], 'visiteurs' if q['style'] == 'encre' else 'doux', q['qualite'], GENRES.get(q['genre'], q['genre']) + (f" {q['etape']}" if q.get('etape') else '') + (f", {q['temps']}" if q.get('temps') else ''), etat, s(q['pret']), s(q['marche']), s(q.get('complet'))] + ([str(r[k]) for k in ('ips', 'p95', 'p99', 'plus33')] + [str(r.get('lentes', '–')), str(r['pauses']), r['points']] if r else ['–'] * 7) + [evolution, q['chaleur'] or '–', str(len(q['erreurs']))]
TITRES = ['Quand', 'Appareil', 'Version', 'Lieu', 'Style', 'Qualité', 'Essai', 'État', 'Ouvert', '1er pas', 'Complet', 'Images/s', '95e (ms)', '99e (ms)', '> 33,3 ms (%)', 'Lentes (%)', 'Pauses > 100 ms', 'Points dessinés', 'Images/s, 1re → dernière minute', 'Au dos', 'Erreurs']
ACCUEIL = r"""<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Essai de la balade</title>
<style>body{font:17px/1.45 system-ui;margin:0;padding:18px;color:#1d2a36;background:#f5f1e8}h1{font-size:22px;margin:0 0 4px}label{display:block;margin:12px 0 4px;font-weight:600}select,button{font:inherit;width:100%;padding:13px;border-radius:10px;border:1px solid #b9b2a2;background:#fff}button{margin-top:12px;border:0;background:#1f4e6b;color:#fff;font-weight:600}button.b{background:#fff;color:#1f4e6b;border:1px solid #1f4e6b}small{color:#5c6670}table{border-collapse:collapse;font-size:12px;margin-top:8px}td,th{border:1px solid #cfc8b8;padding:4px 6px;white-space:nowrap}div.t{overflow-x:auto}</style>
<h1>Essai de la balade 3D</h1><small>Avant de commencer : batterie au-dessus de 50 %, pas en charge, mode économie d’énergie coupé, écran réglé pour ne pas s’éteindre.</small>
<label>Lieu</label><select id="lieu">LIEUX</select><label>Style</label><select id="style"><option value="encre">celui des visiteurs</option><option value="doux">le nouveau, doux (mode développeur)</option></select>
<label>Qualité</label><select id="qualite"><option value="auto">automatique</option><option value="eco">Économie</option><option value="leger">Léger</option><option value="equilibre">Équilibré</option><option value="eleve">Élevé</option></select>
<label>Le temps qu’il fait</label><select id="temps"><option value="">comme il vient</option><option value="&heure=10&meteo=clair">10 h, beau temps</option><option value="&heure=17&meteo=averse">17 h, la pluie</option></select>
<button data-e="ouverture">1 · Ouverture (3 à 4 minutes, tout s’enchaîne)</button><button data-e="marche">2 · Dix minutes de marche automatique</button><button data-e="freins">3 · Chercher ce qui freine (deux minutes et demie)</button><button data-e="tour">4 · Le tour de quatre lieux (deux minutes, tout s’enchaîne)</button><button class="b" data-e="libre">5 · Marche libre, mesures à l’écran</button><button class="b" data-e="jouer">Jouer, sans mesure</button>
<h1 style="margin-top:26px">Résultats déjà revenus</h1><div class="t">TABLEAU</div>
<script>
// (le style proposé : le nouveau pour cette version ; pour le lot son et mémoire, qui n'a pas alleger.js, toujours celui des visiteurs)
// (FACONS : les versions de l'essai d'ouverture)
const $ = (i) => document.getElementById(i), VERSIONS = AVEC; for (const i of ['lieu', 'style', 'qualite', 'temps']) { const v = i === 'style' ? (DOUX ? localStorage.getItem('essai-style') || 'doux' : 'encre') : localStorage.getItem('essai-' + i); if (v) $(i).value = v; $(i).onchange = () => localStorage.setItem('essai-' + i, $(i).value); }
localStorage.removeItem('essaiSuite');
const adresse = (v, n, plus, lieu = $('lieu').value) => `/${v}-${n}/balade/?lieu=${lieu}&perso=fille&langue=fr&compagnon=kon&style=${$('style').value}` + ($('style').value === 'doux' && $('qualite').value !== 'auto' ? '&qualite=' + $('qualite').value : '') + ($('style').value === 'doux' ? $('temps').value : '') + plus;
for (const b of document.querySelectorAll('button')) b.onclick = async () => {
  const FACONS = VERSIONS.map((v) => [v, '']);
  const n = Date.now().toString(36), e = b.dataset.e;
  try { localStorage.setItem('modeDev', $('style').value === 'doux' ? 'oui' : 'non'); } catch {}
  if (e === 'ouverture' || e === 'tour') await new Promise((r) => { try { const q = indexedDB.deleteDatabase('balade-chantier'); q.onsuccess = q.onerror = q.onblocked = r; setTimeout(r, 1500); } catch { r(); } });
  // (une fois sur deux, la version d'ici passe la première : la dernière tombait toujours sur un téléphone plus chaud)
  const tour = +(localStorage.getItem('essaiTour') || 0); if (e === 'ouverture') localStorage.setItem('essaiTour', 1 - tour);
  const S = e === 'ouverture' ? (tour ? [...FACONS].reverse() : FACONS).flatMap(([v, plus]) => [adresse(v, n + plus.slice(-1), '&mesure=ouverture' + plus), adresse(v, n + plus.slice(-1), '&mesure=retour' + plus)]) : e === 'tour' ? ['tsubosaka', 'beppu', 'yakushima', 'himeji', 'tsubosaka'].map((l, i) => adresse('ici', n, `&mesure=tour&etape=${i + 1}`, l)) : [adresse('ici', 'essai', e === 'jouer' ? '' : '&mesure=' + e)];
  const u = S.shift(); localStorage.setItem('essaiSuite', JSON.stringify(S)); location.href = u;
};
</script>"""
class S(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def rendre(self, code, b=b'', sorte='text/html; charset=utf-8', **q):
        self.send_response(code); self.send_header('Content-Type', sorte); self.send_header('Content-Length', str(len(b)))
        for n, v in q.items(): self.send_header(n.replace('_', '-'), v)
        self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        c = self.path.split('?')[0].lstrip('/')
        if not c:
            lieux = re.findall(r'^  (\w+): \{', (SITES['ici'] / 'balade/lieux-infos.js').read_text(encoding='utf-8'), re.M); premiers = ['beppu', 'tsubosaka', 'gokayama', 'itsukushima']; lieux = premiers + [l for l in lieux if l not in premiers]
            t = '<table><tr>' + ''.join(f'<th>{x}</th>' for x in TITRES) + '</tr>' + ''.join('<tr>' + ''.join('<td>' + x.replace('&', '&amp;').replace('<', '&lt;') + '</td>' for x in ligne(q)) + '</tr>' for q in lire()[::-1]) + '</table>'
            return self.rendre(200, ACCUEIL.replace('LIEUX', ''.join(f'<option>{l}</option>' for l in lieux)).replace('TABLEAU', t).replace('DOUX', json.dumps((SITES['ici'] / 'balade/alleger.js').is_file())).replace('AVEC', json.dumps([v for v in ('avant', 'ici') if v in SITES])).encode('utf-8'), Cache_Control='no-store')
        v, _, reste = c.partition('/'); v = v.split('-')[0]; reste = reste + 'index.html' if reste == '' or reste.endswith('/') else reste; q = corps(v, reste) if v in SITES else None
        if not q: return self.rendre(404)
        b, gz, tag = q; garder = dict(ETag=tag, Cache_Control='no-cache' if '-' not in c.partition('/')[0] or c.partition('/')[0].endswith('-essai') else 'max-age=600', Last_Modified='Tue, 01 Dec 2026 08:00:00 GMT')
        if self.headers.get('If-None-Match') == tag: self.send_response(304); [self.send_header(n.replace('_', '-'), x) for n, x in garder.items()]; self.send_header('Content-Length', '0'); return self.end_headers()
        self.rendre(200, b, mimetypes.guess_type(reste)[0] or 'application/octet-stream', **garder, **({'Content_Encoding': 'gzip'} if gz else {}))
    def do_POST(self):
        n = int(self.headers.get('Content-Length') or 0)
        if self.path != '/mesures' or not 0 < n < 200000: return self.rendre(400)
        try: q = json.loads(self.rfile.read(n)); q['numero'] = int(q['numero']); q['site'] = NOMS.get(q['version'], q['version']); q['revision'] = REVISIONS.get(q['version'], ''); ligne(q)
        except Exception: return self.rendre(400)
        SORTIE.mkdir(exist_ok=True); nom = '-'.join(re.sub(r'\W', '', str(q[k])) for k in ('numero', 'site', 'lieu', 'style', 'genre')); f = SORTIE / f'{nom[:90]}.json'
        with VERROU: f.with_suffix('.tmp').write_text(json.dumps(q, ensure_ascii=False, indent=1), encoding='utf-8'); f.with_suffix('.tmp').replace(f)
        self.rendre(204)
        if DITS.get(q['numero']) != ligne(q): DITS[q['numero']] = ligne(q); print('  '.join(ligne(q)), flush=True)
def avis(r):
    """L'avis d'un essai, pour 30 images par seconde régulières (plan V4.1, §3)."""
    if not r: return ''
    non = [n for n, k in (('95e', r['p95'] > 40), ('99e', r['p99'] > 50), ('lentes', (r.get('lentes') or 0) > 5), ('pauses', r['pauses'] > 0)) if k]
    return 'tenu' if not non else 'à corriger : ' + ', '.join(non)
def tableur(fichier):
    L = lire(); s = lambda v: '' if v is None else f'{v / 1000:.2f}'.replace('.', ','); n = lambda v: '' if v is None else str(v).replace('.', ',')
    with open(fichier, 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f, delimiter=';')
        w.writerow(['Quand', 'Version', 'Révision', 'Appareil', 'Puce graphique', 'Écran', 'Batterie (%)', 'En charge', 'Au dos', 'Lieu', 'Style', 'Qualité', 'Temps', 'Essai', 'État du cache', 'Ouvert (s)', 'Premier pas (s)', 'Complet (s)', 'Reçu (Ko)', 'Images/s',
                    'Images/s par minute', 'Paliers par minute', '95e (ms)', '99e (ms)', '> 33,3 ms (%)', 'Tranches de 2 s < 29 i/s (%)', 'Pauses > 50 ms', 'Pauses > 100 ms', 'Pire (ms)', 'Points dessinés', 'Mémoire du jeu (Mo)', 'Page cachée (fois)', 'Erreurs', 'Fini', 'Avis à 30 i/s', 'Fichier'])
        for q in L:
            T = q['tranches']; r = q.get('total') or (T[-1] if T else q.get('dix')) or {}; b = q.get('batterie') or [None, None]; froid = q['genre'] == 'ouverture' or (q['genre'] == 'tour' and (q.get('etape') or 0) < 5)
            w.writerow([time.strftime('%Y-%m-%d %H:%M', time.localtime(q['numero'] / 1000)), q.get('site') or q['version'], q.get('revision', ''), appareil(q), q.get('puce', ''), '×'.join(map(str, q['ecran'][:2])) + f" à {q['ecran'][2]}", n(b[0]), {True: 'oui', False: 'non'}.get(b[1], ''), q['chaleur'] or '',
                        q['lieu'], q['style'], q['qualite'], q.get('temps') or '', GENRES.get(q['genre'], q['genre']) + (f" {q['etape']}" if q.get('etape') else ''), 'vide' if froid else 'gardé', s(q['pret']), s(q['marche']), s(q.get('complet')), n(q.get('octets')), n(r.get('ips')), ' '.join(n(x['ips']) for x in T),
                        ' '.join(str(x.get('palier', '')) for x in T), n(r.get('p95')), n(r.get('p99')), n(r.get('plus33')), n(r.get('lentes')), n(r.get('pauses50')), n(r.get('pauses')), n(r.get('pire')), r.get('points', ''), n(q.get('memoire')), q['cachee'], ' / '.join(q['erreurs']), 'oui' if q['fini'] else 'non',
                        avis(r), f"{q['numero']}"])
    print(f'{len(L)} essais écrits dans {fichier}')
def bilan():
    L = lire()
    print('| ' + ' | '.join(TITRES) + ' |\n|' + '---|' * len(TITRES)); [print('| ' + ' | '.join(ligne(q)) + ' |') for q in L]
    for q in L:
        if not q.get('freins'): continue
        print(f"\n{time.strftime('%d/%m %H:%M', time.localtime(q['numero'] / 1000))}, {q['lieu']} : ce qui freine ({q.get('puce') or 'puce inconnue'} ; batterie {q.get('batterie')})\n| Endroit | Essai | Images/s | Jeu (ms) | Carte (ms) | 95e (ms) |\n|---|---|---|---|---|---|")
        for f in q['freins']: print(f"| {'départ' if f['endroit'] < 0.3 else 'milieu'} | {f['essai']} | {f['ips']} | {f['js']} | {f['carte'] if f['carte'] is not None else '–'} | {f['p95']} |")
    print(f'\n{len(L)} essais, dans {SORTIE}' if L else 'rien n’est encore revenu')
def adresse_locale():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try: s.connect(('192.0.2.1', 9)); return s.getsockname()[0]  # (rien n'est envoyé : on demande seulement par quelle carte réseau on sortirait)
    except OSError: return '127.0.0.1'
    finally: s.close()
if __name__ == '__main__':
    if '--bilan' in ARGS: bilan(); sys.exit()
    if '--csv' in ARGS: tableur(opt('--csv')); sys.exit()
    srv = ThreadingHTTPServer(('127.0.0.1' if '--ici' in ARGS else '0.0.0.0', PORT), S); srv.daemon_threads = True
    print(f"Sur le téléphone, dans le même Wi-Fi que ce PC, ouvrir :\n\n    http://{adresse_locale()}:{PORT}/\n\nVersions servies : {', '.join(NOMS[v] for v in SITES)}. Si Windows le demande, autoriser Python sur les réseaux privés. Ctrl + C pour arrêter.\nLes résultats s'affichent ici dès qu'ils arrivent :", flush=True)
    try: srv.serve_forever()
    except KeyboardInterrupt: print('\narrêté')
