"""Filme les prises des vidéos du calendrier de l'Avent (plans.js) dans la vraie carte : le calendrier ouvert comme le ferait un
visiteur le 15 décembre 2026. Moteur des vidéos d'Halloween (halloween/rushes.py : Edge sans fenêtre sur le vrai GPU, temps
ralenti, une capture chaque fois que l'horloge du plan passe une image), à 60 images/s, sur une page de téléphone 432 × 768 à
×2,5. Sortie : videos/carte/calendrier/public/rushes/.
    python outils/video/calendrier/rushes.py                 # toutes
    python outils/video/calendrier/rushes.py --brouillon     # vite (×0,4, 15 images/s) dans rushes-brouillon/, avec une planche
Il faut le site en local (python -m http.server 8123 --directory site).
L'horloge de la page est avancée au 15 décembre 2026, 10 h 30 (un script posé avant ralenti.js : Date et Date.now décalés),
car le calendrier lit la vraie date du visiteur (noel.js, jourReel).
"""
import json
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parent / 'halloween'))
from rushes import ffmpeg, tourner  # noqa: E402

sys.path.insert(0, str(ICI.parent))
from tourner import brancher_extraits  # noqa: E402

PUBLIC = ICI.parents[2] / 'videos' / 'carte' / 'calendrier' / 'public'
JOUR = '2026-12-15T10:30:00'
OUVERTES = [1, 2, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14]
COMMUN = {'scripts': ['calendrier/plans.js'], 'halloween': False, 'heure': '10:30', 'date': '2026-12-15', 'page': (432, 768),
          'echelle': 2.5, 'stockage': {'calendrierOuvert': json.dumps(OUVERTES), 'langue': 'en'}}
# cv-jours (les vidéos de Noël, plan-noel.md) : la nuit, du 1er au 24 décembre dans la même prise (__jourSuivant)
NUIT_NOEL = {'heure': '21:30', 'jour': '2026-12-01T10:30:00', 'stockage': {'langue': 'en'}}
PLANS = {'cv-cases': {}, 'cv-jours': NUIT_NOEL, 'cv-papier': NUIT_NOEL}
# La vidéo d'hiver de la carte (plan-hiver.md, hiver.js) : le 8 décembre, les cases 1 à 7 ouvertes, sans la bannière « Installer
# l'appli » (l'appli notée installée) ; le jour (10 h 30) ou la nuit (21 h 30). hv-fiche : le faux lecteur TikTok joue l'extrait de
# la vidéo du lac Kussharo (public/extraits/kussharo.mp4, coupé de la vidéo du propriétaire : voir plan-hiver.md). Le site local
# sur un autre port : SITE_LOCAL=http://localhost:8125 (le serveur « carte-video »).
HIVER = {'scripts': ['calendrier/plans.js', 'calendrier/hiver.js'], 'jour': '2026-12-08T10:30:00', 'date': '2026-12-08',
         'stockage': {'calendrierOuvert': json.dumps([1, 2, 3, 4, 5, 6, 7]), 'langue': 'en', 'appliInstallee': '1'}}
PLANS.update({
    'hv-carte': {**HIVER, 'heure': '10:30'},
    'hv-noel': {**HIVER, 'heure': '21:30', 'jour': '2026-12-08T21:30:00'},
    'hv-fiche': {**HIVER, 'heure': '10:30'},
})
# La vidéo « boucles ouvertes » sur Aogashima (plan-aogashima.md, boucles.js) : le 10 décembre, de jour, les cases 1 à 10 ouvertes.
# La prise écrit le nombre de lieux du jour dans la console (« LIEUX 182 » le 10/12/2026) : il est affiché ici.
# bo-orbite (plan-aogashima-styles.md) : la même journée ; elle écrit aussi, à chaque image, la position à l'écran des lieux filmés
# (« POS t {lieu: [x, y]} », px CSS) : rangée dans rushes/bo-orbite-positions.json pour le montage.
PLANS['bo-orbite'] = {'scripts': ['calendrier/plans.js', 'calendrier/boucles.js'], 'jour': '2026-12-10T10:30:00', 'date': '2026-12-10',
                      'heure': '10:30', 'stockage': {'calendrierOuvert': json.dumps(list(range(1, 11))), 'langue': 'en', 'appliInstallee': '1'}}
PLANS['bo-carte'] = {'scripts': ['calendrier/plans.js', 'calendrier/boucles.js'], 'jour': '2026-12-10T10:30:00', 'date': '2026-12-10',
                     'heure': '10:30', 'stockage': {'calendrierOuvert': json.dumps(list(range(1, 11))), 'langue': 'en', 'appliInstallee': '1'}}
# Les autres vidéos « boucles ouvertes » (plan-boucles-lieux.md) : le 15 décembre, de jour, les cases 1 à 15 ouvertes ; la même prise que
# bo-carte, depuis chaque lieu ; et la fiche de Nagoro, dont le faux lecteur joue un extrait de la vidéo du propriétaire.
for _nom in ['bc-miyajima', 'bc-himeji', 'bc-kinkakuji', 'bc-nagoro', 'bc-nagoro-fiche']:
    PLANS[_nom] = {'scripts': ['calendrier/plans.js', 'calendrier/boucles.js'], 'jour': '2026-12-15T10:30:00', 'date': '2026-12-15',
                   'heure': '10:30', 'stockage': {'calendrierOuvert': json.dumps(list(range(1, 16))), 'langue': 'en', 'appliInstallee': '1'}}
# le Pavillon d'or, la veille du 14 : ce jour-là et après, le kanji de l'année, tracé en géant sur Kyoto, recouvre le temple
PLANS['bc-kinkakuji'].update(jour='2026-12-13T10:30:00', date='2026-12-13')
PLANS['bc-kinkakuji']['stockage'] = {**PLANS['bc-kinkakuji']['stockage'], 'calendrierOuvert': json.dumps(list(range(1, 14)))}
# les cinq suivantes (plan-boucles-lieux-2.md), le 21 décembre, les cases 1 à 21 ouvertes
for _nom in ['bc-takachiho', 'bc-tottori', 'bc-gokayama', 'bc-beppu', 'bc-nikko', 'bc-nikko-fiche']:
    PLANS[_nom] = {'scripts': ['calendrier/plans.js', 'calendrier/boucles.js'], 'jour': '2026-12-21T10:30:00', 'date': '2026-12-21',
                   'heure': '10:30', 'stockage': {'calendrierOuvert': json.dumps(list(range(1, 22))), 'langue': 'en', 'appliInstallee': '1'}}
KUSSHARO = '7702565933654592790'  # la vidéo TikTok du lac Kussharo
NAGORO = '7671004930932477206'  # la vidéo TikTok de Nagoro
NIKKO = '7660618241433193750'  # la vidéo TikTok de Nikkō Tōshō-gū
EXTRAITS = {KUSSHARO: PUBLIC / 'extraits' / 'kussharo.mp4', NAGORO: PUBLIC / 'extraits' / 'nagoro.mp4',
            NIKKO: PUBLIC / 'extraits' / 'nikko.mp4'}
# jeu.js changé pendant les prises (comme outils/video/jeu/rushes.py) : les lieux de la partie posés par le film
# (window.__LIEUX_JEU) ; sans eux, le tirage au sort habituel.
CHANGES_JEU = [('function choisirLieux(credits, noel = etat?.noel) {',
                'function choisirLieux(credits, noel = etat?.noel) { if (window.__LIEUX_JEU) return window.__LIEUX_JEU.map((id) => lieux().find((l) => l.id === id));')]

# Avant tout autre script de la page (donc avant ralenti.js, qui lit Date.now) : l'horloge au jour voulu. La prise peut changer
# de jour (__jourSuivant(j) : new Date() passe au j décembre, puis la carte refait ce qu'elle fait chaque minute, dont
# majNoel : le calendrier et ses décorations suivent le jour, comme à minuit chez un visiteur). Le saut de jours passe par le
# constructeur, pas par Date.now : ralenti.js remplace Date.now par son horloge ralentie, partie de la valeur du moment.
DATE = """(() => {
  const D = Date, depart = '%s';
  const decalage = new D(depart).getTime() - D.now();
  let plus = 0; // les jours passés depuis le départ (__jourSuivant) : seulement pour new Date(), que lit le calendrier (noel.js)
  class Jour extends D {
    constructor(...a) { if (a.length) super(...a); else super(Jour.now() + plus); }
    static now() { return D.now() + decalage; }
  }
  window.Date = Jour;
  const si = window.setInterval;
  const chaqueMinute = [];
  window.setInterval = function (f, d, ...a) { if (d >= 60000 && typeof f === 'function') chaqueMinute.push(f); return si.call(this, f, d, ...a); };
  window.__jourSuivant = (j) => {
    plus = new D(`2026-12-${String(j).padStart(2, '0')}${depart.slice(10)}`).getTime() - new D(depart).getTime();
    chaqueMinute.forEach((f) => { try { f(); } catch (e) { console.warn(e); } });
  };
})();"""


class Contexte:
    """Un contexte du moteur, sans sa route de config.js : pour couper Halloween, il y change *chaque* « public: true » en
    false (str.replace de Python), donc Noël aussi. Le 15 décembre, Halloween est fini de toute façon."""

    def __init__(self, ctx):
        self._ctx = ctx

    def route(self, motif, *args, **kwargs):
        if motif != '**/config.js':
            self._ctx.route(motif, *args, **kwargs)

    def __getattr__(self, nom):
        return getattr(self._ctx, nom)


def changer_jeu(route):
    r = route.fetch()
    texte = r.text()
    for avant, apres in CHANGES_JEU:
        assert avant in texte, f'jeu.js : introuvable : {avant}'
        texte = texte.replace(avant, apres, 1)
    route.fulfill(response=r, body=texte)


class Navigateur:
    """Le navigateur, dont chaque contexte reçoit d'abord l'horloge du jour voulu (le moteur commun reste tel quel), les lieux de la
    partie posés par le film et le faux lecteur TikTok (au ralenti du tournage)."""

    def __init__(self, nav):
        self.nav = nav
        self.jour = JOUR
        self.facteur = 0.1

    def new_context(self, **options):
        ctx = self.nav.new_context(**options)
        ctx.add_init_script(DATE % self.jour)
        ctx.route('**/jeu.js', changer_jeu)
        self.positions = []
        ctx.on('console', self.console)
        brancher_extraits(ctx, {k: f for k, f in EXTRAITS.items() if f.exists()}, self.facteur)
        return Contexte(ctx)

    def console(self, m):
        if m.text.startswith('LIEUX'):
            print('  page :', m.text, flush=True)
        elif m.text.startswith('POS '):
            self.positions.append(json.loads(m.text[4:]))


def main():
    brouillon = '--brouillon' in sys.argv
    sortie = PUBLIC / ('rushes-brouillon' if brouillon else 'rushes')
    noms = [a for a in sys.argv[1:] if not a.startswith('--')] or list(PLANS)
    with sync_playwright() as pw:
        nav = pw.chromium.launch(channel='msedge', headless=True,
                                 args=['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
        n = Navigateur(nav)
        for nom in noms:
            reglages = {**COMMUN, **PLANS[nom], 'sortie': sortie}
            n.jour = reglages.get('jour', JOUR)
            n.facteur = 0.4 if brouillon else 0.1
            if brouillon:
                tourner(n, nom, reglages, vertical=True, facteur=0.4, ips=15)
                subprocess.run([ffmpeg(), '-hide_banner', '-loglevel', 'error', '-y', '-i', str(sortie / f'{nom}.mp4'),
                                '-vf', 'fps=2,scale=216:384,tile=9x4', '-frames:v', '1', str(sortie / f'{nom}-planche.jpg')], check=True)
            else:
                tourner(n, nom, reglages, vertical=True, ips=60)
            if n.positions:
                # [t, {lieu: [x, y]}] dans l'ordre du temps ; x, y en px de la vidéo (CSS × échelle)
                k = reglages['echelle']
                pos = sorted({p[0]: p for p in n.positions}.values(), key=lambda p: p[0])
                print(f'  {len(pos)} positions lues', flush=True)
                # une position par image de la vidéo (60 images/s), interpolée entre les deux relevés qui l'encadrent ;
                # {lieu: [[x, y], ...]} en px de la vidéo (CSS × échelle)
                images, j = {}, 0
                for i in range(int(pos[-1][0] * 60) + 1):
                    ti = i / 60
                    while j + 2 < len(pos) and pos[j + 1][0] <= ti:
                        j += 1
                    (t0, p0), (t1, p1) = pos[j], pos[min(j + 1, len(pos) - 1)]
                    u = 0 if t1 <= t0 else max(0, min(1, (ti - t0) / (t1 - t0)))
                    for lieu in p0:
                        images.setdefault(lieu, []).append([round((p0[lieu][c] + (p1[lieu][c] - p0[lieu][c]) * u) * k, 1) for c in (0, 1)])
                (sortie / f'{nom}-positions.json').write_text(json.dumps({'ips': 60, 'lieux': images}), encoding='utf-8')
                print(f'  → {sortie / (nom + "-positions.json")}', flush=True)
        nav.close()


if __name__ == '__main__':
    sys.exit(main())
