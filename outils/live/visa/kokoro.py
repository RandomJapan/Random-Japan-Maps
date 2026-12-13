"""Kokoro lit un texte sur ce PC (2026-12-13, le propriétaire : « change de voix, celle-ci fait trop robot »).

Kokoro-82M : une petite IA de voix, libre (Apache 2.0), sans compte ni Internet. Ses fichiers sont dans
D:/Business/Modeles-IA/kokoro (onnx/model.onnx, voices/*.bin, et lib/espeakng_loader, qui donne la prononciation), jamais dans
le dépôt. Sans eux, Kokoro() lève une erreur, et le live garde ses petits sons à la place des voix.

    k = Kokoro()
    k.dire('Hello, traveller.', {'bm_george': 0.6, 'am_fenrir': 0.4}, 'en', vitesse=1.0) → (un tableau numpy, 24 000 Hz, mono ; le début de chaque ligne)

Un mélange de plusieurs voix fait une voix qui n'existe nulle part ailleurs. Les noms japonais (les lieux de la carte, les
préfectures) sont prononcés par romaji() : sans ça, la voix les lit comme des mots anglais.
"""
import csv
import ctypes
import json
import re
import threading
from pathlib import Path

DOSSIER = Path('D:/Business/Modeles-IA/kokoro')
DONNEES = Path(__file__).resolve().parents[3] / 'site' / 'data'
FREQUENCE = 24000
PREFECTURES = '''Hokkaido Aomori Iwate Miyagi Akita Yamagata Fukushima Ibaraki Tochigi Gunma Saitama Chiba Tokyo Kanagawa Niigata Toyama
Ishikawa Fukui Yamanashi Nagano Gifu Shizuoka Aichi Mie Shiga Kyoto Osaka Hyogo Nara Wakayama Tottori Shimane Okayama Hiroshima
Yamaguchi Tokushima Kagawa Ehime Kochi Fukuoka Saga Nagasaki Kumamoto Oita Miyazaki Kagoshima Okinawa Bunbuku tanuki onsen matsuri
Honshu Kyushu Shikoku Hokkaidō Honshū Kyūshū'''

# ---- Du romaji aux sons : des syllabes toujours pareilles, et l'accent sur l'avant-dernière, comme le dit un anglophone qui connaît
CONSONNES = [('ssh', 'ʃ'), ('cch', 'ʧ'), ('tch', 'ʧ'), ('tts', 'ts'), ('kky', 'kj'), ('sh', 'ʃ'), ('ch', 'ʧ'), ('ts', 'ts'),
             ('ky', 'kj'), ('gy', 'ɡj'), ('ny', 'nj'), ('hy', 'hj'), ('by', 'bj'), ('py', 'pj'), ('my', 'mj'), ('ry', 'ɹj'), ('jj', 'ʤ'),
             ('kk', 'k'), ('ss', 's'), ('tt', 't'), ('pp', 'p'), ('k', 'k'), ('g', 'ɡ'), ('s', 's'), ('z', 'z'), ('t', 't'), ('d', 'd'),
             ('n', 'n'), ('h', 'h'), ('b', 'b'), ('p', 'p'), ('m', 'm'), ('y', 'j'), ('r', 'ɹ'), ('w', 'w'), ('f', 'f'), ('j', 'ʤ')]
VOYELLES = [('ai', 'I'), ('ei', 'A'), ('oo', 'O'), ('ou', 'O'), ('uu', 'u'), ('aa', 'ɑ'), ('ii', 'i'),
            ('a', 'ɑ'), ('i', 'i'), ('u', 'u'), ('e', 'ɛ'), ('o', 'O')]
VOYELLES_FR = {'ai': 'aj', 'ei': 'e', 'oo': 'o', 'ou': 'o', 'uu': 'u', 'aa': 'a', 'ii': 'i', 'a': 'a', 'i': 'i', 'u': 'u', 'e': 'e', 'o': 'o'}
SYLLABE = re.compile(r"(?:kk|ss|tt|pp|jj)?(?:ssh|cch|tch|tts|kky|sh|ch|ts|[kgnhbpmr]y|[kgsztdnhbpmyrwfj])?(?:ai|ei|oo|ou|uu|aa|ii|[aiueo])|n(?![aiueoy])|m(?=[bmp])")


def romaji(mot, langue='en'):
    """Les sons d'un mot japonais écrit en lettres latines, ou None si ce n'en est pas un."""
    m = mot.lower().translate(str.maketrans('āīūēōâîûêô', 'aiueoaiueo')).replace("'", '').replace('-', '')
    syllabes, i = [], 0
    while i < len(m):
        s = SYLLABE.match(m, i)
        if not s:
            return None
        syllabes.append(s.group()); i = s.end()
    sons = []
    for s in syllabes:
        if s in ('n', 'm'):
            if not sons:
                return None
            sons[-1] = (sons[-1][0], sons[-1][1] + s)
            continue
        c = next(((a, b) for a, b in CONSONNES if s.startswith(a)), ('', ''))
        v = (VOYELLES_FR if langue == 'fr' else dict(VOYELLES)).get(s[len(c[0]):])
        if v is None:
            return None
        sons.append((c[1], v))
    n = len(sons)
    if not n:
        return None
    if langue == 'fr':  # (en français, l'accent est sur la dernière, et le r est le nôtre)
        return ''.join(('ˈ' if k == n - 1 else '') + c.replace('ɹ', 'ʁ') + v for k, (c, v) in enumerate(sons))
    fort = max(0, n - 2)
    if n >= 3 and sons[fort][1] in 'iu' and sons[fort - 1][1] in 'ɑOɛIA':  # (un i ou un u à l'avant-dernière est presque muet : l'accent recule)
        fort -= 1
    r = ''
    for k, (c, v) in enumerate(sons):
        marque = 'ˈ' if k == fort else 'ˌ' if fort - k == 2 else ''
        if k == n - 1 and v == 'ɛ':
            v = 'A'  # (« Kobe », « Himeji » : un e final se dit « é »)
        r += c + marque + v
    return r


def mots_japonais(langue='en'):
    """Les mots japonais des noms de la carte, et les préfectures."""
    sortie = {}
    anglais = set('''the a an of and to on in at one no so do go me we he she are made more home line date gate time some rose name base same
        site note pine ride cute tune nine fire core human open onion orange mine samurai ninja sushi ramen'''.split())
    noms = PREFECTURES.split()
    for f, col in (('secours-lieux.csv', 'Nom (EN)'), ('secours-villes.csv', 'Nom (EN)'), ('secours-lieux-villes.csv', 'Nom (EN)')):
        try:
            with open(DONNEES / f, encoding='utf-8-sig', newline='') as h:
                for l in csv.DictReader(h):
                    noms += re.findall(r"[^\W\d_][\w'’-]*", l.get(col) or l.get('Nom') or '')
        except OSError:
            pass
    for n in noms:
        for p in [n, *n.split('-')]:
            k = p.lower()
            if len(k) >= 3 and k not in anglais and (s := romaji(p, langue)):
                sortie[k] = s
    return sortie if langue == 'fr' else sortie | {'tokyo': 'tˈOkiˌO', 'kyoto': 'kiˈOtO'}  # (ces deux-là ont leur prononciation anglaise, plus claire)


# ---- Du français ou de l'anglais aux sons : espeak-ng, puis l'alphabet de Kokoro (la table de misaki, le lecteur de ses auteurs)
VERS_KOKORO = sorted({'ʔˌn̩': 'tᵊn', 'ʔn̩': 'tᵊn', 'ʔn': 'tᵊn', 'ʔ': 't', 'a^ɪ': 'I', 'a^ʊ': 'W', 'd^ʒ': 'ʤ', 'e^ɪ': 'A', 'e': 'A', 't^ʃ': 'ʧ',
                      'ɔ^ɪ': 'Y', 'ə^l': 'ᵊl', 'ʲo': 'jo', 'ʲə': 'jə', 'ʲ': '', 'ɚ': 'əɹ', 'r': 'ɹ', 'x': 'k', 'ç': 'k', 'ɐ': 'ə', 'ɬ': 'l', '̃': ''}.items(),
                     key=lambda kv: -len(kv[0]))


class Kokoro:
    FREQUENCE = FREQUENCE

    def __init__(self, dossier=DOSSIER, fils=6):
        import numpy as np
        import onnxruntime as o
        self.np, self.dossier = np, Path(dossier)
        reglages = o.SessionOptions()
        reglages.intra_op_num_threads, reglages.inter_op_num_threads = fils, 1
        reglages.add_session_config_entry('session.intra_op.allow_spinning', '0')  # (entre deux phrases, il laisse le processeur au jeu)
        self.session = o.InferenceSession(str(self.dossier / 'onnx' / 'model.onnx'), reglages, providers=['CPUExecutionProvider'])
        self.alphabet = json.loads((self.dossier / 'tokenizer.json').read_text('utf-8'))['model']['vocab']
        self.styles, self.verrou = {}, threading.Lock()
        d = self.dossier / 'lib' / 'espeakng_loader'
        self.espeak = e = ctypes.CDLL(str(d / 'espeak-ng.dll'))
        e.espeak_TextToPhonemes.restype = ctypes.c_char_p
        e.espeak_TextToPhonemes.argtypes = [ctypes.POINTER(ctypes.c_char_p), ctypes.c_int, ctypes.c_int]
        if e.espeak_Initialize(2, 0, str(d).encode('utf-8'), 0) < 0:
            raise RuntimeError('espeak-ng ne démarre pas')
        self.japonais = {'en': mots_japonais(), 'fr': mots_japonais('fr')}

    # ---- Le texte → les sons
    def _espeak(self, texte, langue):
        self.espeak.espeak_SetVoiceByName(b'fr' if langue == 'fr' else b'en-us')
        p, sortie = ctypes.c_char_p(texte.encode('utf-8')), []
        while p.value:  # (1 : de l'UTF-8 ; 0x02 : l'alphabet phonétique ; 0x80 + « ^ » : les sons doubles sont liés)
            r = self.espeak.espeak_TextToPhonemes(ctypes.byref(p), 1, 0x02 | 0x80 | ord('^') << 8)
            if r:
                sortie.append(r.decode('utf-8'))
        s = re.sub(r'\([a-z^-]+\)', '', ' '.join(sortie)).strip()  # (espeak signale ainsi qu'il change de langue)
        if langue == 'fr':
            return s.replace('^', '').replace('-', '')
        for a, b in VERS_KOKORO:
            s = s.replace(a, b)
        s = re.sub(r'(\S)̩', r'ᵊ\1', s).replace('̩', '')
        return s.replace('o^ʊ', 'O').replace('ɜːɹ', 'ɜɹ').replace('ɜː', 'ɜɹ').replace('ɪə', 'iə').replace('ː', '').replace('^', '')

    def sons(self, texte, langue='en'):
        """« Off you go. » → les sons de Kokoro, avec la ponctuation (elle fait la mélodie)."""
        sortie, japonais = '', self.japonais[langue]
        for morceau in re.findall(r'[,;:!?…]+|\.+(?=\s|$)|—|(?:[^,;:!?…—.]|[.,:](?=\S))+', texte):
            if re.fullmatch(r'[,;:!?…—.]+', morceau):
                sortie = sortie.rstrip() + ('…' if morceau.startswith('...') else morceau[0]) + ' '
                continue
            # les mots japonais à part : espeak lit la phrase avec « Dodo » à leur place (seul, un « a » serait lu comme la lettre A)
            noms = []
            def garder(m):
                nu = m[0]
                r = japonais.get(nu.lower())
                if not r and '-' in nu and all(x.lower() in japonais for x in nu.split('-')):
                    r = ' '.join(japonais[x.lower()] for x in nu.split('-'))
                if r:
                    noms.append(r)
                return 'Dodo' if r else nu
            lu = self._espeak(re.sub(r"[^\W\d_](?:\w|-(?=\w))*", garder, morceau).strip(), langue) if re.search(r'\w', morceau) else ''
            for r in noms:
                lu = re.sub(r'ˌ?dˌ?ˈ?[Oo]ˌ?ˈ?d(?:ˈ?)[Oo]', lambda _: r, lu, count=1)
            sortie += lu + ' '
        if langue == 'en':
            sortie = re.sub(r'\bIəm\b', 'I əm', sortie)
            sortie = re.sub(r'(^|[.!?…] )I\b', r'\1ˈI', sortie)  # (un « I » qui ouvre la phrase sans accent est avalé)
        return re.sub(r'\s+', ' ', sortie).strip()

    # ---- Les sons → la voix
    def style(self, melange):
        cle = tuple(sorted(melange.items()))
        if cle not in self.styles:
            total = sum(melange.values())
            self.styles[cle] = sum(self.np.fromfile(self.dossier / 'voices' / f'{v}.bin', '<f4').reshape(-1, 1, 256) * (p / total) for v, p in melange.items())
        return self.styles[cle]

    def dire(self, texte, melange, langue='en', vitesse=1.0, souffle=0.16):
        """Phrase par phrase : le ton retombe à chaque point, et le souffle entre deux phrases est réglé ici.
        Chaque ligne du texte est un morceau que la page affiche d'un coup : on répond (le son, l'instant où commence chaque
        ligne, en secondes), pour que le texte à l'écran suive la voix."""
        np, style, bouts, debuts, n = self.np, self.style(melange), [], [], 0
        with self.verrou:
            for ligne in texte.strip('\n').split('\n'):
                debuts.append(n / FREQUENCE)
                phrases = [p for p in re.split(r'(?<=[.!?…])(?<!\b[ap]\.m\.)\s+', ligne.strip()) if re.search(r'\w', p)]
                # (un mot tout seul est mal dit : il va avec la phrase d'à côté)
                groupes = []
                for p in phrases:
                    if groupes and len(groupes[-1]) < 8:
                        groupes[-1] += ' ' + p
                    else:
                        groupes.append(p)
                if len(groupes) > 1 and len(groupes[-1]) < 8:
                    groupes[-2:] = [' '.join(groupes[-2:])]
                for g in groupes:
                    ids = [self.alphabet[c] for c in self.sons(g, langue) if c in self.alphabet][:508]
                    if not ids:
                        continue
                    x = self.session.run(None, {'input_ids': np.array([[0, *ids, 0]], np.int64), 'style': style[len(ids)].astype(np.float32),
                                                'speed': np.array([vitesse], np.float32)})[0].reshape(-1)
                    fort = np.flatnonzero(np.abs(x) > 0.01)
                    if len(fort):
                        bouts += [x[max(0, fort[0] - 480):fort[-1] + 1400], np.zeros(int(souffle * FREQUENCE), np.float32)]
                        n += len(bouts[-2]) + len(bouts[-1])
        return (np.concatenate(bouts[:-1]) if bouts else None), debuts
