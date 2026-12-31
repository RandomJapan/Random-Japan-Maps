"""L'image de « Imagine one night train across Japan » (plan-travelings.md) : le wagon filmé (videos/balade/wagon : la vitre noire, et la même image à la
vitre grise, « -b ») devant les neuf paysages (videos/balade/train). On s'approche de la fenêtre, on y reste toute la nuit, on recule à l'aube.
Entre deux arrêts, un tunnel : son mur traverse la vitre de droite à gauche, comme le paysage ; le lieu suivant ne se voit donc jamais avant.
    python outils/video/balade/train_fond.py [image …]     # des images d'essai : videos/balade/train/essai.jpg"""
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np

S = Path(__file__).resolve().parents[3] / 'videos/balade'
M = 2.4
# le paysage, et de combien on le remonte (pixels d'un écran de 1 920) pour que son sujet soit au-dessus des deux têtes
ARRETS = [(0, '01-iiyama', 330), (2, '02-gokayama', 300), (3, '03-kinkakuji', 190), (4, '04-himeji', 70), (5, '05-tottori', 190), (6, '06-itsukushima', 110), (7, '07-dogo', 440), (8, '08-beppu', 440), (9, '09-udo', 170)]
VITRE = (130, 900)  # ses bords, à l'écran, avant le zoom
VX, VY = 515, 750   # son milieu
NUIT = [(0, (1, 1, 1)), (2, (.95, .93, .92)), (3, (.94, .9, .88)), (4, (.92, .86, .83)), (8, (.93, .87, .85)), (9, (1.0, 1.02, 1.05)), (13, (1.0, 1.03, 1.06))]  # la lumière du wagon (b, v, r)
doux = lambda u: (lambda x: x * x * (3 - 2 * x))(np.clip(u, 0, 1))


def camera(t):
    """Le zoom, et où se trouve le milieu de la vitre à l'écran."""
    z = 1 + 0.29 * doux((t - 1.0) / 3.4) + 0.03 * np.clip((t - 4.4) / 19, 0, 1) - 0.17 * doux((t - 24.0) / 1.5)
    u = np.clip((z - 1) / 0.29, 0, 1.05)
    # le wagon se balance, et saute un peu aux joints des rails (deux fois par mesure)
    j = (t - 0.3) % (M / 2); choc = 2.6 * np.exp(-j / 0.05) * np.sin(j * 60) + 2.0 * (j > .15) * np.exp(-(j - .15) / 0.05) * np.sin((j - .15) * 60)
    return z, VX + 25 * u + 2.0 * np.sin(2 * np.pi * t / 2.4), VY + 95 * u + 1.2 * np.sin(2 * np.pi * t / 1.2 + 1) + choc


def tunnel(t):
    """[bord gauche, bord droit] du noir, dans la vitre (0 : son bord gauche, 1 : le droit), et depuis quand on y est ; None dehors."""
    for k in [*range(2, 10), 13]:
        T = k * M
        if T - 0.31 <= t < T + 0.15: return 1.1 - 1.3 * (t - T + 0.31) / 0.17, 1.1 - 1.3 * (t - T + 0.02) / 0.17, t - T
    return None


def image(f):
    t = f / 60; z, cx, cy = camera(t); W = S / 'wagon/images/wagon'
    A, B = cv2.imread(str(W / f'{f:05d}.jpg')), cv2.imread(str(W / f'{f:05d}-b.jpg')); q = A.shape[1] / 1080
    P = np.float32([[z / q, 0, cx - z * VX], [0, z / q, cy - z * VY]])
    A, B = (cv2.warpAffine(x, P, (1080, 1920), flags=cv2.INTER_AREA if z < 1.4 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32) for x in (A, B))
    m = np.clip(((B - A).max(2) - 8) / 64, 0, 1)[:, :, None]
    A = np.minimum(A, (1 - m) * 300)  # (sans la lueur que le jeu met autour des couleurs claires : sur le noir du tunnel, elle faisait un halo)
    # le paysage : loin derrière, il grandit moins que le wagon
    k, nom, dy = [a for a in ARRETS if t >= a[0] * M - 0.09][-1]
    L = cv2.imread(str(S / f'train/images/{nom}/{f:05d}.jpg')); e = 1 + 0.5 * (z - 1); q = L.shape[1] / 1080
    L = cv2.warpAffine(L, np.float32([[e / q, 0, 540 - e * 540], [0, e / q, cy - VY + 620 - e * (620 + dy)]]), (1080, 1920), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    n = tunnel(t)
    if n:
        g, d, dt = n; x0, l = cx + z * (VITRE[0] - VX), z * (VITRE[1] - VITRE[0]); x = np.arange(1080, dtype=np.float32); G, D = x0 + g * l, x0 + d * l
        noir = np.clip((x - G) / 60, 0, 1) * np.clip((D - x) / 60, 0, 1)
        mur = np.zeros((1920, 1080, 3), np.float32); mur[:] = (26, 24, 28)
        # l'entrée et la sortie : un montant de pierre ; à l'intérieur, les lampes qui filent
        pierre = np.clip(1 - np.abs(x - G - 75) / 70, 0, 1) + np.clip(1 - np.abs(D - 75 - x) / 70, 0, 1); mur += pierre[None, :, None] * np.float32([62, 74, 84])
        y = np.arange(1920, dtype=np.float32); h = cy - z * 215
        for j in range(4):
            c = G + (0.42 + 0.52 * j) * l; mur += (np.clip(1.3 - np.abs(x - c) / 95, 0, 1)[None, :] * np.clip(9 - np.abs(y - h), 0, 1)[:, None])[:, :, None] * np.float32([110, 190, 235])
        L = L * (1 - noir[None, :, None]) + mur * noir[None, :, None]
    c = np.float32([np.interp(t, [a[0] * M for a in NUIT], [a[1][i] for a in NUIT]) for i in range(3)])
    return np.clip(A * c + m * L, 0, 255).astype(np.uint8)


def assembler(sortie, duree):
    cv2.setNumThreads(1); n = round(duree * 60)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '1080x1920', '-r', '60', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast', '-crf', '8', '-r', '60',
                          '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', str(sortie)], stdin=subprocess.PIPE)
    with ThreadPoolExecutor(10) as ex:
        for i in range(0, n, 60):
            for x in ex.map(image, range(i, min(n, i + 60))): p.stdin.write(x.tobytes())
    p.stdin.close(); assert p.wait() == 0; print('→', sortie)


if __name__ == '__main__':
    F = [int(x) for x in sys.argv[1:]] or [0, 180, 278, 290, 380, 430]
    cv2.imwrite(str(S / 'train/essai.jpg'), np.hstack([cv2.resize(image(f), (360, 640), interpolation=cv2.INTER_AREA) for f in F]), [1, 90])
