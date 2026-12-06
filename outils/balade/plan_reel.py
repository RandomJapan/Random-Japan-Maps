# -*- coding: utf-8 -*-
"""Le plan réel d'un lieu, avant de le construire : bâtiments, rues et escaliers d'OpenStreetMap,
altitudes (modèle à 5 m) et photo aérienne du GSI.
    python outils/balade/plan_reel.py dossier --lat 33.85207 --lon 132.78641 [--cadre "-330,420,-330,330"]
                                      [--reperes fichier.txt] [--points "x,z;x,z"] [--cles "id,id"] [--titre "…"]
Repère : x vers l'est, z vers le sud, en mètres, depuis --lat --lon (le repère des fichiers des lieux).
--cadre : ouest, est, nord, sud (en mètres). --cles : des identifiants OpenStreetMap de bâtiments à colorer.
--reperes : une étiquette par ligne, « x;z;texte » ou « x;z;texte;gras ». Sans lui : les noms d'OpenStreetMap
            (bâtiments de 300 m² et plus, sanctuaires, temples, bains, musées, gares, œuvres) et les escaliers comptés.
--points : où écrire l'altitude sur le plan.
Dans le dossier (celui de la session, jamais le dépôt) :
  osm/donnees.json   la réponse d'Overpass (relue telle quelle si elle existe déjà : l'effacer pour la redemander)
  gsi/               altitudes.npy (pas de 2 m, avec _xs et _zs), photo.jpg (2 pixels par mètre)
  liste.txt          ce qui porte un nom : bâtiments (emprise, surface), rues, escaliers (marches), points
  plan.png           bâtiments, rues, escaliers, courbes de niveau tous les 5 m, altitudes
  plan-photo.jpg     le même cadre sur la photo aérienne
Les altitudes sont celles du sol (bâtiments retirés) ; là où le relevé laser manque, le modèle à 10 m prend le relais."""
import io, json, math, sys, urllib.parse, urllib.request
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.stdout.reconfigure(encoding='utf-8')
ARGS = sys.argv[1:]
def opt(n, d=None):
    if n in ARGS:
        i = ARGS.index(n); v = ARGS[i + 1]; del ARGS[i:i + 2]; return v
    return d
LAT0, LON0 = float(opt('--lat') or sys.exit(__doc__)), float(opt('--lon') or sys.exit(__doc__))
X0, X1, Z0, Z1 = (float(v) for v in opt('--cadre', '-300,300,-300,300').split(','))
REPERES, POINTS, TITRE = opt('--reperes'), opt('--points', ''), opt('--titre', 'Plan réel')
CLES = {int(v) for v in opt('--cles', '').split(',') if v}
DOSSIER = Path(ARGS[0]) if ARGS else sys.exit(__doc__)
(DOSSIER / 'osm').mkdir(parents=True, exist_ok=True); (DOSSIER / 'gsi').mkdir(exist_ok=True)
MX, MZ = 111320 * math.cos(math.radians(LAT0)), 110950
AGENT = {'User-Agent': 'plan-reel/1.0'}
E = 4                                                       # pixels par mètre sur le plan

def local(lat, lon): return ((lon - LON0) * MX, -(lat - LAT0) * MZ)
def latlon(x, z): return LAT0 - z / MZ, LON0 + x / MX
def px(p): return ((p[0] - X0) * E, (p[1] - Z0) * E)

def prendre(url, donnees=None):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data=donnees, headers=AGENT), timeout=120) as r:
            return r.read()
    except Exception as e:
        if getattr(e, 'code', 0) != 404: print('  manque :', url.split('?')[0], e)     # 404 : une tuile que cette source n'a pas
        return None

# ── 1. OpenStreetMap ────────────────────────────────────────────────────────────────────────────
fichier = DOSSIER / 'osm' / 'donnees.json'
if not fichier.exists():
    (s, w), (n, e) = latlon(X0, Z1), latlon(X1, Z0)
    b = f'{s:.5f},{w:.5f},{n:.5f},{e:.5f}'
    q = (f'[out:json][timeout:90];(way({b});node({b})[~"^(name|tourism|amenity|historic|shop|railway|leisure|natural|man_made)$"~"."];'
         f'relation({b})[building];);out body;>;out skel qt;')
    rep = prendre('https://overpass-api.de/api/interpreter', urllib.parse.urlencode({'data': q}).encode()) or sys.exit('Overpass ne répond pas')
    fichier.write_bytes(rep)
d = json.loads(fichier.read_text(encoding='utf-8'))
noeuds = {e['id']: local(e['lat'], e['lon']) for e in d['elements'] if e['type'] == 'node'}
ways = [e for e in d['elements'] if e['type'] == 'way']
parId = {w['id']: w for w in ways}
relations = [e for e in d['elements'] if e['type'] == 'relation' and 'building' in e.get('tags', {})]
def tracé(w): return [noeuds[n] for n in w['nodes'] if n in noeuds]
def aire(p): return abs(sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p)))) / 2
def boite(p): return min(q[0] for q in p), max(q[0] for q in p), min(q[1] for q in p), max(q[1] for q in p)
def dedans(x, z): return X0 <= x <= X1 and Z0 <= z <= Z1

GENRES = ('highway', 'railway', 'waterway', 'leisure', 'amenity', 'tourism', 'landuse', 'natural', 'historic', 'shop', 'man_made')
def genre(t): return next((t[k] for k in GENRES if k in t), '')
lignes, auto = [f'{len(noeuds)} nœuds, {len(ways)} chemins — origine {LAT0}, {LON0} ; x est, z sud, en mètres', '', '== Bâtiments nommés =='], []
for w in ways + relations:
    t = w.get('tags', {})
    if 'building' not in t or not (t.get('name') or t.get('name:en')): continue
    p = tracé(w) if w['type'] == 'way' else [q for m in w['members'] if m['role'] == 'outer' and m['ref'] in parId for q in tracé(parId[m['ref']])]
    if not p: continue
    x0, x1, z0, z1 = boite(p); s = aire(p) if w['type'] == 'way' else (x1 - x0) * (z1 - z0)
    lignes.append(f"{w['id']:>11} {t.get('name', ''):<26} {t.get('name:en', ''):<30} x {x0:7.1f}..{x1:7.1f}  z {z0:7.1f}..{z1:7.1f} "
                  f"{s:6.0f} m²  niveaux={t.get('building:levels', '?')} {t['building']}")
    if s >= 300 or t.get('amenity') == 'place_of_worship' or t['building'] in ('shrine', 'temple'):
        auto.append(((x0 + x1) / 2, (z0 + z1) / 2, t.get('name') or t['name:en'], s >= 700))
lignes += ['', '== Rues, escaliers, parcs, cours d’eau ==']
for w in ways:
    t = w.get('tags', {})
    if 'building' in t: continue
    g, nom = genre(t), t.get('name') or t.get('name:en') or ''
    if not nom and g not in ('steps', 'pedestrian'): continue
    p = tracé(w)
    if len(p) < 2: continue
    x0, x1, z0, z1 = boite(p); lo = sum(math.dist(p[i], p[i + 1]) for i in range(len(p) - 1))
    plus = ' '.join(f'{k}={t[k]}' for k in ('covered', 'step_count', 'incline', 'surface', 'width', 'lanes', 'tunnel', 'bridge') if k in t)
    lignes.append(f"{w['id']:>11} {g:<12} {nom:<28} x {x0:7.1f}..{x1:7.1f}  z {z0:7.1f}..{z1:7.1f}  L={lo:6.1f} m  {plus}")
    if g == 'steps' and 'step_count' in t and dedans(*p[len(p) // 2]):
        auto.append((*p[len(p) // 2], f"{t['step_count']} marches", False))
lignes += ['', '== Points nommés ==']
for e in d['elements']:
    t = e.get('tags')
    if e['type'] != 'node' or not t: continue
    g, nom = genre(t), t.get('name') or t.get('name:en') or ''
    x, z = noeuds[e['id']]
    if not dedans(x, z) or (not nom and g not in ('artwork', 'memorial', 'viewpoint', 'attraction', 'clock', 'fountain')): continue
    lignes.append(f"{g:<16} {nom:<32} {t.get('name:en', ''):<30} x {x:7.1f} z {z:7.1f}")
    if nom and g in ('attraction', 'museum', 'artwork', 'memorial', 'viewpoint', 'clock', 'station', 'public_bath', 'place_of_worship', 'wayside_shrine'):
        auto.append((x, z, nom, False))
(DOSSIER / 'liste.txt').write_text('\n'.join(lignes), encoding='utf-8')

# ── 2. GSI : altitudes et photo ─────────────────────────────────────────────────────────────────
def tuile(lat, lon, z):
    n = 2 ** z
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n

def mosaique(gabarits, zoom):
    (ax, ay), (bx, by) = tuile(*latlon(X0, Z0), zoom), tuile(*latlon(X1, Z1), zoom)
    ix0, iy0 = int(ax), int(ay)
    couches = []
    for g in gabarits:                                       # une image par source : la suivante bouche les trous de la précédente
        img = Image.new('RGB', ((int(bx) - ix0 + 1) * 256, (int(by) - iy0 + 1) * 256), (128, 0, 0))
        for ix in range(ix0, int(bx) + 1):
            for iy in range(iy0, int(by) + 1):
                o = prendre(g.format(z=zoom, x=ix, y=iy))
                if o: img.paste(Image.open(io.BytesIO(o)).convert('RGB'), ((ix - ix0) * 256, (iy - iy0) * 256))
        couches.append(np.asarray(img))
    return couches, (ix0, iy0, zoom)

def pixels(xs, zs, o):
    """Pour une grille locale, la position (colonne, ligne) dans la mosaïque."""
    lon = LON0 + xs / MX; lat = LAT0 - zs / MZ
    n = 2 ** o[2]
    c = (lon + 180) / 360 * n
    l = (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n
    return (c - o[0]) * 256, (l - o[1]) * 256

fa, fp = DOSSIER / 'gsi' / 'altitudes.npy', DOSSIER / 'gsi' / 'photo.jpg'
xs, zs = np.arange(X0, X1 + 1, 2.0), np.arange(Z0, Z1 + 1, 2.0)
if not fa.exists():
    couches, o = mosaique([f'https://cyberjapandata.gsi.go.jp/xyz/{c}/{{z}}/{{x}}/{{y}}.png' for c in ('dem5a_png', 'dem5b_png', 'dem5c_png')], 15)
    dix, o10 = mosaique(['https://cyberjapandata.gsi.go.jp/xyz/dem_png/{z}/{x}/{y}.png'], 14)
    def hauteurs(a):
        a = a.astype(np.int64); v = a[..., 0] * 65536 + a[..., 1] * 256 + a[..., 2]
        return np.where(v == 8388608, np.nan, np.where(v > 8388608, v - 16777216, v) * 0.01)
    def lire(h, o):
        c, l = pixels(xs[None, :], zs[:, None], o)
        c0, l0 = np.clip(np.floor(c).astype(int), 0, h.shape[1] - 2), np.clip(np.floor(l).astype(int), 0, h.shape[0] - 2)
        fx, fy = c - c0, l - l0
        return (h[l0, c0] * (1 - fx) + h[l0, c0 + 1] * fx) * (1 - fy) + (h[l0 + 1, c0] * (1 - fx) + h[l0 + 1, c0 + 1] * fx) * fy
    G = np.full((len(zs), len(xs)), np.nan)
    for a, oo in [(c, o) for c in couches] + [(dix[0], o10)]:
        G = np.where(np.isnan(G), lire(hauteurs(a), oo), G)
    np.save(fa, G); np.save(DOSSIER / 'gsi' / 'altitudes_xs.npy', xs); np.save(DOSSIER / 'gsi' / 'altitudes_zs.npy', zs)
G = np.load(fa)
if not fp.exists():
    (photo,), o = mosaique(['https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg'], 18)
    c, l = pixels(np.arange(X0, X1, 0.5)[None, :], np.arange(Z0, Z1, 0.5)[:, None], o)
    c, l = np.broadcast_arrays(np.clip(c.astype(int), 0, photo.shape[1] - 1), np.clip(l.astype(int), 0, photo.shape[0] - 1))
    Image.fromarray(photo[l, c]).save(fp, quality=90)
print(f'altitudes : {np.nanmin(G):.1f} à {np.nanmax(G):.1f} m, {int(np.isnan(G).sum())} trous')

def alt(x, z):
    i, j = (x - xs[0]) / 2, (z - zs[0]) / 2
    i0, j0 = int(i), int(j)
    if i0 < 0 or j0 < 0 or i0 + 1 >= G.shape[1] or j0 + 1 >= G.shape[0]: return float('nan')
    fx, fy, c = i - i0, j - j0, G[j0:j0 + 2, i0:i0 + 2]
    return float((c[0, 0] * (1 - fx) + c[0, 1] * fx) * (1 - fy) + (c[1, 0] * (1 - fx) + c[1, 1] * fx) * fy)

# ── 3. Le dessin ────────────────────────────────────────────────────────────────────────────────
L, H = int((X1 - X0) * E), int((Z1 - Z0) * E)
def police(t, gras=False):
    for f in (('meiryob.ttc' if gras else 'meiryo.ttc'), 'YuGothM.ttc', 'msgothic.ttc'):
        try: return ImageFont.truetype('C:/Windows/Fonts/' + f, t)
        except OSError: pass
    return ImageFont.load_default()
LARG = {'secondary': 9, 'tertiary': 8, 'primary': 11, 'trunk': 12, 'unclassified': 5, 'residential': 4.5, 'living_street': 4, 'service': 3,
        'pedestrian': 5, 'footway': 2, 'path': 1.6, 'steps': 3, 'track': 2.5}
if REPERES:
    reperes = []
    for li in Path(REPERES).read_text(encoding='utf-8').splitlines():
        c = li.split(';')
        if len(c) >= 3: reperes.append((float(c[0]), float(c[1]), c[2].strip(), len(c) > 3))
else:
    reperes = [r for r in auto if dedans(r[0], r[1])]
points = [tuple(float(v) for v in p.split(',')) for p in POINTS.split(';') if p]

def dessiner(photo):
    if photo:
        img = Image.blend(Image.open(fp).resize((L, H), Image.LANCZOS).convert('RGB'), Image.new('RGB', (L, H), 'white'), 0.18)
    else:                                                    # crème en bas, vert sur les hauteurs
        g = np.nan_to_num(G, nan=float(np.nanmin(G)))
        t = np.clip((g - np.nanpercentile(G, 5)) / max(20, np.nanpercentile(G, 98) - np.nanpercentile(G, 5)), 0, 1)
        img = Image.fromarray(np.stack([246 - 70 * t, 243 - 28 * t, 232 - 82 * t], -1).astype(np.uint8)).resize((L, H), Image.BILINEAR)
    dr = ImageDraw.Draw(img, 'RGBA')
    if not photo:                                            # courbes tous les 5 m (carrés marchants)
        for niveau in range(int(np.nanmin(G) // 5 * 5), int(np.nanmax(G)) + 5, 5):
            coul = (150, 120, 80, 150 if niveau % 10 == 0 else 80)
            c4 = np.stack([G[:-1, :-1], G[:-1, 1:], G[1:, 1:], G[1:, :-1]])
            with np.errstate(invalid='ignore'):
                ou = np.argwhere((c4.min(0) <= niveau) & (c4.max(0) > niveau))
            for j, i in ou:
                c = c4[:, j, i]; p = [(xs[i], zs[j]), (xs[i + 1], zs[j]), (xs[i + 1], zs[j + 1]), (xs[i], zs[j + 1])]; coupes = []
                for k in range(4):
                    a, b = c[k], c[(k + 1) % 4]
                    if (a > niveau) != (b > niveau):
                        f = (niveau - a) / (b - a); coupes.append((p[k][0] + (p[(k + 1) % 4][0] - p[k][0]) * f, p[k][1] + (p[(k + 1) % 4][1] - p[k][1]) * f))
                for k in range(0, len(coupes) - 1, 2): dr.line([px(coupes[k]), px(coupes[k + 1])], fill=coul, width=1)
        for w in ways:                                       # parcs, bois, eau
            t, p = w.get('tags', {}), [px(q) for q in tracé(w)]
            if len(p) < 3 or w['nodes'][0] != w['nodes'][-1]: continue
            if t.get('leisure') in ('park', 'garden') or t.get('landuse') in ('grass', 'forest', 'religious') or t.get('natural') in ('wood', 'scrub'):
                dr.polygon(p, fill=(170, 205, 150, 120))
            if t.get('natural') == 'water': dr.polygon(p, fill=(140, 190, 230, 255))
    for passe in (0, 1):                                     # rues : le bord, puis la chaussée
        for w in ways:
            t = w.get('tags', {}); hw = t.get('highway')
            if hw not in LARG or 'building' in t: continue
            p = [px(q) for q in tracé(w)]
            if len(p) < 2: continue
            try: la = float(t.get('width', LARG[hw])) * E
            except ValueError: la = LARG[hw] * E
            if hw == 'steps':
                if passe:
                    dr.line(p, fill=(190, 80, 40, 255), width=int(la))
                    for k in range(len(p) - 1):
                        (x1, y1), (x2, y2) = p[k], p[k + 1]; n = max(1, int(math.dist(p[k], p[k + 1]) / 6))
                        lo = math.hypot(x2 - x1, y2 - y1) or 1; ux, uy = (y2 - y1) / lo * la / 2, -(x2 - x1) / lo * la / 2
                        for q in range(n + 1):
                            cx, cy = x1 + (x2 - x1) * q / n, y1 + (y2 - y1) * q / n
                            dr.line([(cx - ux, cy - uy), (cx + ux, cy + uy)], fill=(255, 235, 210, 255), width=1)
            elif photo:
                if passe and t.get('covered') == 'yes': dr.line(p, fill=(255, 120, 170, 150), width=int(la), joint='curve')
            elif not passe: dr.line(p, fill=(150, 150, 150, 255), width=int(la) + 2, joint='curve')
            else:
                coul = (255, 255, 255, 255)
                if hw == 'pedestrian': coul = (255, 205, 220, 255) if t.get('covered') == 'yes' else (250, 236, 200, 255)   # rose : passage couvert
                if hw in ('footway', 'path'): coul = (240, 225, 200, 255)
                dr.line(p, fill=coul, width=int(la), joint='curve')
    for w in ways:
        t, p = w.get('tags', {}), [px(q) for q in tracé(w)]
        if len(p) < 2: continue
        if t.get('railway') in ('tram', 'rail', 'light_rail'): dr.line(p, fill=(60, 60, 60, 255), width=3)
        if t.get('waterway'): dr.line(p, fill=(90, 150, 220, 255), width=1 if t.get('tunnel') == 'yes' else 4)
    for w in ways:                                           # bâtiments
        t, p = w.get('tags', {}), [px(q) for q in tracé(w)]
        if 'building' not in t or len(p) < 3: continue
        cle = w['id'] in CLES
        if photo:
            if cle: dr.polygon(p, outline=(200, 60, 50, 255), width=4)
        else: dr.polygon(p, fill=(200, 60, 50, 235) if cle else (214, 208, 198, 255), outline=(70, 30, 20, 255) if cle else (128, 120, 110, 255), width=2 if cle else 1)
    for r in relations:                                      # multipolygones : le contour, puis les cours
        for role in ('outer', 'inner'):
            for m in r['members']:
                if m['role'] != role or m['ref'] not in parId: continue
                p = [px(q) for q in tracé(parId[m['ref']])]
                if len(p) < 3: continue
                if photo: dr.polygon(p, outline=(200, 60, 50, 255), width=4)
                else: dr.polygon(p, fill=(200, 60, 50, 235) if role == 'outer' else (238, 226, 200, 255), outline=(70, 30, 20, 255), width=2)
    # Étiquettes : placées une à une là où rien ne les gêne, les grasses d'abord
    f1, f2, pts, poses, traits = police(30, True), police(24), [px((r[0], r[1])) for r in reperes], [], []
    def libre(b):
        if b[0] < 8 or b[1] < 80 or b[2] > L - 8 or b[3] > H - 90: return False
        if any(not (b[2] + 10 < q[0] or q[2] + 10 < b[0] or b[3] + 8 < q[1] or q[3] + 8 < b[1]) for q in poses): return False
        return not any(b[0] - 9 < qx < b[2] + 9 and b[1] - 9 < qy < b[3] + 9 for qx, qy in pts)
    for i in sorted(range(len(reperes)), key=lambda i: -reperes[i][3]):
        (cx, cy), txt, f = pts[i], reperes[i][2], f1 if reperes[i][3] else f2
        b0 = dr.textbbox((0, 0), txt, font=f); lw, lh = b0[2] - b0[0] + 12, b0[3] - b0[1] + 10
        choix = None
        for r in (26, 60, 100, 150, 210, 280, 360, 450):
            for ang in (0, 180, -90, 90, -45, -135, 45, 135, -20, 200, 20, 160):
                ux, uy = math.cos(math.radians(ang)), math.sin(math.radians(ang)); ax, ay = cx + ux * r, cy + uy * r
                bx = ax if ux > 0.3 else (ax - lw if ux < -0.3 else ax - lw / 2); by = ay if uy > 0.3 else (ay - lh if uy < -0.3 else ay - lh / 2)
                if libre((bx, by, bx + lw, by + lh)): choix = (bx, by, bx + lw, by + lh); break
            if choix: break
        choix = choix or (cx + 20, cy + 20, cx + 20 + lw, cy + 20 + lh)
        poses.append(choix); traits.append((cx, cy, choix, txt, f, b0))
    for cx, cy, b, *_ in traits: dr.line([(cx, cy), (min(max(cx, b[0]), b[2]), min(max(cy, b[1]), b[3]))], fill=(20, 20, 20, 255), width=2)
    for cx, cy, b, txt, f, b0 in traits:
        dr.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=(20, 20, 20, 255), outline=(255, 255, 255, 255))
        dr.rectangle(b, fill=(255, 255, 255, 235), outline=(20, 20, 20, 255)); dr.text((b[0] + 6 - b0[0], b[1] + 5 - b0[1]), txt, font=f, fill=(15, 15, 15, 255))
    if not photo:
        f3 = police(22, True)
        for x, z in points:
            a, (cx, cy) = alt(x, z), px((x, z))
            if a != a or any(q[0] - 70 < cx < q[2] + 6 and q[1] - 16 < cy < q[3] + 16 for q in poses): continue
            dr.rectangle([cx - 3, cy - 3, cx + 3, cy + 3], fill=(120, 70, 20, 255))
            dr.text((cx + 6, cy - 12), f'{a:.0f} m', font=f3, fill=(120, 70, 20, 255), stroke_width=3, stroke_fill=(255, 255, 255, 255))
    f4, ex, ey, blanc = police(28, True), 60, H - 70, (255, 255, 255, 255)
    dr.rectangle([ex, ey, ex + 100 * E, ey + 10], fill=(20, 20, 20, 255)); dr.rectangle([ex + 50 * E, ey, ex + 100 * E, ey + 10], fill=blanc, outline=(20, 20, 20, 255))
    dr.text((ex, ey - 38), '0', font=f4, fill=(20, 20, 20, 255), stroke_width=3, stroke_fill=blanc)
    dr.text((ex + 100 * E - 40, ey - 38), '100 m', font=f4, fill=(20, 20, 20, 255), stroke_width=3, stroke_fill=blanc)
    nx, ny = L - 90, 110
    dr.polygon([(nx, ny - 60), (nx - 22, ny + 20), (nx, ny), (nx + 22, ny + 20)], fill=(20, 20, 20, 255))
    dr.text((nx - 12, ny + 26), 'N', font=f4, fill=(20, 20, 20, 255), stroke_width=3, stroke_fill=blanc)
    suite = ' (OpenStreetMap sur la photo aérienne du GSI)' if photo else ' (OpenStreetMap, altitudes du GSI, courbes tous les 5 m)'
    dr.text((40, 30), TITRE + suite, font=police(36, True), fill=(20, 20, 20, 255), stroke_width=4, stroke_fill=blanc)
    sortie = DOSSIER / ('plan-photo.jpg' if photo else 'plan.png'); img.save(sortie); print(sortie)

dessiner(False); dessiner(True)
for x, z in points: print(f'  altitude en ({x:.0f}, {z:.0f}) : {alt(x, z):.1f} m')
