"""Les voix du live « Visa for Japan » (2026-12-13, le propriétaire : « une voix qui annonce quand Bunbuku ne parle pas déjà »,
« il faut que Bunbuku ait sa voix bien spécifique », puis : « change de voix, celle-ci fait trop robot »).

Tout se fait sur ce PC, gratuitement et sans rien envoyer : Kokoro (kokoro.py) lit le texte, puis le son est à peine habillé ici.
(Avant, c'étaient les voix de Windows, très transformées : c'est la transformation qui faisait robot.)

    bunbuku     un vieux tanuki grognon : deux voix de Kokoro mélangées, un peu ralenties (la gorge grandit), dans une petite pièce
    annonceuse  la dame des gares : une voix japonaise mélangée à une voix américaine, avec l'écho d'un quai

    Voix().wav(texte, 'bunbuku' | 'annonceuse', 'en' | 'fr') → (les octets d'un WAV mono, [l'instant où commence chaque ligne du
    texte]), ou None (la page garde ses petits sons)

    python voix.py "Hello, traveller." bunbuku en sortie.wav     (pour écouter)
"""
import io
import itertools
import queue
import re
import sys
import threading
import wave

# qui, langue → (le mélange de voix, la vitesse de lecture, la hauteur : 1 = telle quelle, moins = plus grave, le silence entre deux phrases)
REGLAGES = {
    # (2026-12-13 : celle de Bunbuku est la voix 1, choisie par le propriétaire entre quatre, puis accélérée à sa demande de 1,3
    #  à 1,6 : « plus rapide pour que l'utilisateur ne s'ennuie pas ». À 1,7, des mots se perdent.
    #  Les trois autres voix étaient, 2 : bm_george 0.6 et am_fenrir 0.4, 1.12, 0.90. 3 : bm_george 0.5 et am_santa 0.5, 1.18,
    #  0.93. 4 : am_puck 0.7 et am_fenrir 0.3, 1.04, 0.90)
    ('bunbuku', 'en'): ({'bm_fable': 0.6, 'bm_lewis': 0.4}, 1.6, 0.92, 0.1),
    ('bunbuku', 'fr'): ({'ff_siwis': 0.4, 'bm_fable': 0.35, 'bm_lewis': 0.25}, 1.45, 0.88, 0.12),
    ('annonceuse', 'en'): ({'jf_alpha': 0.6, 'af_heart': 0.4}, 1.3, 1.0, 0.12),
    ('annonceuse', 'fr'): ({'ff_siwis': 0.7, 'jf_alpha': 0.3}, 1.28, 1.0, 0.12),
}
SORTIE = 32000  # Hz
LONGUEUR = 320  # caractères au plus


def propre(texte):
    """Ce qui se lit : pas de balise, pas d'émoji, pas de contrôle."""
    t = re.sub(r'[<>&{}\[\]|\\^~`*_#]', ' ', str(texte))
    t = re.sub(r'[\U00010000-\U0010ffff☀-➿️‍]', ' ', t).replace('…', '...').replace('’', "'")
    # (les lignes restent : chacune est un morceau que la page affiche au moment où il est dit)
    return '\n'.join(re.sub(r'\s+', ' ', ''.join(c for c in l if c.isprintable())).strip() for l in t.strip().split('\n'))[:LONGUEUR]


class Voix:
    def __init__(self, garder=400):
        self.demandes, self.ordre = queue.PriorityQueue(), itertools.count()
        self.cache, self.garder, self.verrou = {}, garder, threading.Lock()
        self.raison = None
        threading.Thread(target=self._travail, daemon=True).start()

    def wav(self, texte, qui='bunbuku', langue='en', patience=9, avance=False):
        """(Les octets du WAV, les débuts des lignes), ou None. Un seul fil fabrique les voix ; Bunbuku passe devant l'annonceuse (on l'attend à l'écran),
        et ce qui se prépare d'avance passe en dernier. Une phrase que plus personne n'attend n'est pas fabriquée."""
        t = propre(texte)
        if not re.search(r'\w', t) or (qui, langue) not in REGLAGES:
            return None
        cle = (qui, langue, t)
        with self.verrou:
            if cle in self.cache:
                self.cache[cle] = self.cache.pop(cle)
                return self.cache[cle]
        fini, boite = threading.Event(), {}
        self.demandes.put((2 if avance else 0 if qui == 'bunbuku' else 1, next(self.ordre), cle, fini, boite))
        if not fini.wait(60 if avance else patience):
            boite['tant_pis'] = True
            return None
        son = boite.get('son')
        if son:
            with self.verrou:
                self.cache[cle] = son
                while len(self.cache) > self.garder:
                    self.cache.pop(next(iter(self.cache)))
        return son

    def _travail(self):
        try:
            from kokoro import Kokoro
            k = Kokoro()
            k.dire('Hello.', REGLAGES['bunbuku', 'en'][0])  # (la première phrase est plus lente : autant que personne ne l'attende)
        except Exception as e:
            self.raison, k = f'{type(e).__name__} : {e}', None
            print('Pas de voix (le live continue avec ses petits sons) :', self.raison, flush=True)
        while True:
            _, _, cle, fini, boite = self.demandes.get()
            if 'tant_pis' in boite:
                continue
            try:
                with self.verrou:
                    deja = self.cache.get(cle)
                boite['son'] = deja or (self._fabriquer(k, *cle) if k else None)
            except Exception as e:
                self.raison = str(e)
            finally:
                fini.set()

    @staticmethod
    def _fabriquer(k, qui, langue, texte):
        melange, vitesse, hauteur, silence = REGLAGES[qui, langue]
        x, debuts = k.dire(texte, melange, langue, vitesse, silence)
        # (une voix plus grave est aussi plus lente : les débuts s'étirent avec elle)
        return None if x is None or not len(x) else (habiller(x, k.FREQUENCE, qui, hauteur), [round(d / hauteur, 3) for d in debuts])


def habiller(x, fe, qui, hauteur):
    """La hauteur, la pièce où l'on parle, et toujours la même force."""
    import numpy as np
    from scipy import signal
    # lu comme un disque à peine ralenti : la hauteur et la gorge descendent ensemble, et la voix reste celle d'une personne
    x = signal.resample_poly(x.astype(np.float64), 320, int(round(320 * hauteur * fe / SORTIE)), window=('kaiser', 8.0))
    filtre = lambda y, f, sorte, ordre=2: signal.sosfilt(signal.butter(ordre, f, sorte, fs=SORTIE, output='sos'), y)
    if qui == 'bunbuku':
        x = filtre(x + 0.22 * filtre(x, [110, 260], 'band') + 0.18 * filtre(x, [2400, 5200], 'band'), 70, 'high')  # (un peu de ventre, et les consonnes)
        piece = [(0.013, 0.09), (0.023, 0.06), (0.037, 0.035)]
    else:
        x = filtre(filtre(x, 190, 'high'), 7500, 'low')
        piece = [(0.061, 0.13), (0.113, 0.085), (0.181, 0.05)]
    y = np.concatenate([x, np.zeros(int(SORTIE * 0.22))])
    for d, g in piece:
        n = int(d * SORTIE)
        y[n:n + len(x)] += x[:len(y) - n] * g
    # -19 dB de moyenne sur ce qui parle, sans jamais dépasser
    parle = y[np.abs(y) > 0.02 * np.abs(y).max()]
    y = np.tanh(y * 10 ** (-19 / 20) / max(1e-4, np.sqrt(np.mean(parle ** 2))) * 1.02) * 0.97
    b = io.BytesIO()
    with wave.open(b, 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SORTIE)
        f.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
    return b.getvalue()


if __name__ == '__main__':
    texte, qui, langue, sortie = (sys.argv[1:] + ['Hello, traveller.', 'bunbuku', 'en', 'voix.wav'][len(sys.argv) - 1:])[:4]
    m = Voix()
    son = m.wav(texte, qui, langue, 60)
    if son:
        open(sortie, 'wb').write(son[0])
        print(f'{sortie} : {len(son[0])} octets, débuts {son[1]}')
    else:
        print('Pas de voix :', m.raison)
