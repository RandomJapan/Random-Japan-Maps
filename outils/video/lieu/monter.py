"""Monte la vidéo TikTok d'un lieu à partir de plans trouvés en ligne (2026-12-30, premier essai : les singes de Jigokudani).

    python outils/video/lieu/monter.py videos/carte/<Lieu>/plan.json [unir] [plans] [nom] [montage] [verif]     # sans étape : toutes

Le déroulé (celui des vidéos de lieux du propriétaire) : le plongeon satellite de l'Outil Prépa TikTok (hook/survol.py, fait avant,
dans pieces/hook.mp4), une coupe nette sur le plus beau plan, les autres plans avec le nom en haut, l'écran de fin sur la carte.
Règles du propriétaire (30/12/2026) : jamais un plan de plus de 3 s (l'outil refuse), le plongeon en premier, une musique de son
dossier (lue seulement), pas de crédit à l'image (il va dans la description).

plan.json (dans le dossier du lieu, hors de git), chemins relatifs à ce dossier, ~ permis :
  {"nom", "nom_jp", "prefecture", "lat", "lng",
   "hook": "pieces/hook.mp4",
   "musique": {"fichier", "depart": instant (s) de la musique où tombe la première coupe, "bpm", "intro_db": gain pendant le plongeon,
               "lufs": -20},
   "fin": 2.0,                      # l'écran de fin (s)
   "date", "categorie",             # l'écran de fin : la saison de la carte, l'épingle (fabriquer.py, demandes)
   "nom_taille": 0.6, "nom_y": -58, # la taille et la place que le propriétaire donne au nom (mesurées sur ses vidéos : 60 %, le haut
                                    # du bloc à 100 points du bord) ; ce sont les valeurs par défaut
   "hook_unir": [22, 64],           # facultatif : voir unir() ; "hook" est alors pieces/hook-uni.mp4
   "hook_vers": [36, -11, 13],      # facultatif : la couleur de forêt voulue (Lab), quand celle de l'arrivée n'est pas naturelle
   "plans": [{"nom", "source", "t": début dans la source (s), "temps": durée en temps de la musique,
              "x": centre du cadre (0 à 1) ou [[seconde du plan, x], …] pour suivre un sujet, "zoom": [début, fin] (1 = toute la hauteur),
              "y": 0.5, "gamma": 1, "sat": 1.06, "contraste": 1.05, "blancs": [r, v, b]}, …]}

Une deuxième musique sur les mêmes plans : un autre fichier, {"base": "plan.json", "suffixe": " (musique 2)", "pieces": "pieces-2",
"musique": {…}, "temps": [un nombre par plan]} ; le nom et l'écran de fin restent ceux de la première.

Une source à 24 images/s est jouée image pour image à 30 (1,25 fois plus vite) : aucune image doublée, donc aucune saccade, et
des gestes un peu plus vifs ; une source à 50, une image sur deux, donc 1,2 fois plus vite. Une source à 30 ou 60 images/s garde sa vitesse. Une source 4K en paysage recadrée en 9:16 garde
1215 × 2160 points : plus que les 1080 × 1920 de la sortie.
Les bruitages (une piste de /real-sfx, pieces/sfx.wav) sont ajoutés s'ils existent, aussi dans la version sans musique.
"""
import concurrent.futures
import json
import re
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

RACINE = Path(__file__).resolve().parents[3]
L, H, FPS, MAX = 1080, 1920, 30, 3.0
VIDEO = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
         '-color_range', 'tv']


def ff(*a, **k):
    return subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', *map(str, a)], check=True, **k)


def sonde(p):
    s = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                                   'stream=width,height,r_frame_rate,color_transfer:format=duration', '-of', 'json', str(p)],
                                  capture_output=True, text=True, check=True).stdout)
    v = s['streams'][0]
    n, d = map(int, v['r_frame_rate'].split('/'))
    return v['width'], v['height'], n / d, v.get('color_transfer', '')


def grille(p):
    """[(plan, première image, nombre d'images)], puis la première image de l'écran de fin et le total."""
    hook = nb_images(p['_d'] / p['hook'])
    temps, b, L_ = 60 / p['musique']['bpm'] * FPS, 0, []
    for x in p['plans']:
        a, z = round(hook + b * temps), round(hook + (b + x['temps']) * temps)
        if (z - a) / FPS > MAX:
            sys.exit(f"« {x['nom']} » dure {(z - a) / FPS:.2f} s : le propriétaire veut un autre plan avant 3 s")
        L_.append((x, a, z - a))
        b += x['temps']
    fin = round(hook + b * temps)
    return hook, L_, fin, fin + round(p.get('fin', 2.0) * FPS)


def nb_images(f):
    return int(subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries',
                               'stream=nb_read_packets', '-of', 'csv=p=0', str(f)], capture_output=True, text=True, check=True)
               .stdout.strip().strip(','))


def doux(u):
    return u * u * (3 - 2 * u)


def suivre(x, s):
    if not isinstance(x, list):
        return x
    for (a, u), (b, v) in zip(x, x[1:]):
        if s <= b:
            return u + (v - u) * doux(max(0, min(1, (s - a) / (b - a))))
    return x[-1][1]


def table(plan):
    """La couleur : une table par canal (blancs, gamma, contraste en S léger) ; la saturation se fait à part."""
    u = np.arange(256) / 255
    c, g = plan.get('contraste', 1.05), plan.get('gamma', 1)
    s = np.clip(u, 0, 1) ** (1 / g)
    s = s + (c - 1) * 2 * (s - .5) * (1 - np.abs(2 * s - 1)) * 1.6
    return [np.clip(s * k * 255 + .5, 0, 255).astype(np.uint8) for k in plan.get('blancs', [1, 1, 1])]


def tourner(p, i, plan, n):
    src = p['_d'] / plan['source']
    w, h, fps, trc = sonde(src)
    vf = [] if 23 < fps < 26 or abs(fps - FPS) < .1 else ['framestep=2'] if 47 < fps < 51 else [f'fps={FPS}']
    if trc == 'arib-std-b67':
        sys.exit(f"{src.name} est en HDR (HLG) : convertis-la d'abord en BT.709")
    vf.append('scale=in_color_matrix=bt709:out_color_matrix=bt709,format=rgb24')
    lire = subprocess.Popen(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-ss', str(plan['t']), '-i', str(src), '-frames:v', str(n),
                             '-an', '-vf', ','.join(vf), '-f', 'rawvideo', '-'], stdout=subprocess.PIPE)
    sortie = p['_p'] / f'plan{i + 1:02d}.mp4'
    ecrire = subprocess.Popen(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s',
                               f'{L}x{H}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', *VIDEO,
                               '-crf', '12', '-preset', 'fast', str(sortie)], stdin=subprocess.PIPE)
    lut, sat, (z0, z1) = table(plan), plan.get('sat', 1.06), plan.get('zoom', [1.0, 1.04])
    vus = 0
    for k in range(n):
        b = lire.stdout.read(w * h * 3)
        if len(b) < w * h * 3:
            break
        im, u = np.frombuffer(b, np.uint8).reshape(h, w, 3), k / max(1, n - 1)
        e = H / h * (z0 + (z1 - z0) * u)  # l'échelle : 1 = toute la hauteur de la source
        x = suivre(plan['x'], k / FPS) * w
        dx, dy = L / 2 - x * e, H * plan.get('y', .5) - h * plan.get('y', .5) * e
        dx = min(0, max(L - w * e, dx))
        r = cv2.warpAffine(im, np.float32([[e, 0, dx], [0, e, dy]]), (L, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        r = cv2.merge([cv2.LUT(c, t) for c, t in zip(cv2.split(r), lut)])
        if sat != 1:
            g = cv2.cvtColor(cv2.cvtColor(r, cv2.COLOR_RGB2GRAY), cv2.COLOR_GRAY2RGB)
            r = cv2.addWeighted(r, sat, g, 1 - sat, 0)
        ecrire.stdin.write(r.tobytes())
        vus += 1
    lire.stdout.close(); lire.wait(); ecrire.stdin.close(); ecrire.wait()
    if vus != n:
        sys.exit(f"« {plan['nom']} » : {vus} images au lieu de {n}")
    return f"  {i + 1:02d} {plan['nom']} : {n / FPS:.2f} s"


def unir(p):
    """Le plongeon aux couleurs unies : les photos aériennes d'une région n'ont pas été prises le même jour, et certains lieux
    traversent des carrés jaunes, bruns ou violets (Jigokudani). Entre les images hook_unir[0] et [1], la couleur est rapprochée de
    celle de la forêt d'arrivée et les grandes taches de lumière sont aplanies ; la mer, les villes et les routes restent.
    Quand la photo d'arrivée elle-même tire au bleu (Shirakawa-gō), hook_vers donne la couleur de forêt voulue : les carrés vont vers
    elle, puis toute l'arrivée est décalée d'autant, les ombres surtout (c'est là qu'est le voile bleu), jusqu'à la dernière image."""
    src, sortie, (d0, d1) = p['_d'] / 'pieces/hook.mp4', p['_d'] / 'pieces/hook-uni.mp4', p['hook_unir']
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(src), '-vf', 'scale=in_color_matrix=bt709', '-f', 'rawvideo', '-pix_fmt',
                        'rgb24', '-'], capture_output=True, check=True).stdout
    V = np.frombuffer(b, np.uint8).reshape(-1, H, L, 3)
    s = lambda x, a, z: doux(np.clip((x - a) / (z - a), 0, 1))  # noqa: E731
    lab = lambda im: cv2.cvtColor((im / 255.).astype(np.float32), cv2.COLOR_RGB2LAB)  # noqa: E731
    ref = np.concatenate([lab(V[k]).reshape(-1, 3)[::7] for k in range(d1 - 8, d1 + 2, 3)])
    cl, ca, cb = foret = np.median(ref[(ref[:, 0] > 18) & (ref[:, 0] < 60)], axis=0)
    vers = p.get('hook_vers')
    if vers:
        cl, ca, cb = vers
    ecrire = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{L}x{H}', '-r', str(FPS), '-i',
                               '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', *VIDEO, '-crf', '12', '-preset', 'fast',
                               str(sortie)], stdin=subprocess.PIPE)
    for k, im in enumerate(V):
        w = float(s(k, d0, d0 + 6) * (1 - s(k, d1 - 10, d1)))
        if vers and k > d1 - 10:  # l'arrivée : le même décalage partout, donc les prés, les toits et la rivière gardent leurs écarts
            l, a, b = cv2.split(lab(im))
            c = float(s(k, d1 - 10, d1)) * (1 - .6 * s(l, 45, 78))
            im = np.clip(cv2.cvtColor(cv2.merge([l + (cl - foret[0]) * .5 * c, a + (ca - foret[1]) * c, b + (cb - foret[2]) * c])
                                      .astype(np.float32), cv2.COLOR_LAB2RGB), 0, 1) * 255
        if w > 0:
            l, a, b = cv2.split(lab(im))
            mer = cv2.GaussianBlur(((b < -18) & (l > 25) & (l < 62)).astype(np.float32), (0, 0), 6) if k < d0 + 10 else 0
            g = cv2.GaussianBlur(cv2.resize(l, (L // 8, H // 8), interpolation=cv2.INTER_AREA), (0, 0), 7 if vers else 14)
            g = cv2.resize(g, (L, H), interpolation=cv2.INTER_LINEAR)
            m = w * (1 - np.clip(mer * 1.6, 0, 1))
            c = .8 * m * (1 - .75 * s(l, 58, 78))  # les villes, les routes et les rochers gardent presque leur couleur
            a, b, l = a + (ca - a) * c, b + (cb - b) * c, l + ((g.mean() + cl) / 2 - g) * (.85 if vers else .6) * m
            im = (np.clip(cv2.cvtColor(cv2.merge([l, a, b]).astype(np.float32), cv2.COLOR_LAB2RGB), 0, 1) * 255 + .5).astype(np.uint8)
        ecrire.stdin.write((im + .5 * (im.dtype != np.uint8)).astype(np.uint8).tobytes())
    ecrire.stdin.close()
    ecrire.wait()
    print('le plongeon aux couleurs unies →', sortie)


def plans(p, seulement=()):
    _, G, _, _ = grille(p)
    with concurrent.futures.ThreadPoolExecutor(4) as e:
        for r in e.map(lambda a: tourner(p, a[0], a[1][0], a[1][2]),
                       [(i, g) for i, g in enumerate(G) if not seulement or str(i + 1) in seulement]):
            print(r, flush=True)


def nom(p):
    d = p['_d']
    demande = [{'plan': str(d / 'pieces/plan01.mp4'), 'debut': 0, 'nom': p['nom'], 'nom_jp': p.get('nom_jp', ''),
                'prefecture': p['prefecture'], 'lat': p['lat'], 'lng': p['lng'], 'sortie': str(d / 'pieces'), 'captcha': False,
                **{c: p[c] for c in ('date', 'categorie') if p.get(c)}}]
    (d / 'pieces/_atelier').mkdir(parents=True, exist_ok=True)
    f = d / 'pieces/_atelier/demande.json'
    f.write_text(json.dumps(demande, ensure_ascii=False), encoding='utf-8')
    subprocess.run([sys.executable, '-X', 'utf8', str(RACINE / 'outils/video/captcha/fabriquer.py'), '--refaire', '--lieux', str(f),
                    '--atelier', str(d / 'pieces/_atelier')], check=True)


def montage(p):
    d, m = p['_d'], p['musique']
    hook, G, fin, total = grille(p)
    trouver = lambda motif: next(f for f in (d / 'pieces').rglob(motif) if '_atelier' not in f.parts)  # noqa: E731
    fichiers = [d / p['hook'], *[p['_p'] / f'plan{i + 1:02d}.mp4' for i in range(len(G))], trouver('*- fin.mp4')]
    entrees = [y for f in fichiers for y in ('-i', f)]
    n = len(fichiers)
    entrees += ['-i', trouver('*- nom (transparent).mov'), '-loop', '1', '-framerate', FPS, '-i', trouver('*- nom (transparent).png')]
    duree_mov = nb_images(trouver('*- nom (transparent).mov'))
    fc = ';'.join(f'[{i}:v]fps={FPS},scale={L}:{H},setsar=1,format=yuv420p,setpts=PTS-STARTPTS[v{i}]' for i in range(n))
    fc += ';' + ''.join(f'[v{i}]' for i in range(n)) + f'concat=n={n}:v=1:a=0[base]'
    a, z = hook / FPS, fin / FPS
    k = p.get('nom_taille', .6)
    petit = f',scale={round(L * k / 2) * 2}:-2:flags=lanczos' if k != 1 else ''
    place = f"(W-w)/2:{p.get('nom_y', -58)}"
    fc += (f';[{n}:v]setpts=PTS-STARTPTS+{a}/TB{petit}[nm];[base][nm]overlay={place}:eof_action=pass[b1]'
           f";[{n + 1}:v]null{petit}[np];[b1][np]overlay={place}:enable='gte(t,{a + duree_mov / FPS - .001:.4f})*lt(t,{z - .001:.4f})':shortest=1,"
           f'trim=end_frame={total},format=yuv420p[v]')
    muet = p['_p'] / '_atelier/image.mp4'
    ff(*entrees, '-filter_complex', fc, '-map', '[v]', *VIDEO, '-crf', '15', '-preset', 'medium', '-r', FPS, muet)
    # la musique : son départ tombe sur la première coupe ; elle est remontée pendant le plongeon, où elle est presque muette
    T, son = total / FPS, p['_p'] / '_atelier/musique.wav'
    zik = str(Path(m['fichier']).expanduser())
    base = (f"volume='if(lt(t,{a - .06:.3f}),{10 ** (m.get('intro_db', 0) / 20):.4f},1)':eval=frame,"
            f'afade=t=in:d=0.15,afade=t=out:st={T - 1.1:.3f}:d=1.1')
    coupe = ['-ss', f"{m['depart'] - a:.3f}", '-t', f'{T:.3f}', '-i', zik, '-vn']
    mes = subprocess.run(['ffmpeg', '-hide_banner', *coupe, '-af', base + ',ebur128', '-f', 'null', '-'], capture_output=True, text=True,
                         encoding='utf-8').stderr
    gain = m.get('lufs', -20) - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', mes)[-1])
    ff(*coupe, '-af', f'{base},volume={gain:.2f}dB', '-ar', 48000, '-ac', 2, son)
    sfx = d / 'pieces/sfx.wav'
    versions = [(p.get('suffixe', ''), [son] + [sfx] * sfx.exists())]
    if not p.get('suffixe'):
        versions.append((' (sans musique)', [sfx] * sfx.exists()))
    for suffixe, pistes in versions:
        e = [y for f in pistes for y in ('-i', f)] or ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo']
        k = max(1, len(pistes))
        ff('-i', muet, *e, '-filter_complex', ''.join(f'[{i + 1}:a]' for i in range(k)) +
           f'amix=inputs={k}:normalize=0,apad,atrim=end={T:.4f},alimiter=limit=.89:level=0[a]', '-map', '0:v', '-map', '[a]', '-c:v', 'copy',
           '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', d / f"{p['nom']}{suffixe}.mp4")
    print(f"{len(G)} plans + le plongeon + la fin : {T:.2f} s, musique {gain:+.1f} dB")


def verif(p):
    hook, G, fin, total = grille(p)
    f = p['_d'] / f"{p['nom']}{p.get('suffixe', '')}.mp4"
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(f), '-vf',
                        'blackdetect=d=0.03:pix_th=0.06,freezedetect=n=0.0005:d=0.2', '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True, encoding='utf-8').stderr
    print('images', nb_images(f), 'attendues', total, '| plan le plus long', max(n for _, _, n in G) / FPS, 's | écran de fin à', fin / FPS)
    print('noires / figées :', re.findall(r'(black_start:\S+|freeze_start: \S+)', r) or 'aucune')
    print('son :', re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1], 'LUFS, crête', re.findall(r'Peak:\s+(-?[\d.]+)', r)[-1], 'dB')
    im = [hook - 1] + [y for _, a, n in G for y in (a, a + n - 1)] + [fin, total - 1]
    dossier = p['_p'] / '_atelier'
    ff('-i', f, '-vf', "select='" + '+'.join(f'eq(n,{k})' for k in im) + f"',scale=216:-2,tile=11x{-(-len(im) // 11)}", '-frames:v', 1,
       '-fps_mode', 'passthrough', dossier / 'raccords.jpg')
    print('→', dossier / 'raccords.jpg')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    fiche = Path(sys.argv[1]).resolve()
    P = json.loads(fiche.read_text(encoding='utf-8'))
    if P.get('base'):
        P = {**json.loads((fiche.parent / P['base']).read_text(encoding='utf-8')), **P}
        P['plans'] = [{**x, 'temps': n} for x, n in zip(P['plans'], P['temps'], strict=True)]
    P['_d'] = fiche.parent
    P['_p'] = P['_d'] / P.get('pieces', 'pieces')
    (P['_p'] / '_atelier').mkdir(parents=True, exist_ok=True)
    etapes = [a for a in sys.argv[2:] if not a.isdigit()] or ['plans', 'nom', 'montage', 'verif']
    if P.get('hook_unir') and len(sys.argv) == 2:
        etapes.insert(0, 'unir')
    for e in etapes:
        plans(P, [a for a in sys.argv[2:] if a.isdigit()]) if e == 'plans' else {'unir': unir, 'nom': nom, 'montage': montage, 'verif': verif}[e](P)
