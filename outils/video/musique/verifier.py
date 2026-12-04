"""Vérifie une musique des vidéos sans l'écouter (à lancer après son script,
qui écrit le mix et les pistes séparées) :

1. la sonie de chaque instrument dans chaque partie (la mélodie doit passer
   au-dessus de l'accompagnement) ;
2. le spectre du mix par partie, et le mono (les côtés bien sous le centre :
   un téléphone joue souvent en mono) ; puis son caractère : brillance
   (centre de gravité du spectre) et attaques par seconde, pour comparer
   les ambiances entre elles ;
3. chaque note de mélodie contre l'accord du moment : une note étrangère à
   l'accord, à un demi-ton ou un triton d'une de ses notes, sur un temps
   fort ou longue d'un temps et plus, est signalée ;
4. la justesse de chaque instrument : une note seule rendue, sa fréquence
   mesurée par FFT sur la partie qui sonne (à moins de 3 cents).

    python outils/video/musique/verifier.py                  # ancien Japon
    python outils/video/musique/verifier.py jpop_energique
    python outils/video/musique/verifier.py city_pop_nuit
    python outils/video/musique/verifier.py grande_aventure
"""
import importlib
import math
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import lfilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ancien_japon as aj  # noqa: E402
import commun as c  # noqa: E402
from pytheory import Score, Tone  # noqa: E402

SR = aj.TAUX
NOMS = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]


class AncienJapon:
    """Le premier thème, écrit avant commun.py : ses données vues de la même façon."""
    NOM, PISTES, BPM = "ancien-japon", "pistes", aj.BPM
    SECTIONS = [("intro", 0, aj.DEBUT_A1), ("A", aj.DEBUT_A1, aj.DEBUT_B),
                ("B", aj.DEBUT_B, aj.DEBUT_A2), ("A'", aj.DEBUT_A2, aj.DEBUT_FIN),
                ("fin", aj.DEBUT_FIN, aj.MESURES)]
    JUSTESSE = [("koto", ["D3", "A4", "E5", "D6"]), ("harp", ["D4", "A5"]),
                ("kalimba", ["D5", "A5"]), ("flute", ["A4", "A5"]),
                ("upright_bass", ["D2"]), ("cello", ["D2"]), ("singing_bowl", ["D5"]),
                ("string_ensemble", ["F4"]), ("choir", ["A3"])]
    preparer = staticmethod(aj.preparer_moteur)

    @staticmethod
    def melodies():
        return {"flûte A": aj.phrase(aj.REFRAIN, aj.DEBUT_A1),
                "flûte B": aj.phrase(aj.REPONSE_B, aj.DEBUT_B + 4),
                "koto B": aj.phrase(aj.CHANT_B, aj.DEBUT_B),
                "flûte A'": aj.phrase(aj.REFRAIN, aj.DEBUT_A2)}

    @staticmethod
    def tons_a(t):
        acc = aj.GRILLE[min(int(t // 4), aj.MESURES - 1)]
        return acc, aj.VOICINGS[acc] + aj.ARPEGES[acc]


def morceau(nom):
    if nom == "ancien_japon":
        return AncienJapon
    p = importlib.import_module(nom)
    p.PISTES = f"pistes-{p.NOM}"
    p.preparer = c.preparer_moteur
    p.tons_a = lambda t: (c.accord_a(p, t), p.tons(c.accord_a(p, t)))
    return p


P = morceau(sys.argv[1] if len(sys.argv) > 1 else "ancien_japon")
D = aj.SORTIE


def mes(m):
    return int(m * 4 * 60 / P.BPM * SR)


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
    mix = lire(D / f"{P.NOM}.wav")
    print(f"1. Sonie par partie (LUFS) — {P.NOM}")
    print(f"{'':14s}" + "".join(f"{s[:9]:>10s}" for s, _, _ in P.SECTIONS))
    pistes = sorted((D / P.PISTES).glob("*.wav"))
    for nom, x in [("MIX", mix)] + [(f.stem, lire(f)) for f in pistes]:
        xk = kpond(x)
        vals = [lufs(xk[mes(a):mes(b)]) for _, a, b in P.SECTIONS]
        print(f"{nom:14s}" + "".join(f"{v:10.1f}" if v > -45 else f"{'·':>10s}" for v in vals))
    return mix


def spectre(mix):
    print("\n2. Spectre du mix (% de l'énergie), mono, caractère")
    bandes = [(20, 80, "sub"), (80, 250, "grave"), (250, 1000, "bas-méd."),
              (1000, 4000, "médium"), (4000, 10000, "aigu"), (10000, 20000, "air")]
    for s, a, b in P.SECTIONS:
        seg = mix[mes(a):mes(b)].mean(axis=1)
        F = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))) ** 2
        fr = np.fft.rfftfreq(len(seg), 1 / SR)
        tot = F[(fr > 20) & (fr < 20000)].sum()
        print(f"{s[:9]:9s}", "  ".join(f"{n} {100 * F[(fr >= lo) & (fr < hi)].sum() / tot:4.1f}"
                                      for lo, hi, n in bandes))
    centre = mix.mean(axis=1)
    cotes = (mix[:, 0] - mix[:, 1]) / 2
    ecart = 20 * np.log10(np.sqrt((cotes ** 2).mean()) / np.sqrt((centre ** 2).mean()))
    print(f"côtés {ecart:.1f} dB sous le centre ; corrélation G/D "
          f"{np.corrcoef(mix[:, 0], mix[:, 1])[0, 1]:.2f}")
    # caractère : centre de gravité du spectre, attaques par seconde (flux spectral)
    w, h = 2048, 512
    trames = np.lib.stride_tricks.sliding_window_view(centre, w)[::h] * np.hanning(w)
    S = np.abs(np.fft.rfft(trames, axis=1))
    fr = np.fft.rfftfreq(w, 1 / SR)
    actif = S.sum(axis=1) > 0.05 * S.sum(axis=1).max()
    cg = (S[actif] * fr).sum(axis=1) / S[actif].sum(axis=1)
    flux = np.maximum(0, np.diff(np.log1p(100 * S), axis=0)).sum(axis=1)
    seuil = np.median(flux) + 2 * flux.std()
    pics = [i for i in range(1, len(flux) - 1)
            if flux[i] > seuil and flux[i] >= flux[i - 1] and flux[i] >= flux[i + 1]]
    duree = len(centre) / SR
    print(f"caractère : {P.BPM} BPM, brillance {np.median(cg) / 1000:.2f} kHz, "
          f"{len(pics) / duree:.1f} attaques fortes par seconde, {duree:.0f} s")


def classe(n):
    return round(12 * math.log2(Tone.from_string(n).pitch() / 261.6256)) % 12


def consonance():
    print("\n3. Notes de mélodie contre l'accord (temps fort, ou un temps et plus)")
    vues = signalees = 0
    for nom, ev in P.melodies().items():
        for debut, note, duree, _ in ev:
            # une note qui déborde surtout sur l'accord suivant est jugée sur lui
            t = debut
            acc0, _ = P.tons_a(debut)
            for k in np.arange(debut + 0.25, debut + duree, 0.25):
                if P.tons_a(k)[0] != acc0:
                    if k - debut < duree / 2:
                        t = k
                    break
            acc, notes = P.tons_a(t)
            tons = {classe(n) for n in notes}
            cl = classe(note)
            fort = debut % 2 == 0
            if not (fort or duree >= 1):
                continue
            vues += 1
            if cl in tons:
                continue
            frotte = [NOMS[x] for x in tons if min((cl - x) % 12, (x - cl) % 12) in (1, 6)]
            if frotte:
                signalees += 1
                print(f"  {nom:12s} mesure {int(debut // 4) + 1:2d} temps {debut % 4 + 1:.2f} "
                      f"{note:4s} ({duree} t) sur {acc:7s} contre {frotte}")
    print(f"  {vues} notes importantes vues, {signalees} signalée(s)")


def crete_fine(x, f0):
    N = 16 * len(x)
    F = np.abs(np.fft.rfft(x * np.hanning(len(x)), N))
    fr = np.fft.rfftfreq(N, 1 / SR)
    lo, hi = np.searchsorted(fr, [f0 * 2 ** (-1 / 12), f0 * 2 ** (1 / 12)])
    k = lo + int(np.argmax(F[lo:hi]))
    a, b, cc = np.log(F[k - 1:k + 2] + 1e-12)
    return 1200 * math.log2((k + 0.5 * (a - cc) / (a - 2 * b + cc)) * SR / N / f0)


def justesse():
    print("\n4. Justesse (cents, note seule, partie qui sonne)")
    P.preparer()
    for inst, notes in P.JUSTESSE:
        vals = []
        for n in notes:
            s = Score("4/4", bpm=60)
            s.part("x", instrument=inst, reverb=0.0, humanize=0, detune=0, delay=0,
                   chorus=0).add(n, 3)
            x = s.render().mean(axis=1).astype(np.float64)
            env = np.convolve(np.abs(x), np.ones(441) / 441, "same")
            actif = np.where(env > 0.1 * env.max())[0]
            a0 = int(0.03 * SR)
            a1 = max(a0 + 2205, min(int(1.5 * SR), actif[-1]))
            vals.append(f"{n} {crete_fine(x[a0:a1], Tone.from_string(n).pitch()):+.1f}")
        print(f"  {inst:15s}", "  ".join(vals))


if __name__ == "__main__":
    spectre(sonie())
    consonance()
    justesse()
