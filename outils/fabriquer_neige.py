"""Fabrique les contours des préfectures enneigées, pour la neige au sol de l'hiver (site/saisons-carte.js).

Les contours de prefectures.geojson (Natural Earth) sont trop grossiers pour être vus de près : à un ou deux
kilomètres du vrai rivage par endroits, la neige s'étalait sur la mer en plaques claires, et des plages restaient sans
neige (vu à Notsuke le 2026-12-13, vrai sur toutes les côtes enneigées). Ici, le rivage vient du relief même de la
carte (Mapterhorn, zoom 12, le plus fin qu'elle demande) : la neige s'arrête donc là où la carte dessine la mer.
À l'intérieur des terres, les limites entre préfectures restent celles de prefectures.geojson.

- La mer : l'altitude où la carte montre la mer (moins de 0,6 m : le palier transparent de sa palette, ambiance.js),
  d'un seul tenant depuis le large, sans passer par un chenal de moins de ~90 m ni par un lac de eaux-japon.geojson (la
  carte les peint par-dessus la neige). Les plaines presque à 0 m derrière leurs digues (Niigata, Hachirōgata) ou au bord
  d'une lagune (le lac Jūsan) et les petites rivières gardent donc leur neige.
- Le rivage : la courbe à 1,3 m entre les points du relief (à mi-chemin du fondu de la palette entre mer et sable).
- Les terres au-delà du contour grossier (plages, caps) vont à la préfecture la plus proche, jusqu'à 4 km.

Source : Mapterhorn (déjà cité sur la carte), site/data/prefectures.geojson et site/data/eaux-japon.geojson.
Résultat : site/data/neige-prefectures.geojson (propriété "code" = numéro officiel JIS)
Lancer :  python outils/fabriquer_neige.py      (demande numpy, Pillow, scipy et shapely)
"""
import io
import json
import math
import sys
import tempfile
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from shapely import STRtree, build_area, make_valid, set_precision, unary_union
from shapely.geometry import LineString, MultiLineString, MultiPolygon, Point, Polygon, box, shape
from shapely.prepared import prep

DONNEES = Path(__file__).resolve().parent.parent / "site" / "data"
PREFECTURES = DONNEES / "prefectures.geojson"
EAUX = DONNEES / "eaux-japon.geojson"
SORTIE = DONNEES / "neige-prefectures.geojson"
CACHE = Path(tempfile.gettempdir()) / "carte-japon-neige"
TUILE = "https://tiles.mapterhorn.com/{z}/{x}/{y}.webp"
Z, T = 12, 512  # le niveau et la taille des tuiles du relief
N = 2 ** Z
# Les préfectures où la neige au sol se voit en plein hiver (NEIGE_PREFECTURES de site/saisons-carte.js, force ≥ 0,1).
# Shimane (32) n'y arrive jamais. Sans mer : Tochigi, Gunma, Nagano, Gifu.
CODES = [1, 2, 3, 4, 5, 6, 7, 9, 10, 15, 16, 17, 18, 20, 21, 31]
MER = (-1.2, 0.6)     # m : les altitudes transparentes de la palette (on voit la mer dessous)
RIVAGE = 1.3          # m : à mi-chemin entre la mer (0,6) et le sable (2)
CHENAL = 3            # pixels du relief (~14 m) : un passage plus étroit que le double ne laisse pas entrer la mer
PORTEE = 0.036        # degrés (~4 km) : de part et d'autre du contour grossier
PAS = 0.0024          # degrés (~250 m) : les préfectures grandissent vers le large pas à pas, toutes ensemble
TOLERANCE = 0.0002    # degrés (~20 m : un pixel et demi du relief)
ILOT_MIN = 0.03       # km² : les îlots plus petits restent sans neige, les trous d'eau plus petits sont bouchés


def vers_mercator(lng, lat):
    """Position en tuiles du zoom 12."""
    return (lng + 180) / 360 * N, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * N


def vers_degres(x, y):
    return x / N * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / N))))


def propre(g):
    """Seulement les surfaces, sans défaut."""
    g = make_valid(g)
    if g.geom_type in ("Polygon", "MultiPolygon"):
        return g
    return unary_union([p for p in getattr(g, "geoms", []) if p.geom_type in ("Polygon", "MultiPolygon")])


def polygones(g):
    return [g] if g.geom_type == "Polygon" else list(getattr(g, "geoms", []))


# ---------------------------------------------------------------- Le relief
def telecharger(t):
    x, y = t
    f = CACHE / f"{Z}-{x}-{y}.webp"
    if f.exists():
        return
    for essai in range(6):
        try:
            req = urllib.request.Request(TUILE.format(z=Z, x=x, y=y), headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=60) as r:
                f.write_bytes(r.read())
            return
        except urllib.error.HTTPError as e:
            if e.code == 404:  # le grand large
                f.write_bytes(b"")
                return
        except OSError:
            pass
        time.sleep(2 + 3 * essai)
    raise SystemExit(f"Tuile de relief introuvable : {x}/{y}. Relancer : le reste est gardé dans {CACHE}.")


def altitudes(x, y):
    f = CACHE / f"{Z}-{x}-{y}.webp"
    octets = f.read_bytes()
    if not octets:
        return np.zeros((T, T), np.float32)
    a = np.asarray(Image.open(io.BytesIO(octets)).convert("RGB"), np.float32)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def voisinage(tuiles, x, y, marge, defaut):
    """La tuile et une marge prise dans ses voisines ; defaut(x, y) : la valeur d'une tuile qu'on n'a pas."""
    res = np.empty((T + 2 * marge, T + 2 * marge), np.float32)
    for j, (dy, src_y, dst_y) in enumerate(((-1, slice(T - marge, T), slice(0, marge)), (0, slice(0, T), slice(marge, marge + T)), (1, slice(0, marge), slice(marge + T, None)))):
        for dx, src_x, dst_x in ((-1, slice(T - marge, T), slice(0, marge)), (0, slice(0, T), slice(marge, marge + T)), (1, slice(0, marge), slice(marge + T, None))):
            h = tuiles.get((x + dx, y + dy))
            res[dst_y, dst_x] = defaut(x + dx, y + dy) if h is None else h[src_y, src_x]
    return res


def lire_lacs():
    geo = json.loads(EAUX.read_text(encoding="utf-8"))
    return [p for f in geo["features"] if f["properties"]["t"] == "lac" for p in polygones(propre(shape(f["geometry"])))]


def dessiner_lacs(lacs, arbre, x, y, marge):
    """Les pixels des lacs dans la tuile et sa marge, un pixel de plus autour."""
    m = marge / T
    (a, d), (c, b) = vers_degres(x - m, y - m), vers_degres(x + 1 + m, y + 1 + m)
    image = Image.new("1", (T + 2 * marge, T + 2 * marge))
    dessin = ImageDraw.Draw(image)
    for i in arbre.query(box(a, b, c, d)):
        for anneau, valeur in ((lacs[i].exterior, 1), *((t, 0) for t in lacs[i].interiors)):
            dessin.polygon([((px - x) * T + marge, (py - y) * T + marge) for px, py in (vers_mercator(*q) for q in anneau.coords)], fill=valeur)
    return ndimage.binary_dilation(np.asarray(image))


def trouver_mer(tuiles, defaut, lacs):
    """Par tuile, les pixels de la mer : l'eau d'un seul tenant depuis le large, chenaux étroits et lacs fermés."""
    arbre = STRtree(lacs)
    disque = np.hypot(*np.mgrid[-CHENAL:CHENAL + 1, -CHENAL:CHENAL + 1]) <= CHENAL + 0.3
    marge = 3 * CHENAL + 2
    eaux, morceaux, parent = {}, {}, []

    def racine(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for (x, y) in tuiles:
        h = voisinage(tuiles, x, y, marge, defaut)
        eau = (h > MER[0]) & (h < MER[1]) & ~dessiner_lacs(lacs, arbre, x, y, marge)
        large = ndimage.binary_opening(eau, disque)[marge:-marge, marge:-marge]
        eaux[x, y] = eau[marge:-marge, marge:-marge]
        lab, n = ndimage.label(large)
        debut = len(parent)
        parent.extend(range(debut, debut + n))
        morceaux[x, y] = np.where(lab > 0, lab + debut - 1, -1)
    # les morceaux qui se touchent d'une tuile à l'autre n'en font qu'un ; ceux qui touchent le large absent : la mer
    mer = set()
    for (x, y), m in morceaux.items():
        for dx, dy, bord, autre in ((1, 0, np.s_[:, -1], np.s_[:, 0]), (0, 1, np.s_[-1, :], np.s_[0, :]), (-1, 0, np.s_[:, 0], None), (0, -1, np.s_[0, :], None)):
            v = morceaux.get((x + dx, y + dy))
            if v is None:
                if defaut(x + dx, y + dy) == 0:
                    mer.update(int(i) for i in np.unique(m[bord]) if i >= 0)
            elif autre is not None:
                a, b = m[bord], v[autre]
                for i, j in {(int(i), int(j)) for i, j in zip(a, b) if i >= 0 and j >= 0}:
                    parent[racine(i)] = racine(j)
    mer = {racine(i) for i in mer}
    vrai = np.array([racine(i) in mer for i in range(len(parent))] + [False])
    noyau = {t: vrai[m].astype(np.float32) for t, m in morceaux.items()}
    # la mer regagne ses recoins (l'ouverture les avait arrondis), sans remonter les chenaux
    res = {}
    for (x, y) in tuiles:
        large = voisinage(noyau, x, y, marge, lambda a, b: 1.0 if defaut(a, b) == 0 else 0.0) > 0.5
        res[x, y] = ndimage.binary_dilation(large, disque)[marge:-marge, marge:-marge] & eaux[x, y]
    return res


# ---------------------------------------------------------------- Le rivage
def rivage(tuiles, mer):
    """Les anneaux du rivage (courbe de niveau, la terre à gauche), en tuiles du zoom 12. Hors des tuiles : la mer."""
    # hauteur utile : 0 dans la mer, au moins RIVAGE (et un cheveu) sur terre, pour que la courbe les sépare toujours
    utile = {t: np.where(mer[t], 0, np.maximum(h, RIVAGE + 0.01)).astype(np.float32) for t, h in tuiles.items()}
    suivant, points = {}, {}
    L = 1 << 22  # largeur de la numérotation globale des pixels (> N × T)
    toutes = {(x + dx, y + dy) for x, y in tuiles for dx in (-1, 0) for dy in (-1, 0)}
    for (x, y) in toutes:
        h = voisinage(utile, x, y, 1, lambda a, b: 0.0)[1:, 1:]  # les carrés entre 4 pixels, un de plus à droite et en bas
        a, b, c, d = h[:-1, :-1], h[:-1, 1:], h[1:, 1:], h[1:, :-1]  # haut gauche, haut droite, bas droite, bas gauche
        cas = (a >= RIVAGE) * 8 + (b >= RIVAGE) * 4 + (c >= RIVAGE) * 2 + (d >= RIVAGE) * 1
        js, is_ = np.nonzero((cas > 0) & (cas < 15))
        for j, i in zip(js.tolist(), is_.tolist()):
            X, Y = x * T + i, y * T + j
            v = (float(a[j, i]), float(b[j, i]), float(c[j, i]), float(d[j, i]))
            # les quatre côtés du carré : haut, droite, bas, gauche (numéro commun aux deux carrés qui le partagent)
            cotes = ((0, Y * L + X), (1, Y * L + X + 1), (0, (Y + 1) * L + X), (1, Y * L + X))

            def point(k):
                cle = cotes[k]
                if cle not in points:
                    p, q = ((v[0], v[1]), (v[1], v[2]), (v[3], v[2]), (v[0], v[3]))[k]
                    t = (RIVAGE - p) / (q - p)
                    points[cle] = ((X + t, Y), (X + 1, Y + t), (X + t, Y + 1), (X, Y + t))[k]
                return cle

            for depart, arrivee in SEGMENTS[int(cas[j, i])]:
                suivant[point(depart)] = point(arrivee)
    anneaux = []
    while suivant:
        debut, cle = suivant.popitem()
        ligne = [points[debut], points[cle]]
        while cle != debut:
            cle = suivant.pop(cle)
            ligne.append(points[cle])
        anneaux.append(ligne)
    return anneaux


# carrés de la courbe de niveau : pour chaque cas (haut gauche 8, haut droite 4, bas droite 2, bas gauche 1), les
# segments d'un côté à l'autre (0 haut, 1 droite, 2 bas, 3 gauche), tous dans le même sens autour de la terre
SEGMENTS = {
    1: [(3, 2)], 2: [(2, 1)], 3: [(3, 1)], 4: [(1, 0)], 5: [(3, 2), (1, 0)], 6: [(2, 0)], 7: [(3, 0)],
    8: [(0, 3)], 9: [(0, 2)], 10: [(0, 3), (2, 1)], 11: [(0, 1)], 12: [(1, 3)], 13: [(1, 2)], 14: [(2, 3)],
}


def terres(tuiles, mer):
    """Les terres dans les tuiles, simplifiées (degrés)."""
    lignes = []
    for a in rivage(tuiles, mer):
        # (le centre du pixel i est à i + 0,5)
        lignes.append(LineString([vers_degres((px + 0.5) / T, (py + 0.5) / T) for px, py in a]))
    g = build_area(MultiLineString(lignes))
    gardes = [Polygon(p.exterior, [t for t in p.interiors if aire(Polygon(t)) >= ILOT_MIN])
              for p in polygones(g) if aire(p) >= ILOT_MIN]
    return unary_union([propre(p.simplify(TOLERANCE)) for p in gardes])


def aire(p):
    """Aire approchée en km²."""
    return p.area * 111.32 * math.cos(math.radians(p.centroid.y)) * 110.57


# ---------------------------------------------------------------- Les préfectures
def agrandir(prefs):
    """Les préfectures débordent ensemble sur la mer, pas à pas : chaque point de la côte va à la plus proche."""
    codes = sorted(prefs)
    res = dict(prefs)
    for _ in range(round(PORTEE / PAS)):
        nouveau = {}
        arbre = STRtree([res[c] for c in codes])
        for c in codes:
            g = res[c].buffer(PAS, quad_segs=3)
            autres = [nouveau.get(codes[i], res[codes[i]]) for i in arbre.query(g) if codes[i] != c]
            nouveau[c] = propre(g.difference(unary_union(autres))) if autres else g
        res = nouveau
    return res


def main():
    CACHE.mkdir(exist_ok=True)
    debut = time.time()
    geo = json.loads(PREFECTURES.read_text(encoding="utf-8"))
    prefs = {f["properties"]["code"]: propre(shape(f["geometry"])) for f in geo["features"]}
    japon = unary_union(list(prefs.values())).buffer(0.0005).buffer(-0.0005)  # (les fentes entre deux contours)
    enneigees = unary_union([prefs[c] for c in CODES])
    cote = unary_union([LineString(p.exterior.coords) for p in polygones(japon)])
    zone = enneigees.buffer(PORTEE).intersection(cote.buffer(PORTEE))
    prete, terre = prep(zone), prep(japon)

    o, s, e, n = zone.bounds
    (x0, y0), (x1, y1) = vers_mercator(o, n), vers_mercator(e, s)
    liste = []
    for x in range(int(x0), int(x1) + 1):
        for y in range(int(y0), int(y1) + 1):
            (a, d), (c, b) = vers_degres(x, y), vers_degres(x + 1, y + 1)
            if prete.intersects(box(a, b, c, d)):
                liste.append((x, y))
    with ThreadPoolExecutor(8) as pool:
        list(pool.map(telecharger, liste))
    tuiles = {t: altitudes(*t) for t in liste}
    print(f"{len(tuiles)} tuiles de relief ({time.time() - debut:.0f} s)")

    def defaut(x, y):
        """Une tuile qu'on n'a pas, loin de la côte : la terre (100 m) ou le large (0 m)."""
        return 100.0 if terre.contains(Point(*vers_degres(x + 0.5, y + 0.5))) else 0.0

    mer = trouver_mer(tuiles, defaut, lire_lacs())
    sol = terres(tuiles, mer)
    print(f"terres : {len(polygones(sol))} morceaux ({time.time() - debut:.0f} s)")

    # les tuiles, sans leur bord : au-delà, on garde le contour d'origine (il recouvre le bord, sans fente)
    carre = unary_union([box(*vers_degres(x, y + 1), *vers_degres(x + 1, y)) for x, y in liste]).buffer(-0.001, join_style="mitre")
    grandes = agrandir(prefs)
    features = []
    for c in CODES:
        g = propre(unary_union([prefs[c].difference(carre), sol.intersection(grandes[c])]))
        g = propre(set_precision(g, 0.00001))  # (arrondi à 1 m près, sans que le contour se croise)
        g = MultiPolygon([p for p in polygones(g) if aire(p) >= ILOT_MIN / 2])  # (sans les miettes de la découpe)
        coords = [[[[round(x, 5), round(y, 5)] for x, y in a.coords] for a in (p.exterior, *p.interiors)] for p in g.geoms]
        features.append({"type": "Feature", "properties": {"code": c}, "geometry": {"type": "MultiPolygon", "coordinates": coords}})
        print(f"  {c:2} : {len(coords)} morceaux, {sum(len(a) for p in coords for a in p)} points, {aire(prefs[c]):.0f} -> {sum(map(aire, g.geoms)):.0f} km²")
    SORTIE.write_text(json.dumps({"type": "FeatureCollection", "features": features}, separators=(",", ":")), encoding="utf-8")
    print(f"-> {SORTIE} ({SORTIE.stat().st_size // 1024} Ko, {time.time() - debut:.0f} s)")


if __name__ == "__main__":
    main()
