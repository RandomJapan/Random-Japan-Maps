"""Les voix du live « Visa for Japan » (2026-12-13, le propriétaire : « une voix qui annonce quand Bunbuku ne parle pas déjà »,
« il faut que Bunbuku ait sa voix bien spécifique »).

Tout se fait sur ce PC, gratuitement et sans rien envoyer : Windows lit le texte (SAPI), puis le son est transformé ici.

    bunbuku     un vieux tanuki : la voix de Windows ralentie comme un disque (tout descend : la hauteur et la taille de la
                gorge), lue plus vite pour garder son débit, avec du grave, un grain et un léger tremblement de vieux
    annonceuse  la dame des gares : une voix claire passée par un petit haut-parleur, avec un peu d'écho

    Voix().wav(texte, 'bunbuku' | 'annonceuse', 'en' | 'fr') → les octets d'un WAV mono

pywin32 (win32com), numpy et scipy sont déjà installés sur ce PC. S'ils manquent, ou si Windows n'a pas la voix, wav() renvoie
None : la page garde alors ses petits sons à la place de la voix.

    python voix.py "Hello, traveller." bunbuku en sortie.wav     (pour écouter)
"""
import io
import queue
import re
import sys
import threading
import wave

# qui, langue → (morceaux du nom de la voix, dans l'ordre ; vitesse SAPI de -10 à 10 ; facteur de hauteur)
REGLAGES = {
    ('bunbuku', 'en'): (['Zira'], 5, 0.715),
    ('bunbuku', 'fr'): (['Paul', 'Hortense'], 2, 0.84),
    ('annonceuse', 'en'): (['Zira'], 2, 1.0),
    ('annonceuse', 'fr'): (['Julie', 'Hortense'], 2, 1.0),
}
ONECORE = r'HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Speech_OneCore\Voices'
SORTIE = 32000  # Hz
LONGUEUR = 320  # caractères au plus


def propre(texte):
    """Ce que SAPI peut lire : pas de balise, pas d'émoji, pas de contrôle."""
    t = re.sub(r'[<>&{}\[\]|\\^~`*_#]', ' ', str(texte))
    t = re.sub(r'[\U00010000-\U0010ffff☀-➿️‍]', ' ', t).replace('…', '...').replace('’', "'")
    return re.sub(r'\s+', ' ', ''.join(c for c in t if c.isprintable())).strip()[:LONGUEUR]


class Voix:
    def __init__(self, garder=400):
        self.demandes = queue.Queue()
        self.cache, self.garder, self.verrou = {}, garder, threading.Lock()
        self.raison = None
        threading.Thread(target=self._travail, daemon=True).start()

    def wav(self, texte, qui='bunbuku', langue='en', patience=12):
        """Les octets du WAV, ou None. Toutes les demandes passent par un seul fil : les objets de Windows n'aiment pas en changer."""
        t = propre(texte)
        if not re.search(r'\w', t) or (qui, langue) not in REGLAGES:
            return None
        cle = (qui, langue, t)
        with self.verrou:
            if cle in self.cache:
                self.cache[cle] = self.cache.pop(cle)
                return self.cache[cle]
        fini, boite = threading.Event(), {}
        self.demandes.put((cle, fini, boite))
        if not fini.wait(patience):
            return None
        son = boite.get('son')
        if son:
            with self.verrou:
                self.cache[cle] = son
                while len(self.cache) > self.garder:
                    self.cache.pop(next(iter(self.cache)))
        return son

    # ---- Le fil de SAPI
    def _travail(self):
        try:
            import pythoncom
            import win32com.client as w
            pythoncom.CoInitialize()
            jetons = {}
            for ou in (None, ONECORE):
                try:
                    if ou:
                        c = w.Dispatch('SAPI.SpObjectTokenCategory')
                        c.SetId(ou, False)
                        liste = c.EnumerateTokens()
                    else:
                        liste = w.Dispatch('SAPI.SpVoice').GetVoices()
                    for i in range(liste.Count):
                        j = liste.Item(i)
                        jetons.setdefault(j.GetDescription(), j)
                except Exception:  # (pas de voix OneCore : on se passe d'elles)
                    pass
        except Exception as e:
            self.raison, w, jetons = str(e), None, {}
        while True:
            cle, fini, boite = self.demandes.get()
            try:
                with self.verrou:
                    deja = self.cache.get(cle)
                boite['son'] = deja or (self._fabriquer(w, jetons, *cle) if w else None)
            except Exception as e:
                self.raison = str(e)
            finally:
                fini.set()

    def _fabriquer(self, w, jetons, qui, langue, texte):
        noms, vitesse, hauteur = REGLAGES[(qui, langue)]
        jeton = next((j for n in noms for d, j in jetons.items() if n in d), None)
        if jeton is None:
            self.raison = f'voix absente : {noms}'
            return None
        v, flux = w.Dispatch('SAPI.SpVoice'), w.Dispatch('SAPI.SpMemoryStream')
        flux.Format.Type = 22  # 22 kHz, 16 bits, mono
        v.Voice = jeton
        v.AudioOutputStream = flux
        v.Rate, v.Volume = vitesse, 100
        v.Speak(texte, 16)  # 16 : du texte simple, jamais du XML
        return transformer(bytes(flux.GetData()), 22050, qui, hauteur)


def resserrer(x, fe, blanc):
    """Les silences plus longs que `blanc` secondes sont ramenés à cette durée."""
    import numpy as np
    pas = fe // 100
    n = len(x) // pas
    calme = np.abs(x[:n * pas]).reshape(n, pas).max(axis=1) < 0.012
    garde, suite, maxi = np.ones(len(x), bool), 0, int(blanc * 100)
    for i in range(n + 1):
        if i < n and calme[i]:
            suite += 1
            continue
        if suite > maxi:  # on coupe au milieu du blanc : ni la fin d'un mot ni le début du suivant n'est touché
            m = i - suite // 2
            trop = suite - maxi
            garde[(m - trop // 2) * pas:(m - trop // 2 + trop) * pas] = False
        suite = 0
    return x[garde]


def transformer(pcm, fe, qui, hauteur):
    import numpy as np
    from scipy import signal
    x = np.frombuffer(pcm, dtype='<i2').astype(np.float64) / 32768
    if not len(x) or np.abs(x).max() < 1e-3:
        return None
    # les silences du début et de la fin
    fort = np.flatnonzero(np.abs(x) > 0.012)
    x = x[max(0, fort[0] - fe // 50):fort[-1] + fe // 12]
    # Windows laisse de longs blancs entre deux phrases : on les raccourcit (le temps d'une respiration)
    x = resserrer(x, fe, 0.40 * hauteur if qui == 'bunbuku' else 0.30)
    # lu comme un disque ralenti : la hauteur et la gorge descendent ensemble
    n = int(len(x) / hauteur * SORTIE / fe)
    x = signal.resample_poly(x, 320, int(round(320 * hauteur * fe / SORTIE)), window=('kaiser', 6.0))[:n]
    t = np.arange(len(x)) / SORTIE
    filtre = lambda y, f, sorte, ordre=2: signal.sosfilt(signal.butter(ordre, f, sorte, fs=SORTIE, output='sos'), y)
    if qui == 'bunbuku':
        # un léger tremblement de vieux, puis le grain : la voix chante aussi une octave plus bas, très doucement, et gratte un peu
        tremble = 0.0011 * np.sin(2 * np.pi * 5.1 * t) + 0.0007 * np.sin(2 * np.pi * 3.3 * t + 1)
        x = np.interp(t + tremble * 0.55, t, x)
        grain = 1 + 0.16 * signal.sawtooth(2 * np.pi * 31 * t, 0.5) * np.clip(signal.sosfilt(signal.butter(1, 9, 'low', fs=SORTIE, output='sos'), np.abs(x)) * 7, 0, 1)
        x = x * grain
        x = x + 0.55 * filtre(x, [110, 330], 'band') - 0.12 * filtre(x, [500, 900], 'band') + 0.75 * filtre(x, [2100, 5200], 'band')  # du ventre, moins de nez, et les consonnes
        x = np.tanh(1.7 * x / np.abs(x).max()) / np.tanh(1.7)
        x = filtre(x, 85, 'high')
        salle, melange = [(0.019, 0.16), (0.031, 0.10), (0.047, 0.06)], 1
    else:
        x = filtre(filtre(x, 330, 'high'), 4300, 'low')
        x = np.tanh(2.2 * x / np.abs(x).max()) / np.tanh(2.2)
        salle, melange = [(0.043, 0.22), (0.079, 0.15), (0.127, 0.10), (0.191, 0.06)], 1
    y = np.concatenate([x, np.zeros(int(SORTIE * 0.22))])
    for d, g in salle:  # les premières réflexions d'une petite pièce (ou d'un quai de gare)
        k = int(d * SORTIE)
        y[k:k + len(x)] += x[:len(y) - k] * g * melange
    # toujours la même force : -19 dB de moyenne sur ce qui parle, sans jamais dépasser
    parle = y[np.abs(y) > 0.02]
    y *= 10 ** (-19 / 20) / max(1e-4, np.sqrt(np.mean(parle ** 2)))
    y = np.tanh(y * 1.05) * 0.96
    b = io.BytesIO()
    with wave.open(b, 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SORTIE)
        f.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
    return b.getvalue()


if __name__ == '__main__':
    texte, qui, langue, sortie = (sys.argv[1:] + ['Hello, traveller.', 'bunbuku', 'en', 'voix.wav'][len(sys.argv) - 1:])[:4]
    m = Voix()
    son = m.wav(texte, qui, langue, 30)
    if son:
        open(sortie, 'wb').write(son)
        print(f'{sortie} : {len(son)} octets')
    else:
        print('Pas de voix :', m.raison)
