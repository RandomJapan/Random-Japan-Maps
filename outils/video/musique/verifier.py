"""Vérifie le thème « ancien Japon » sans l'écouter (à lancer après
ancien_japon.py, qui écrit le mix et les pistes séparées) :

1. la sonie de chaque instrument dans chaque partie (la mélodie doit passer
   4 à 6 dB au-dessus de l'arpège du koto) ;
2. le spectre du mix par partie, et le mono (les côtés bien sous le centre :
   un téléphone joue souvent en mono) ;
3. chaque note de mélodie contre l'accord du moment (demi-ton, triton) ;
4. la justesse de chaque instrument : une note seule rendue, sa fréquence
   mesurée par FFT sur la partie tenue (à moins de 2 cents).

    python outils/video/musique/verifier.py
"""
import math
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import lfilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ancien_japon as aj  # noqa: E402
from pytheory import Score, Tone  # noqa: E402

D = aj.SORTIE
SR = aj.TAUX
SECTIONS = [("intro", 0, aj.DEBUT_A1), ("A", aj.DEBUT_A1, aj.DEBUT_B),
            ("B", aj.DEBUT_B, aj.DEBUT_A2), ("A'", aj.DEBUT_A2, aj.DEBUT_FIN),
            ("fin", aj.DEBUT_FIN, aj.MESURES)]
NOMS = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]


def mes(m):
    return int(m * 4 * 60 / aj.BPM * SR)


def kpond(x):
    """Pondération K (BS.1770) à 44,1 kHz."""
    x = lfilter([1.53090959966428, -2.65116903469286, 1.16916686457178],
                [1, -1.66375011329140, 0.71265753156113], x, axis=0)
    return lfilter([1.0, -2.0, 1.0], [1, -1.98916967362980, 0.98919159781221], x, axis=0)


def lufs(xk):
    return -0.691 + 10 * np.log10((xk ** 2).mean(axis=0).sum() + 1e-20)


def lire(f):
    return wavfile.read(f)[1].astype(float) / 32767


def sonie():
    mix = lire(D / "ancien-japon.wav")
    print("1. Sonie par partie (LUFS)")
    print(f"{'':12s}" + "".join(f"{s:>8s}" for s, _, _ in SECTIONS))
    for nom, x in [("MIX", mix)] + [(f.stem, lire(f)) for f in sorted((D / "pistes").glob("*.wav"))]:
        xk = kpond(x)
        vals = [lufs(xk[mes(a):mes(b)]) for _, a, b in SECTIONS]
        print(f"{nom:12s}" + "".join(f"{v:8.1f}" if v > -45 else f"{'·':>8s}" for v in vals))
    return mix


def spectre(mix):
    print("\n2. Spectre du mix (% de l'énergie) et mono")
    bandes = [(20, 80, "sub"), (80, 250, "grave"), (250, 1000, "bas-méd."),
              (1000, 4000, "médium"), (4000, 10000, "aigu"), (10000, 20000, "air")]
    for s, a, b in SECTIONS:
        seg = mix[mes(a):mes(b)].mean(axis=1)
        F = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))) ** 2
        fr = np.fft.rfftfreq(len(seg), 1 / SR)
        tot = F[(fr > 20) & (fr < 20000)].sum()
        print(f"{s:6s}", "  ".join(f"{n} {100 * F[(fr >= lo) & (fr < hi)].sum() / tot:4.1f}"
                                   for lo, hi, n in bandes))
    centre = mix.mean(axis=1)
    cotes = (mix[:, 0] - mix[:, 1]) / 2
    ecart = 20 * np.log10(np.sqrt((cotes ** 2).mean()) / np.sqrt((centre ** 2).mean()))
    print(f"côtés {ecart:.1f} dB sous le centre ; corrélation G/D "
          f"{np.corrcoef(mix[:, 0], mix[:, 1])[0, 1]:.2f}")


def classe(n):
    return round(12 * math.log2(Tone.from_string(n).pitch() / 261.6256)) % 12


def consonance():
    print("\n3. Notes de mélodie contre l'accord (temps fort ou note d'un temps et plus)")
    melodies = {
        "flûte A": aj.phrase(aj.REFRAIN, aj.DEBUT_A1),
        "flûte B": aj.phrase(aj.REPONSE_B, aj.DEBUT_B + 4),
        "koto B": aj.phrase(aj.CHANT_B, aj.DEBUT_B),
    }
    for nom, ev in melodies.items():
        for debut, note, duree, _ in ev:
            m = int(debut // 4)
            acc = aj.GRILLE[m]
            tons = {classe(n) for n in aj.VOICINGS[acc] + aj.ARPEGES[acc]}
            c = classe(note)
            frotte = [NOMS[t] for t in tons if min((c - t) % 12, (t - c) % 12) in (1, 6)]
            fort = debut % 1 == 0 and debut % 4 in (0, 2)
            if frotte and (fort or duree >= 1):
                voulu = "  (septième majeure / neuvième voulue)" if acc in ("Bbmaj7", "Gm7") and note[:-1] == "A" else ""
                print(f"  {nom:8s} mesure {m + 1:2d} temps {debut % 4 + 1:.1f} {note:4s} "
                      f"sur {acc:6s} contre {frotte}{voulu}")


def justesse():
    print("\n4. Justesse (cents, note seule, partie tenue)")
    aj.preparer_moteur()
    for inst, notes in [("koto", ["D3", "A4", "E5", "D6"]), ("harp", ["D4", "A5"]),
                        ("kalimba", ["D5", "A5"]), ("flute", ["A4", "A5"]),
                        ("upright_bass", ["D2"]), ("cello", ["D2"]), ("singing_bowl", ["D5"]),
                        ("string_ensemble", ["F4"]), ("choir", ["A3"])]:
        vals = []
        for n in notes:
            s = Score("4/4", bpm=aj.BPM)
            s.part("x", instrument=inst, reverb=0.0, humanize=0, detune=0).add(n, 3)
            x = s.render().mean(axis=1)[int(0.3 * SR):int(1.8 * SR)]
            att = Tone.from_string(n).pitch()
            F = np.abs(np.fft.rfft(x * np.hanning(len(x)), 16 * len(x)))
            fr = np.fft.rfftfreq(16 * len(x), 1 / SR)
            m = (fr > att * 0.9) & (fr < att * 1.1)
            vals.append(f"{n} {1200 * math.log2(fr[m][np.argmax(F[m])] / att):+.1f}")
        print(f"  {inst:15s}", "  ".join(vals))


if __name__ == "__main__":
    spectre(sonie())
    consonance()
    justesse()
