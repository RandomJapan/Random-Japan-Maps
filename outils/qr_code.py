"""QR code stylisé de la carte (demande du propriétaire, 2026-12-02 : « fais moi un qr code
stylisé pour la carte qui donne accès à la carte quand on le scanne »).

    python outils/qr_code.py                       # la carte, sorties dans videos/carte/qr-code/
    python outils/qr_code.py https://… nom         # un autre lien : le QR seul, sans affiche

Il faut le serveur local (port 8123) pour le fond de carte des affiches ; Edge (Playwright)
dessine le SVG et les affiches. Chaque image est relue par OpenCV avant d'être gardée.

Le code est écrit ici (pas de bibliothèque à installer) : mode octet, correction H (30 %),
la plus forte, pour que le logo du centre ne gêne pas la lecture.
"""
import base64
import sys
from pathlib import Path

ICI = Path(__file__).parent
RACINE = ICI.parent

# --- Le code QR (d'après l'algorithme de référence de Nayuki, qrcodegen) -------------------

# Correction H : octets de correction par bloc et nombre de blocs, versions 1 à 10.
ECC_PAR_BLOC_H = [None, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28]
BLOCS_H = [None, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8]


def _mul(x, y):
    """Produit dans GF(2^8), polynôme 0x11D."""
    z = 0
    for i in range(7, -1, -1):
        z = (z << 1) ^ ((z >> 7) * 0x11D)
        z ^= ((y >> i) & 1) * x
    return z & 0xFF


def _diviseur(degre):
    res = [0] * (degre - 1) + [1]
    racine = 1
    for _ in range(degre):
        for j in range(degre):
            res[j] = _mul(res[j], racine)
            if j + 1 < degre:
                res[j] ^= res[j + 1]
        racine = _mul(racine, 0x02)
    return res


def _reste(donnees, diviseur):
    res = [0] * len(diviseur)
    for b in donnees:
        f = b ^ res.pop(0)
        res.append(0)
        for i, c in enumerate(diviseur):
            res[i] ^= _mul(c, f)
    return res


def _modules_bruts(v):
    r = (16 * v + 128) * v + 64
    if v >= 2:
        n = v // 7 + 2
        r -= (25 * n - 10) * n - 55
        if v >= 7:
            r -= 36
    return r


def _alignements(v):
    if v == 1:
        return []
    n = v // 7 + 2
    taille = v * 4 + 17
    pas = (v * 8 + n * 3 + 5) // (n * 4 - 4) * 2
    res = [taille - 7 - i * pas for i in range(n - 1)]
    return [6] + sorted(res)


def coder(texte):
    """Renvoie (matrice de booléens, matrice « motif fixe », version, masque)."""
    octets = list(texte.encode("utf-8"))
    for v in range(1, 10):
        donnees_max = _modules_bruts(v) // 8 - ECC_PAR_BLOC_H[v] * BLOCS_H[v]
        if 4 + 8 + 8 * len(octets) <= donnees_max * 8:
            break
    else:
        raise ValueError("lien trop long")
    bits = [0, 1, 0, 0] + [(len(octets) >> i) & 1 for i in range(7, -1, -1)]
    for o in octets:
        bits += [(o >> i) & 1 for i in range(7, -1, -1)]
    capacite = donnees_max * 8
    bits += [0] * min(4, capacite - len(bits))
    bits += [0] * (-len(bits) % 8)
    mots = [int("".join(map(str, bits[i:i + 8])), 2) for i in range(0, len(bits), 8)]
    for i in range(donnees_max - len(mots)):
        mots.append(0xEC if i % 2 == 0 else 0x11)

    # Blocs, correction, entrelacement
    nb = BLOCS_H[v]
    ecc = ECC_PAR_BLOC_H[v]
    bruts = _modules_bruts(v) // 8
    courts = nb - bruts % nb
    long_court = bruts // nb
    div = _diviseur(ecc)
    blocs = []
    k = 0
    for i in range(nb):
        d = mots[k:k + long_court - ecc + (0 if i < courts else 1)]
        k += len(d)
        e = _reste(d, div)
        if i < courts:
            d = d + [0]
        blocs.append(d + e)
    final = []
    for i in range(len(blocs[0])):
        for j, b in enumerate(blocs):
            if i != long_court - ecc or j >= courts:
                final.append(b[i])

    taille = v * 4 + 17
    m = [[False] * taille for _ in range(taille)]
    fixe = [[False] * taille for _ in range(taille)]

    def poser(x, y, noir):
        m[y][x] = noir
        fixe[y][x] = True

    for i in range(taille):  # lignes de cadence
        poser(6, i, i % 2 == 0)
        poser(i, 6, i % 2 == 0)
    for cx, cy in ((3, 3), (taille - 4, 3), (3, taille - 4)):  # yeux (et leur marge)
        for dy in range(-4, 5):
            for dx in range(-4, 5):
                x, y = cx + dx, cy + dy
                if 0 <= x < taille and 0 <= y < taille:
                    d = max(abs(dx), abs(dy))
                    poser(x, y, d not in (2, 4))
    pos = _alignements(v)
    for i, ax in enumerate(pos):
        for j, ay in enumerate(pos):
            if (i == 0 and j == 0) or (i == 0 and j == len(pos) - 1) or (i == len(pos) - 1 and j == 0):
                continue
            for dy in range(-2, 3):
                for dx in range(-2, 3):
                    poser(ax + dx, ay + dy, max(abs(dx), abs(dy)) != 1)

    def format_(masque):
        donnee = (2 << 3) | masque  # H = 2
        r = donnee
        for _ in range(10):
            r = (r << 1) ^ ((r >> 9) * 0x537)
        b = ((donnee << 10) | r) ^ 0x5412
        bit = lambda i: (b >> i) & 1 == 1
        for i in range(6):
            poser(8, i, bit(i))
        poser(8, 7, bit(6))
        poser(8, 8, bit(7))
        poser(7, 8, bit(8))
        for i in range(9, 15):
            poser(14 - i, 8, bit(i))
        for i in range(8):
            poser(taille - 1 - i, 8, bit(i))
        for i in range(8, 15):
            poser(8, taille - 15 + i, bit(i))
        poser(8, taille - 8, True)

    format_(0)  # réserve les cases du format
    if v >= 7:
        raise ValueError("version ≥ 7 non prévue")

    i = 0
    droite = taille - 1
    while droite >= 1:
        if droite == 6:
            droite = 5
        for vert in range(taille):
            for j in range(2):
                x = droite - j
                monte = ((droite + 1) & 2) == 0
                y = taille - 1 - vert if monte else vert
                if not fixe[y][x] and i < len(final) * 8:
                    m[y][x] = (final[i >> 3] >> (7 - (i & 7))) & 1 == 1
                    i += 1
        droite -= 2

    masques = [
        lambda x, y: (x + y) % 2 == 0,
        lambda x, y: y % 2 == 0,
        lambda x, y: x % 3 == 0,
        lambda x, y: (x + y) % 3 == 0,
        lambda x, y: (x // 3 + y // 2) % 2 == 0,
        lambda x, y: x * y % 2 + x * y % 3 == 0,
        lambda x, y: (x * y % 2 + x * y % 3) % 2 == 0,
        lambda x, y: ((x + y) % 2 + x * y % 3) % 2 == 0,
    ]
    base = [ligne[:] for ligne in m]
    meilleur = None
    for k_m, f in enumerate(masques):
        for y in range(taille):
            for x in range(taille):
                m[y][x] = base[y][x] ^ (not fixe[y][x] and f(x, y))
        format_(k_m)
        p = _penalite(m)
        if meilleur is None or p < meilleur[0]:
            meilleur = (p, k_m, [ligne[:] for ligne in m])
    return meilleur[2], fixe, v, meilleur[1]


def _penalite(m):
    n = len(m)
    p = 0
    lignes = m + [list(c) for c in zip(*m)]
    for l in lignes:
        suite = 1
        for i in range(1, n):
            if l[i] == l[i - 1]:
                suite += 1
            else:
                if suite >= 5:
                    p += suite - 2
                suite = 1
        if suite >= 5:
            p += suite - 2
        s = "0000" + "".join("1" if c else "0" for c in l) + "0000"
        p += 40 * (s.count("10111010000") + s.count("00001011101"))
    for y in range(n - 1):
        for x in range(n - 1):
            if m[y][x] == m[y][x + 1] == m[y + 1][x] == m[y + 1][x + 1]:
                p += 3
    noirs = sum(map(sum, m))
    p += 10 * (abs(noirs * 20 - n * n * 10) // (n * n))
    return p


# --- Le dessin (SVG) -------------------------------------------------------------------------

ENCRE = "#35251a"
ROUGE = "#a8321f"
PAPIER = "#f6eedb"
FILET = "#8a6b45"
MARGE = 5  # modules de marge (4 obligatoires + 1 pour le filet)


def svg_qr(m, fixe, logo_b64=None, rayon_logo=5.5, fond=True, filet=True):
    """Le QR en SVG : points d'encre, yeux rouges arrondis, logo rond au centre."""
    n = len(m)
    t = n + 2 * MARGE
    c = n / 2  # centre (en modules)
    morceaux = [f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {t} {t}" shape-rendering="geometricPrecision">']
    if fond:
        morceaux.append(f'<rect width="{t}" height="{t}" fill="{PAPIER}"/>')
    if filet:  # le double filet des plaques de parchemin du site
        morceaux.append(f'<rect x="0.9" y="0.9" width="{t - 1.8}" height="{t - 1.8}" fill="none" stroke="{FILET}" stroke-width="0.16"/>')
        morceaux.append(f'<rect x="1.35" y="1.35" width="{t - 2.7}" height="{t - 2.7}" fill="none" stroke="{FILET}" stroke-width="0.07"/>')
    morceaux.append(f'<g transform="translate({MARGE} {MARGE})">')

    yeux = [(0, 0), (n - 7, 0), (0, n - 7)]

    def dans_oeil(x, y):
        return any(ox <= x < ox + 7 and oy <= y < oy + 7 for ox, oy in yeux)

    pos = _alignements((n - 17) // 4)
    centres_align = [(ax, ay) for i, ax in enumerate(pos) for j, ay in enumerate(pos)
                     if not ((i == 0 and j == 0) or (i == 0 and j == len(pos) - 1) or (i == len(pos) - 1 and j == 0))]

    def dans_align(x, y):
        return any(abs(x - ax) <= 2 and abs(y - ay) <= 2 for ax, ay in centres_align)

    caches = 0
    points = []
    for y in range(n):
        for x in range(n):
            if dans_oeil(x, y) or dans_align(x, y):
                continue
            if logo_b64 and ((x + 0.5 - c) ** 2 + (y + 0.5 - c) ** 2) ** 0.5 < rayon_logo + 0.45:
                caches += m[y][x]
                continue
            if m[y][x]:
                points.append(f'<circle cx="{x + 0.5}" cy="{y + 0.5}" r="0.43"/>')
    morceaux.append(f'<g fill="{ENCRE}">' + "".join(points) + "</g>")

    # Les yeux : anneau rouge, cœur d'encre. Coins à peine arrondis : plus ronds, OpenCV
    # (qui place sa grille sur les coins des yeux) ne lisait plus le code.
    for ox, oy in yeux:
        morceaux.append(
            f'<path fill="{ROUGE}" fill-rule="evenodd" d="{_carre_arrondi(ox, oy, 7, 0.6)} {_carre_arrondi(ox + 1, oy + 1, 5, 0.35)}"/>')
        morceaux.append(f'<path fill="{ENCRE}" d="{_carre_arrondi(ox + 2, oy + 2, 3, 0.3)}"/>')
    for ax, ay in centres_align:
        morceaux.append(
            f'<path fill="{ENCRE}" fill-rule="evenodd" d="{_carre_arrondi(ax - 2, ay - 2, 5, 0.45)} {_carre_arrondi(ax - 1, ay - 1, 3, 0.25)}"/>')
        morceaux.append(f'<circle cx="{ax + 0.5}" cy="{ay + 0.5}" r="0.5" fill="{ENCRE}"/>')

    if logo_b64:  # le blason du centre, comme ceux des lieux sur la carte
        r = rayon_logo
        morceaux.append(f'<circle cx="{c}" cy="{c}" r="{r}" fill="{PAPIER}" stroke="{ROUGE}" stroke-width="0.42"/>')
        morceaux.append(f'<clipPath id="rond"><circle cx="{c}" cy="{c}" r="{r - 0.62}"/></clipPath>')
        morceaux.append(
            f'<image clip-path="url(#rond)" x="{c - r + 0.62}" y="{c - r + 0.62}" width="{2 * (r - 0.62)}" height="{2 * (r - 0.62)}" '
            f'preserveAspectRatio="xMidYMid slice" href="data:image/jpeg;base64,{logo_b64}" xlink:href="data:image/jpeg;base64,{logo_b64}"/>')
        morceaux.append(f'<circle cx="{c}" cy="{c}" r="{r - 0.62}" fill="none" stroke="{ENCRE}" stroke-width="0.09"/>')
    morceaux.append("</g></svg>")
    return "".join(morceaux), caches


def _carre_arrondi(x, y, cote, r):
    return (f"M{x + r} {y}H{x + cote - r}A{r} {r} 0 0 1 {x + cote} {y + r}V{y + cote - r}"
            f"A{r} {r} 0 0 1 {x + cote - r} {y + cote}H{x + r}A{r} {r} 0 0 1 {x} {y + cote - r}"
            f"V{y + r}A{r} {r} 0 0 1 {x + r} {y}Z")


def logo_base64(cote=600):
    from io import BytesIO
    from PIL import Image
    im = Image.open(RACINE / "outils" / "logo-source" / "logo-carre.jpg").convert("RGB")
    l, h = im.size
    s = min(l, h)
    im = im.crop(((l - s) // 2, (h - s) // 2, (l - s) // 2 + s, (h - s) // 2 + s)).resize((cote, cote), Image.LANCZOS)
    tampon = BytesIO()
    im.save(tampon, "JPEG", quality=90)
    return base64.b64encode(tampon.getvalue()).decode()


def relire(chemin, lien):
    """Relit l'image comme un téléphone : en grand, en petit, un peu floue. Renvoie les échecs."""
    import cv2
    import numpy as np
    dets = [cv2.QRCodeDetector(), cv2.QRCodeDetectorAruco()]
    img = cv2.imdecode(np.fromfile(str(chemin), np.uint8), cv2.IMREAD_COLOR)
    echecs = []
    for largeur in (1600, 900, 500, 320):
        f = largeur / img.shape[1]
        petit = cv2.resize(img, None, fx=f, fy=f, interpolation=cv2.INTER_AREA)
        for flou in (0, 3):
            essai = cv2.GaussianBlur(petit, (flou, flou), 0) if flou else petit
            lus = [d.detectAndDecode(essai)[0] for d in dets]
            if lien not in lus:
                echecs.append(f"{largeur}px flou {flou}: {lus!r}")
    return echecs


def dessiner(page, html, chemin, largeur, hauteur):
    page.set_viewport_size({"width": largeur, "height": hauteur})
    page.set_content(html, wait_until="networkidle")
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(300)
    page.screenshot(path=str(chemin), full_page=False)


# --- L'affiche (9:16) : la vraie carte en fond, le QR sur une plaque de parchemin ---------------

AFFICHE = {
    "en": {"sous": "Every place from my TikToks, in 3D", "appel": "Scan to open the 3D map"},
    "fr": {"sous": "Tous les lieux de mes TikToks, en 3D", "appel": "Scanne pour ouvrir la carte 3D"},
}
ICONES = {  # les mêmes que ICONES_RESEAUX (site/commun.js)
    "tiktok": '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M16.6 3c.4 2.1 1.8 3.6 4 3.9v3.2c-1.5 0-2.9-.4-4-1.2v6.3a6 6 0 1 1-6-6h.6v3.3a2.8 2.8 0 1 0 2.2 2.7V3Z"/></svg>',
    "youtube": '<svg viewBox="0 0 24 24"><rect x="2.5" y="5.2" width="19" height="13.6" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="M10 8.9v6.2l5.3-3.1Z"/></svg>',
    "instagram": '<svg viewBox="0 0 24 24"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.2" cy="6.8" r="1.25" fill="currentColor"/></svg>',
}
Y_NORD, Y_SUD = 262, 916  # où tombent le nord et le sud du Japon sur l'affiche (px)
POLICES = "https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;500;600&family=Zen+Antique&display=block"


def capturer_carte(nav, chemin):
    """La carte du site local (port 8123), vue de jour, nord en haut, sans boutons, le Japon en haut."""
    ctx = nav.new_context(viewport={"width": 1080, "height": 1920}, device_scale_factor=2, reduced_motion="reduce")
    ctx.add_init_script("localStorage.setItem('langue','en'); localStorage.removeItem('modeDev');")
    page = ctx.new_page()
    page.goto("http://localhost:8123/")
    page.wait_for_function("window.carte && document.getElementById('chargement').classList.contains('fini')", timeout=120000)
    page.wait_for_timeout(1500)
    if page.get_attribute(".jour-nuit", "aria-checked") == "true":  # de nuit au Japon : on montre le jour
        page.click(".jour-nuit")
    page.add_style_tag(content="body > *:not(#carte):not(#papier) { display: none !important; }"
                               ".maplibregl-ctrl-bottom-right, .maplibregl-ctrl-bottom-left { display: none !important; }")
    # reduced_motion : sans quoi la carte tourne toute seule au départ (plateau tournant)
    # le cadre maximal de la carte (maxBounds) bloque le centre sur un écran aussi haut
    page.evaluate("window.carte.setMaxBounds(null)")
    page.evaluate("window.carte.fitBounds([[129.6, 31.0],[145.8, 45.5]], {padding: {top: 60, bottom: 1060, left: 40, right: 40}, duration: 0, bearing: 0, pitch: 0})")
    page.wait_for_timeout(500)
    # fitBounds ne tient pas tout à fait cette grande marge : on recale le cap Sōya (nord) et le
    # cap Sata (sud de Kyūshū) entre la plaque du titre et celle du QR.
    page.evaluate("""() => {
      const c = window.carte, y = (p) => c.project(p).y;
      const nord = [141.94, 45.52], sud = [130.66, 30.99];
      c.setZoom(c.getZoom() + Math.log2(""" + str(Y_SUD - Y_NORD) + """ / (y(sud) - y(nord))));
      const m = c.project(c.getCenter());
      c.setCenter(c.unproject([m.x, m.y + y(nord) - """ + str(Y_NORD) + """]));
    }""")
    page.wait_for_timeout(1500)
    page.wait_for_function("window.carte.areTilesLoaded() && !window.carte.isMoving()", timeout=90000)
    page.wait_for_timeout(5000)
    print("cadrage : nord", page.evaluate("Math.round(window.carte.project([141.94, 45.52]).y)"),
          "sud", page.evaluate("Math.round(window.carte.project([130.66, 30.99]).y)"))
    page.screenshot(path=str(chemin))
    ctx.close()


def html_affiche(qr_svg, fond_b64, langue):
    t = AFFICHE[langue]
    qr = qr_svg.replace("<svg ", '<svg class="qr" ', 1)
    reseaux = "".join(f'<span class="icone">{ICONES[k]}</span>' for k in ("tiktok", "youtube", "instagram"))
    return f"""<!doctype html><html lang="{langue}"><head><meta charset="utf-8">
<link rel="stylesheet" href="{POLICES}">
<style>
:root {{ --papier: #efe4c8; --papier-clair: #f6eedb; --trait: #8a6b45; --encre: #35251a; --encre-douce: #5b432d; --rouge: #a8321f; }}
* {{ box-sizing: border-box; margin: 0; }}
body {{ width: 1080px; height: 1920px; overflow: hidden; position: relative; color: var(--encre);
  font-family: 'Noto Sans', system-ui, sans-serif;
  background: #8fbab2 url(data:image/jpeg;base64,{fond_b64}) center / cover no-repeat; }}
.plaque {{ position: absolute; background: var(--papier); border: 2px solid var(--trait); border-radius: 2px;
  box-shadow: 0 10px 34px rgba(44, 30, 18, 0.32), 0 2px 6px rgba(44, 30, 18, 0.25); }}
.plaque::before {{ content: ''; position: absolute; inset: 7px; border: 1px solid var(--trait); pointer-events: none; }}
.titre {{ left: 46px; top: 54px; padding: 26px 34px 24px 34px; display: flex; gap: 24px; align-items: center; }}
.titre h1 {{ font-family: 'Zen Antique', Georgia, serif; font-weight: 400; font-size: 58px; line-height: 1.08; }}
.titre p {{ font-size: 23px; font-weight: 500; color: var(--encre-douce); margin-top: 8px; }}
.sceau {{ flex: none; width: 74px; height: 74px; background: var(--rouge); color: var(--papier-clair); border-radius: 6px;
  font-family: 'Zen Antique', serif; font-size: 30px; line-height: 1.02; display: grid; place-items: center; text-align: center;
  box-shadow: inset 0 0 0 3px var(--rouge), inset 0 0 0 5px var(--papier-clair); padding-top: 2px; }}
.bas {{ left: 40px; right: 40px; bottom: 44px; height: 900px; display: flex; flex-direction: column; align-items: center;
  justify-content: space-between; padding: 34px 0 34px; }}
.appel {{ font-family: 'Zen Antique', Georgia, serif; font-size: 46px; line-height: 1.1; }}
.qr {{ width: 650px; height: 650px; display: block; }}
.ruban {{ background: var(--rouge); color: var(--papier-clair); font-weight: 600; font-size: 33px; letter-spacing: 0.01em;
  padding: 10px 56px 12px; clip-path: polygon(0 0, 100% 0, calc(100% - 22px) 50%, 100% 100%, 0 100%, 22px 50%); }}
.reseaux {{ display: flex; align-items: center; gap: 14px; font-size: 26px; font-weight: 500; color: var(--encre-douce); }}
.icone {{ width: 34px; height: 34px; display: inline-block; }}
.icone svg {{ width: 100%; height: 100%; display: block; }}
.compte {{ margin-left: 6px; }}
.sources {{ position: absolute; right: 50px; bottom: 958px; font-size: 15px; color: var(--encre-douce);
  text-shadow: 0 0 3px var(--papier-clair), 0 0 6px var(--papier-clair); }}
</style></head><body>
<div class="plaque titre"><div><h1>Random Japan Place</h1><p>{t['sous']}</p></div><div class="sceau">日<br>本</div></div>
<p class="sources">© OpenStreetMap · © Mapterhorn · Natural Earth</p>
<div class="plaque bas">
  <p class="appel">{t['appel']}</p>
  {qr}
  <p class="ruban">map.randomjapanplace.com</p>
  <p class="reseaux">{reseaux}<span class="compte">@random_japan_place</span></p>
</div>
</body></html>"""


if __name__ == "__main__":
    from io import BytesIO
    from PIL import Image
    from playwright.sync_api import sync_playwright

    CARTE = "https://map.randomjapanplace.com/"
    lien = sys.argv[1] if len(sys.argv) > 1 else CARTE
    nom = sys.argv[2] if len(sys.argv) > 2 else "qr-carte"
    sortie = RACINE / "videos" / "carte" / "qr-code"
    sortie.mkdir(parents=True, exist_ok=True)

    m, fixe, v, masque = coder(lien)
    logo = logo_base64()
    svg, caches = svg_qr(m, fixe, logo)
    print("version", v, "masque", masque, "taille", len(m), "modules noirs sous le logo", caches)
    (sortie / f"{nom}.svg").write_text(svg, encoding="utf-8")
    images = [sortie / f"{nom}.png"]

    ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
    with sync_playwright() as p:
        nav = p.chromium.launch(channel="msedge", headless=True, args=ARGS)
        page = nav.new_page(device_scale_factor=1)
        page_html = f'<!doctype html><html><body style="margin:0">{svg.replace("<svg ", "<svg width=\"2048\" height=\"2048\" ", 1)}</body></html>'
        dessiner(page, page_html, sortie / f"{nom}.png", 2048, 2048)
        page.close()

        fond = sortie / "fond-carte.png"
        try:
            if lien != CARTE:  # l'affiche parle de la carte et porte son adresse
                raise RuntimeError("l'affiche est celle du lien de la carte")
            capturer_carte(nav, fond)
        except Exception as e:  # pas de serveur local : seulement le QR
            print("pas d'affiche (lien de la carte et serveur local sur 8123) :", str(e).splitlines()[0])
        else:
            tampon = BytesIO()
            Image.open(fond).convert("RGB").save(tampon, "JPEG", quality=92)
            fond_b64 = base64.b64encode(tampon.getvalue()).decode()
            svg_plaque, _ = svg_qr(m, fixe, logo, fond=False, filet=False)
            page = nav.new_page(device_scale_factor=2)
            for langue in AFFICHE:
                f = sortie / f"{nom}-affiche-{langue}.png"
                dessiner(page, html_affiche(svg_plaque, fond_b64, langue), f, 1080, 1920)
                images.append(f)
            fond.unlink()
        nav.close()

    for f in images:
        e = relire(f, lien)
        print(f.name, "lu partout" if not e else f"ÉCHECS {e}")
