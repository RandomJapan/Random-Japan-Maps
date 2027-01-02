"""Une planche d'images d'une vidéo finie, pour la relire : python planche_video.py VIDEO SORTIE.jpg COLONNES LARGEUR t1 t2 … (secondes), ou a:b:pas."""
import sys
import cv2
import numpy as np
v, sortie, col, larg = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); T = []
for x in sys.argv[5:]:
    if ':' in x: a, b, p = map(float, x.split(':')); T += list(np.arange(a, b, p))
    else: T.append(float(x))
c = cv2.VideoCapture(v); L = []
for t in T:
    c.set(cv2.CAP_PROP_POS_FRAMES, round(t * 60)); ok, i = c.read()
    if not ok: continue
    i = cv2.resize(i, (larg, round(larg * i.shape[0] / i.shape[1])), interpolation=cv2.INTER_AREA); cv2.putText(i, f'{t:.2f}', (6, i.shape[0] - 8), 0, 0.5, (0, 0, 0), 4); cv2.putText(i, f'{t:.2f}', (6, i.shape[0] - 8), 0, 0.5, (0, 255, 255), 1); L.append(i)
while len(L) % col: L.append(L[0] * 0)
cv2.imwrite(sortie, np.vstack([np.hstack(L[i:i + col]) for i in range(0, len(L), col)]), [1, 88])
