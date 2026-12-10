"""Coupe une voix off en morceaux (une phrase par plan), aux instants donnés, chacun affiné au creux du son le plus proche.

    python outils/video/decouper_voix.py VOIX.wav SORTIE_PREFIXE 3.31 5.69 7.18 ...

Les instants viennent de la transcription mot à mot de la voix (D:/Business/Modeles-IA/transcrire.py VOIX.wav --json …) :
on coupe dans le silence entre le dernier mot d'une phrase et le premier de la suivante. Chaque instant est déplacé au creux
du son (énergie la plus basse sur 10 ms) à ±0,1 s, pour ne pas couper une consonne quand le silence est très court. Chaque
morceau reçoit un fondu de 8 ms aux deux bouts. Écrit SORTIE_PREFIXE-1.wav, -2.wav… et affiche, pour chacun, sa durée et
l'instant de son premier son (au-dessus de −40 dB) depuis le début du morceau.
"""
import sys
from pathlib import Path

import numpy as np
import soundfile as sf


def creux(x, sr, t, autour=0.1, pas=0.01):
    n = int(pas * sr)
    meilleur, tm = None, t
    for c in np.arange(t - autour, t + autour + 1e-9, pas / 2):
        a = int(c * sr - n / 2)
        if a < 0 or a + n > len(x):
            continue
        e = float(np.sqrt(np.mean(x[a:a + n] ** 2)))
        if meilleur is None or e < meilleur:
            meilleur, tm = e, c
    return tm


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    voix, prefixe, *instants = sys.argv[1:]
    x, sr = sf.read(voix, always_2d=True)
    mono = x.mean(axis=1)
    # « =7.18 » : cet instant tel quel (le creux le plus bas peut tomber dans un mot : le silence d'un « t » avant le « s » de
    # « seats », deux mots liés comme « there, so ») ; à vérifier en transcrivant chaque morceau
    bornes = [0.0] + [float(t[1:]) if t.startswith('=') else creux(mono, sr, float(t)) for t in instants] + [len(mono) / sr]
    fondu = int(0.008 * sr)
    for i, (a, b) in enumerate(zip(bornes, bornes[1:]), 1):
        m = x[int(a * sr):int(b * sr)].copy()
        rampe = np.linspace(0, 1, fondu)[:, None]
        m[:fondu] *= rampe
        m[-fondu:] *= rampe[::-1]
        f = Path(f'{prefixe}-{i}.wav')
        sf.write(f, m, sr)
        env = np.abs(m.mean(axis=1))
        debut = int(np.argmax(env > 10 ** (-40 / 20))) / sr
        print(f'{f.name} : {a:.3f} → {b:.3f} s ({b - a:.2f} s), premier son à +{debut:.2f} s')


if __name__ == '__main__':
    main()
