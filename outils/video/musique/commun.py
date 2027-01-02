"""Le moteur commun des musiques des vidéos (après « ancien Japon ») : PyTheory
0.59 réglé, et les outils pour écrire une partition, la rendre et la
masteriser. Chaque morceau (jpop_energique.py, city_pop_nuit.py…) est un
module qui définit NOM, BPM, GRILLE (un accord par mesure, ou deux en
tuple pour deux temps chacun), SECTIONS, VOLUMES, construire(score) et
melodies() ; produire(module) fait le reste.

Réglages du moteur, en plus de ceux d'ancien_japon.preparer_moteur (bus de
sortie, koto, flûte, fin des notes pincées), mesurés le 2026-12-04 :
- les oscillateurs de base (sinus, dent de scie, carré, triangle, supersaw,
  impulsion) répètent un cycle de int(44100/f) échantillons : ils sonnent
  à 44100/int(44100/f), trop haut (+4 cents au la 3, +23 au mi 5), et la
  dent de scie et le carré crénellent dans l'aigu. Ils sont refaits avec
  une phase exacte et des fronts adoucis (PolyBLEP) ;
- les cordes pincées en Karplus-Strong (guitares, basse électrique,
  contrebasse, banjo, mandoline, ukulélé, clavecin) sonnent à
  44100/(période − w) au lieu de f (guitare : +11 cents au la 3, +37 au
  mi 5) : chaque note est étirée du rapport d'erreur, comme le koto ;
- une note dont l'enveloppe ne retombe pas (piano, Rhodes, guitares,
  basse…) et un coup de batterie (grosse caisse, cymbale) s'arrêtent net à
  leur durée écrite : leurs 30 dernières millisecondes sont fondues (15
  pour la batterie) ;
- le Rhodes, le vibraphone, le piano, le Wurlitzer commencent chaque note
  d'un coup à 50-90 % de leur niveau (un clic à chaque note) : 2 ms
  d'entrée (1 ms pour les cordes pincées, qui gardent leur attaque) ;
- la trompette et le saxophone ont le même vibrato qui grandit que la
  flûte (±150 cents après 2 s) : ne pas les utiliser ;
- la caisse claire et le clap sont surtout un souffle blanc (58 % et 78 %
  de leur énergie au-dessus de 5 kHz) : un « tss » trop fort, que le
  propriétaire a entendu toutes les secondes. Ils sont refaits : une peau
  qui sonne (185 et 330 Hz) et des timbres filtrés de 1 à 7,5 kHz pour la
  caisse (14 % au-dessus de 5 kHz), des mains filtrées de 0,8 à 3,2 kHz
  pour le clap (4 %).
"""
import importlib
import json
import sys
from pathlib import Path

import numpy as np
from pytheory import DrumSound, Score, Tone
from scipy.signal import butter, sosfilt

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ancien_japon as aj  # noqa: E402

TAUX = aj.TAUX
SORTIE = aj.SORTIE
CIBLE_LUFS = aj.CIBLE_LUFS
CRETE_MAX = aj.CRETE_MAX
accord, mesurer, ecrire = aj.accord, aj.mesurer, aj.ecrire

# Cordes pincées en Karplus-Strong : le poids de l'échantillon suivant (w),
# qui raccourcit la boucle (la note sonne à 44100/(période − w)).
KARPLUS = {"bass_guitar_wave": 0.55, "electric_guitar_wave": 0.5,
           "acoustic_guitar_wave": 0.5, "upright_bass_wave": 0.5,
           "banjo_wave": 0.5, "mandolin_wave": 0.5, "ukulele_wave": 0.5,
           "harpsichord_wave": 0.5}


# --- Oscillateurs justes -----------------------------------------------------
def _phase(hz, n, depart=0.0):
    return (depart + np.arange(n, dtype=np.float64) * (hz / TAUX)) % 1.0


def _blep(t, dt):
    """Correction PolyBLEP d'un front montant (de −1 à +1) placé en t = 0."""
    y = np.zeros_like(t)
    a = t < dt
    x = t[a] / dt
    y[a] = x + x - x * x - 1
    b = t > 1 - dt
    x = (t[b] - 1) / dt
    y[b] = x * x + x + x + 1
    return y


def scie(hz, n, depart=0.5):
    t = _phase(hz, n, depart)
    return 2 * t - 1 - _blep(t, hz / TAUX)


def impulsion(hz, n, duty=0.5):
    dt = hz / TAUX
    t = _phase(hz, n)
    y = np.where(t < duty, 1.0, -1.0) + _blep(t, dt) - _blep((t - duty) % 1.0, dt)
    return y - (2 * duty - 1)


def triangle(hz, n):
    t = _phase(hz, n)
    return 1 - 4 * np.abs(((t + 0.25) % 1.0) - 0.5)


def sinus(hz, n):
    return np.sin(2 * np.pi * _phase(hz, n))


def supersaw(hz, n, voices=7, detune_cents=15):
    rng = np.random.default_rng(int(hz * 100) % 2**31)
    somme = np.zeros(n)
    for c in np.linspace(-detune_cents, detune_cents, voices):
        somme += scie(hz * 2 ** (c / 1200), n, rng.uniform())
    return somme / voices


OSCILLATEURS = {
    "sine_wave": lambda hz, n, **_: sinus(hz, n),
    "sawtooth_wave": lambda hz, n, **_: scie(hz, n),
    "triangle_wave": lambda hz, n, **_: triangle(hz, n),
    "square_wave": lambda hz, n, **_: impulsion(hz, n, 0.5),
    "pulse_wave": lambda hz, n, duty=0.25, **_: impulsion(hz, n, duty),
    "supersaw_wave": lambda hz, n, voices=7, detune_cents=15, **_: supersaw(hz, n, voices, detune_cents),
}


# --- Caisse claire et clap --------------------------------------------------
def caisse_claire(n, graine=7):
    """Un « tak » : la peau (deux modes qui tombent un peu au coup) et le
    timbre des chaînettes, du bruit filtré de 1 à 7,5 kHz qui s'éteint vite
    (au lieu du souffle blanc de PyTheory)."""
    rng = np.random.default_rng(graine)
    t = np.arange(n) / TAUX
    f1 = 185 * (1 + 0.25 * np.exp(-t / 0.012))
    f2 = 330 * (1 + 0.2 * np.exp(-t / 0.010))
    peau = (np.sin(2 * np.pi * np.cumsum(f1) / TAUX) * np.exp(-t / 0.045)
            + 0.45 * np.sin(2 * np.pi * np.cumsum(f2) / TAUX) * np.exp(-t / 0.035))
    timbre = sosfilt(butter(2, [1000, 7500], "band", fs=TAUX, output="sos"), rng.uniform(-1, 1, n))
    timbre = timbre / (np.abs(timbre[:int(0.05 * TAUX)]).max() + 1e-9) * np.exp(-t / 0.04)
    return np.tanh(1.3 * (0.8 * peau + 1.5 * timbre)).astype(np.float32)


def clap(n, graine=11):
    """Quatre mains à 9 ms d'écart puis une courte queue, dans le médium
    (0,8 à 3,2 kHz) comme de vraies mains, au lieu du souffle blanc."""
    rng = np.random.default_rng(graine)
    t = np.arange(n) / TAUX
    bruit = sosfilt(butter(2, [800, 3200], "band", fs=TAUX, output="sos"), rng.uniform(-1, 1, n))
    bruit /= np.abs(bruit).max() + 1e-9
    env = np.zeros(n)
    for k, d in enumerate([0, 0.009, 0.018, 0.027]):
        env += (t >= d) * np.exp(-np.clip(t - d, 0, None) / 0.005) * (0.8 + 0.1 * k)
    env += (t >= 0.027) * 0.5 * np.exp(-np.clip(t - 0.027, 0, None) / 0.045)
    return np.tanh(1.6 * bruit * env).astype(np.float32)


def _fondre(onde, entree, sortie):
    """Fondus d'entrée et de sortie (en flottants), en échantillons."""
    n = len(onde)
    e = min(entree, n // 4)
    if e > 4:
        onde[:e] *= np.linspace(0, 1, e)
    s = min(sortie, n // 4)
    if s > 8:
        onde[-s:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, s))
    return onde


def preparer_moteur():
    aj.preparer_moteur()  # bus de sortie, koto, flûte, notes pincées
    jeu = importlib.import_module("pytheory.play")
    if getattr(jeu, "_moteur_commun", False):
        return
    base = jeu._synth_wave_cached
    cache = {}
    pic = jeu.SAMPLE_PEAK

    def juste(synth_fn, hz, n_samples, skw):
        nom = getattr(synth_fn, "__name__", "")
        cle = (nom, hz, n_samples, tuple(sorted(skw.items())))
        if cle in cache:
            return cache[cle]
        if nom in OSCILLATEURS:
            onde = OSCILLATEURS[nom](hz, n_samples, **skw) * pic
            onde = _fondre(onde, int(TAUX * 0.002), int(TAUX * 0.03))
            sortie = onde.astype(np.int16)
        elif nom in KARPLUS:
            r = (TAUX / (max(2, int(TAUX / hz)) - KARPLUS[nom])) / hz
            m = int(np.ceil(n_samples / r)) + 2
            brute = base(synth_fn, hz, m, skw)
            onde = np.interp(np.arange(n_samples) / r, np.arange(len(brute)),
                             brute.astype(np.float64))
            sortie = _fondre(onde, int(TAUX * 0.001), int(TAUX * 0.03)).astype(brute.dtype)
        else:
            brute = base(synth_fn, hz, n_samples, skw)  # déjà fondue si pincée
            if nom in aj.PINCES or nom == "flute_wave":
                sortie = brute
            else:
                onde = _fondre(brute.astype(np.float64), int(TAUX * 0.002), int(TAUX * 0.03))
                sortie = onde.astype(brute.dtype)
        if len(cache) > 4000:
            cache.pop(next(iter(cache)))
        cache[cle] = sortie
        return sortie

    jeu._synth_wave_cached = juste
    # la sous-octave (sub_osc) appelle sine_wave directement
    jeu.sine_wave = lambda hz, peak=pic, n_samples=TAUX: (sinus(hz, n_samples) * peak).astype(np.int16)

    coup = jeu._render_drum_hit_cached

    def coup_fondu(son, n_samples):
        onde = coup(son, n_samples).astype(np.float32)
        s = min(int(TAUX * 0.015), len(onde) // 4)
        if s > 8:
            onde[-s:] *= (0.5 + 0.5 * np.cos(np.linspace(0, np.pi, s))).astype(np.float32)
        return onde

    jeu._render_drum_hit_cached = coup_fondu
    jeu._synth_snare = caisse_claire  # le dispatch les cherche à chaque coup
    jeu._synth_clap = clap
    jeu._drum_cache.clear()
    jeu._moteur_commun = True


# --- Écrire une partition ------------------------------------------------------
def transposer(note, demi_tons):
    return note if demi_tons == 0 or note is None else Tone.from_string(note).add(demi_tons).full_name


def accord_a(p, t):
    """Le nom de l'accord qui sonne au temps t (GRILLE : un accord par
    mesure, ou un tuple de deux accords de deux temps)."""
    m = min(int(t // 4), len(p.GRILLE) - 1)
    a = p.GRILLE[m]
    if isinstance(a, tuple):
        return a[0] if (t - 4 * m) < 2 else a[1]
    return a


def changements(p):
    """Les temps où l'accord change, et la fin."""
    ts, avant = [], None
    for m, a in enumerate(p.GRILLE):
        for k, nom in enumerate(a if isinstance(a, tuple) else (a,)):
            if nom != avant:
                ts.append(m * 4 + 2 * k)
            avant = nom
    return ts + [len(p.GRILLE) * 4]


def placer(part, evenements, total):
    """Pose des évènements (début en temps, quoi, durée, vélocité) avec les
    silences entre eux ; « quoi » : une note, une liste de notes, un
    DrumSound."""
    curseur = 0.0
    for debut, quoi, duree, vel in sorted(evenements, key=lambda e: e[0]):
        if debut < curseur - 1e-6:
            raise ValueError(f"{part.name} : chevauchement à {debut}")
        if debut > curseur + 1e-6:
            part.rest(debut - curseur)
        vel = int(max(1, min(127, vel)))
        if isinstance(quoi, DrumSound):
            part.hit(quoi, duree, velocity=vel)
        elif isinstance(quoi, list):
            part.add(accord(quoi), duree, velocity=vel)
        else:
            part.add(quoi, duree, velocity=vel)
        curseur = debut + duree
    if curseur < total:
        part.rest(total - curseur)


def voix(score, nom, n, **reglages):
    return [score.part(f"{nom}~{k + 1}", **reglages) for k in range(n)]


def placer_resonant(p, parties, evenements, resonance, etouffer=True):
    """Notes qui résonnent au-delà de leur durée écrite (piano, guitare,
    pincées) : réparties à tour de rôle sur plusieurs voix, chacune tenue
    « resonance » temps ou jusqu'à la note suivante de sa voix, et étouffée
    juste après un changement d'accord si « etouffer »."""
    ch = changements(p)
    total = len(p.GRILLE) * 4
    ev = sorted(evenements, key=lambda e: e[0])
    for k, part in enumerate(parties):
        liste = ev[k::len(parties)]
        allongees = []
        for j, (debut, quoi, duree, vel) in enumerate(liste):
            suivant = liste[j + 1][0] if j + 1 < len(liste) else total + 8
            longueur = min(max(duree, resonance), suivant - debut)
            if etouffer:
                apres = next((c for c in ch if c > debut + 1e-6), total)
                longueur = min(longueur, max(duree, apres + 0.1 - debut))
            allongees.append((debut, quoi, longueur, vel))
        placer(part, allongees, total)


def ligne(notes, debut, vel=90, accent=8, decalage=0):
    """Une mélodie écrite d'un trait : [(note, durée en temps)…] (None =
    silence) à partir du temps « debut », transposée de « decalage » demi-tons.
    Les notes sur les temps forts un peu plus fortes, les longues plus douces."""
    ev, t = [], debut
    for note, d in notes:
        if note is not None:
            pos = t % 4
            v = vel + (accent if pos in (0, 2) else accent // 2 if pos in (1, 3) else 0)
            v -= 6 if d >= 2 else 0
            ev.append((t, transposer(note, decalage), d, v))
        t += d
    return ev


def duree_ligne(notes):
    return sum(d for _, d in notes)


# --- Rendre et masteriser ------------------------------------------------------
def rendre(p, seul=None):
    preparer_moteur()
    score = Score("4/4", bpm=p.BPM, drum_humanize=0.15)
    p.construire(score)
    if seul:
        score.parts = {n: q for n, q in score.parts.items() if n.split("~")[0] == seul}
    score.ring_out(getattr(p, "TRAINE", 4))
    son = score.render().astype(np.float64)
    debut = int(TAUX * 0.01)
    son[:debut] *= np.linspace(0, 1, debut)[:, None]
    fin = int(TAUX * (len(p.GRILLE) * 4 * 60 / p.BPM))
    if len(son) > fin:
        son[fin:] *= np.linspace(1, 0, len(son) - fin)[:, None] ** 2
    return son


def produire(p):
    """Le mix à −16 LUFS (crête ≤ −1,5 dBTP) et, sauf --mix, chaque
    instrument seul au même gain dans pistes-<NOM>/, avec bilan.json."""
    son = rendre(p)
    brut = SORTIE / f"{p.NOM}-brut.wav"
    echelle = 0.5 / max(1e-9, np.abs(son).max())
    ecrire(brut, son * echelle)
    lufs, crete = mesurer(brut)
    brut.unlink()
    gain = CIBLE_LUFS - lufs
    if crete + gain > CRETE_MAX:
        print(f"attention : il manque {crete + gain - CRETE_MAX:.1f} dB de marge,"
              " le mix sera moins fort que la cible")
        gain = CRETE_MAX - crete
    facteur = echelle * 10 ** (gain / 20)
    final = SORTIE / f"{p.NOM}.wav"
    ecrire(final, son * facteur)
    lufs2, crete2 = mesurer(final)
    print(f"mix : {final}  {len(son) / TAUX:.1f} s  {lufs2} LUFS  crête {crete2} dBTP")
    if "--mix" in sys.argv:
        return
    bilan = {}
    dossier = SORTIE / f"pistes-{p.NOM}"
    for nom in p.VOLUMES:
        chemin = dossier / f"{nom}.wav"
        ecrire(chemin, rendre(p, nom) * facteur)
        bilan[nom] = mesurer(chemin)
        print(f"  {nom:12s} {bilan[nom][0]} LUFS  crête {bilan[nom][1]} dBTP")
    (dossier / "bilan.json").write_text(json.dumps(bilan, indent=1))


def reprendre(nom, source, t, duree, gain=0.8):
    """Rejoue à t (s) l'accord final entendu à source (s), un peu moins fort :
    il sonne encore quand la vidéo finit, au lieu de laisser un blanc."""
    import soundfile as sf
    chemin = SORTIE / f"{nom}.wav"
    x, r = sf.read(str(chemin))
    i, k, n = round(source * r), round(t * r), round(duree * r)
    morceau = x[i:i + n].copy() * gain
    a, z = round(0.004 * r), min(n, round(0.35 * r))
    morceau[:a] *= np.linspace(0, 1, a)[:, None]
    morceau[-z:] *= np.linspace(1, 0, z)[:, None] ** 2
    if len(x) < k + n:
        x = np.vstack([x, np.zeros((k + n - len(x), 2))])
    x[k:k + n] += morceau[:len(x) - k]
    ecrire(chemin, x)
    print(f"accord final repris à {t:.2f} s ; {mesurer(chemin)}")
