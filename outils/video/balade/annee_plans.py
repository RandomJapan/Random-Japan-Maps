# -*- coding: utf-8 -*-
"""Les plans de « When to visit Japan, month by month » (trajet.py, avec TRAJET=annee) : la caméra tourne autour d'un sujet, toujours dans le même
sens, un mois par mesure (une valse à 80 : 2,25 s, 135 images). Elle file aux coupes et ralentit au milieu, sur le meilleur côté : la vitesse est la
même des deux côtés d'une coupe, on croit à un seul tour. ORBITE pose la caméra elle-même (studioV3.pose).
c : le centre [x, y, z] ; r : la distance ; h : la caméra au-dessus du centre ; mid : l'angle du milieu (0 : la caméra au sud, 90 : à l'est, 180 : au
nord) ; champ ; lent, vite : les degrés parcourus lentement, et en plus aux deux bouts ; suit : ce qu'elle suit ('barque') ; quand : [[t, code]]."""
import json

M = 2.25  # un mois

ORBITE = r"""async (elan) => {
  const o = %s, B = balade, M = B.monde(), R = B.renard, K = M.kon, J = M.joueur, rad = Math.PI / 180, attendre = (ms) => new Promise((r) => setTimeout(r, ms));
  const loin = (...ids) => { for (const id of ids) { const p = M.passants.find((q) => q.id === id); if (p) Object.assign(p.etat, { x: 400, z: 400, ronde: null, trajet: null }); } };
  const poser = (x, z, cap, y = 999) => Object.assign(B.etat, { x, z, cap, y: M.lieu.monde.hauteur(x, z, y) });
  let chaque = null; const S = {};
  loin(...(o.sans || []));
  if (o.scene) await eval('(async () => { ' + o.scene + ' })()');
  trajet.horloge(); const faits = new Set(), D = o.D;
  const angle = (t) => { const x = (2 * t) / D - 1, bout = (o.bouts || [1, 1])[x < 0 ? 0 : 1]; return o.mid + o.lent * x + bout * o.vite * Math.sign(x) * Math.abs(x) ** o.n; };
  window.studioV3.pose = (q) => {
    const t = q + o.t0, a = angle(t) * rad, u = t / D; let [x, y, z] = o.c;
    for (const [i, [tq, code]] of (o.quand || []).entries()) if (t >= tq && !faits.has(i)) { faits.add(i); eval(code); }
    chaque?.(t);
    if (o.suit === 'barque') { x = M.barque.x; z = M.barque.z; }
    const r = o.r + (o.r1 ?? 0) * (u - 0.5), h = o.h + (o.h1 ?? 0) * (u - 0.5);
    return [[x + Math.sin(a) * r, y + h, z + Math.cos(a) * r], [x, y, z], o.champ];
  };
  window.studioV3.pose(-elan - o.t0); await trajet.avancer(o.elan ?? 90, 1 / 60);
}"""


def orbite(nom, lieu, i, c, r, h, mid, champ=62, D=M, lent=13, vite=32, n=6, conditions=None, avant=0.0, **k):
    de = k.pop('de', M * i)
    o = dict(c=c, r=r, h=h, mid=mid, champ=champ, D=D, lent=lent, vite=vite, n=n, t0=-avant, **{q: k.pop(q) for q in ('r1', 'h1', 'suit', 'sans', 'scene', 'quand', 'bouts', 'elan') if q in k})
    k.setdefault('sujet', None); s = k.pop('sujet')
    if s: o['scene'] = "window.__sujet = true; " + o.get('scene', '')
    return dict(nom=nom, lieu=lieu, de=de, a=de + D, avant=avant, conditions=conditions or {}, scene=ORBITE % json.dumps(o), sans_cles=True,
                cles=[(-avant, [c[0], c[1] + h, c[2] + r], c, champ), (D + 0.3, [c[0], c[1] + h, c[2] + r + 0.01], c, champ)], **k)


BARQUE = "B.jeu.embarquer(); { const b = M.barque, ar = M.lieu.barque.arrose; Object.assign(b, { x: ar.x + 6.5, z: ar.z + 1.5, v: 0, w: 0 }); b.cap = Math.atan2(ar.x - b.x, ar.z - b.z); }"
# (les lampes des pêcheurs de calmar : des points de 5 pixels, quelle que soit l'image ; à 2 880 pixels de haut, on leur rend leur taille du téléphone)
LAMPES = "let ra = K.objet; while (ra.parent) ra = ra.parent; ra.traverse((q) => { if (q.isPoints && q.geometry.attributes.position.count === 84) Object.defineProperty(q.material, 'size', { get: () => innerHeight * devicePixelRatio / 140, set() {} }); });"
FEUX = "const F = M.feux; F.spectacle({ x: 0, y: 0, z: 0, large: 0, haut: [50, 60], echelle: 3 }, {}); F.arreter(); window.__gerbe = (x, y, z, nom, teinte) => { globalThis.__teinte = teinte; F.poser(x, y, z, nom); };"
gerbe = lambda t, x, y, z, nom, c: [t, f"__gerbe({x}, {y}, {z}, '{nom}', {c})"]
TORII = dict(lieu='itsukushima', c=[0, 10.0, -72], r=36, h=-3.5)  # (il est bas dans l'image : le calendrier est au-dessus)
# (le voyageur et Kon, tournés vers cap ; Kon à côté)
def debout(x, z, cap, kx, kz, y=999): return f"poser({x}, {z}, {cap}, {y}); R.x = {kx}; R.z = {kz}; R.y = B.etat.y; R.cap = {cap}; B.etat.mode = 'depart'; "
PLANS = [
    # (le début et la fin font le même tour : la dernière image rejoint la première)
    orbite('00-torii', i=0, mid=20, lent=16, bouts=[0, 1], conditions=dict(heure=17.8), **TORII),
    orbite('01-janvier', 'udo', 1, [45.2, 7.2, -40], 5, -0.5, 255, sujet=True, scene=debout(45.2, -40, 1.4, 45.1, -39.1), conditions=dict(heure=6.0)),
    orbite('02-fevrier', 'iiyama', 2, [-9.7, 15.0, -332], 7.5, 1.8, 0, conditions=dict(heure=19.2, meteo='neige')),
    orbite('03-mars', 'dogo', 3, [-5, 10, -8], 34, 10, 256, conditions=dict(heure=17.9)),
    orbite('04-avril', 'himeji', 4, [0, 23.5, -49], 50, -4.5, 342, conditions=dict(heure=9.5, saison='printemps')),
    orbite('05-mai', 'takachiho', 5, [-2, -15.0, 22], 5.4, 1.5, 62, suit='barque', sujet=True, scene=BARQUE, conditions=dict(heure=11)),
    orbite('06-juin', 'yakushima', 6, [80, 30.6, 66], 9, 1.6, 270, conditions=dict(heure=12.5, meteo='bruine'), gamma=0.74),
    orbite('07-juillet', 'motonosumi', 7, [-5, 18.0, -26.6], 16, 1.5, 0, champ=50, conditions=dict(heure=19.6), scene=LAMPES, gamma=0.88),
    orbite('08-aout', 'tottori', 8, [28, 47.5, -42], 4.0, 0.5, 80, sujet=True, conditions=dict(heure=18.2),
           scene="J.porter('habit', 'yukata'); J.porter('main', 'ombrelle'); J.porter('tete', 'aucune'); poser(28, -42, 1.4); chaque = (t) => { B.etat.cap = 2.0 - 0.5 * t; }; R.x = 29.2; R.z = -43.2;"),
    orbite('09-septembre', 'gokayama', 9, [15.1, 4.3, 18.1], 4.4, 0.7, 350, sujet=True, conditions=dict(heure=17.2, saison='ete'),
           scene="J.porter('habit', 'yukata'); J.porter('tete', 'aucune'); const yK = M.lieu.monde.hauteur(14.6, 18, 999); B.jeu.placer(15.65, 18.25, 0, yK); B.jeu.geste('kokiriko'); K.objet.visible = false;"),
    orbite('10-octobre', 'nagoro', 10, [-42.2, 0.9, 13.6], 5.4, 2.0, 184, conditions=dict(heure=15.5, saison='automne')),
    orbite('11-novembre', 'kinkakuji', 11, [0, 5.4, 0], 29, 0, 62, conditions=dict(heure=16.6, saison='automne')),
    orbite('12-decembre', 'beppu', 12, [-22, 22, -14], 22, -8, 250, champ=66, feux=True, conditions=dict(heure=19.8), scene=FEUX, quand=[
        gerbe(0.1, 50, 45, 0, 'double', 5), gerbe(0.55, 58, 36, 26, 'kiku', 3), gerbe(0.95, 52, 52, 18, 'botan', 7), gerbe(1.35, 48, 40, 2, 'double', 0), gerbe(1.7, 60, 50, 34, 'kiku', 5)]),
    orbite('13-torii', i=13, D=2 * M, mid=4 - 16, lent=16, bouts=[1, 0], conditions=dict(heure=17.8), **TORII),
]
