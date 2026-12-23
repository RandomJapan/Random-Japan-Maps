"""Fabrique les trois vidéos « sans voiture » finies (9:16, 60 images/s) dans videos/carte/SansVoiture/ (plan.md).
    python outils/video/sansvoiture/finir.py [ine nachi shimonada]        # images, sons, miniature
    python outils/video/sansvoiture/finir.py son [ine nachi shimonada]    # seulement le son (sur les images déjà rendues)
    … pret : sans refaire le paquet de Remotion (90 s), quand ni le code ni public/ n'ont changé depuis
Les images sont rendues une seule fois ; trois sons : la voix et la musique (la version à publier), sans la musique (pour un son
TikTok), sans la voix. Comme les autres vidéos : −20 LUFS, BT.709 plage TV (les outils de ../calendrier/finir.py).
"""
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'calendrier'))
import finir as base  # noqa: E402

RACINE = Path(__file__).resolve().parents[3]
SORTIE, OUT = RACINE / 'videos/carte/SansVoiture', base.MONTAGE / 'out'
PAQUET = 'out/paquet'  # un seul paquet pour tous les rendus : lancés en même temps, ils se gênaient en le fabriquant chacun
VERSIONS = {'': {'bgm': True, 'voix': True}, '-sans-musique': {'bgm': False, 'voix': True}, '-sans-voix': {'bgm': True, 'voix': False}}
OPTIONS = ['--concurrency=4', '--timeout=120000', '--offthreadvideo-cache-size-in-bytes=1500000000', '--log=error']


def faire(video, son_seul):
    comp, nom = 'SansVoiture' + video.capitalize(), f'{video}-sans-voiture'
    images, sons = OUT / f'{nom}-images.mp4', {}
    if not son_seul:
        base.npx('render', PAQUET, comp, str(images), '--codec=h264', '--crf=12', '--muted', *OPTIONS)
        base.npx('still', PAQUET, f'Miniature{comp}', str(SORTIE / f'{nom}-miniature.jpg'), '--image-format=jpeg', '--jpeg-quality=92', '--log=error')
    for v, props in VERSIONS.items():
        p, sons[v] = OUT / f'props-{nom}{v}.json', OUT / f'{nom}{v}.wav'
        p.write_text(json.dumps(props), encoding='utf-8')
        base.npx('render', PAQUET, comp, str(sons[v]), '--codec=wav', f'--props={p}', *OPTIONS)
    gain = base.CIBLE - base.volume(sons[''])  # la version complète fixe le gain ; la version sans musique prend le même
    for v, f in sons.items():
        sortie = SORTIE / ('autres-versions' if v else '') / f'{nom}{v}.mp4'
        sortie.parent.mkdir(exist_ok=True)
        base.finir(images, sortie, base.CIBLE - base.volume(f) if v == '-sans-voix' else gain, f)
    (SORTIE / 'apercus').mkdir(exist_ok=True)
    subprocess.run([base.ffmpeg(), '-v', 'error', '-y', '-i', str(SORTIE / f'{nom}.mp4'), '-vf', 'scale=720:1280:flags=lanczos', '-c:v', 'libx264',
                    '-crf', '21', '-preset', 'slow', '-c:a', 'copy', '-movflags', '+faststart', str(SORTIE / 'apercus' / f'{nom}.mp4')], check=True)
    print('→', SORTIE / f'{nom}.mp4', f'(gain {gain:+.1f} dB)', flush=True)


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    base.SORTIE = RACINE / 'videos/carte/calendrier'  # les fichiers temporaires de Remotion, sur D:
    if 'pret' not in sys.argv[1:]:
        base.npx('bundle', '--out-dir=' + PAQUET, '--log=error')
    choix = [a for a in sys.argv[1:] if a not in ('son', 'pret')] or ['ine', 'nachi', 'shimonada']
    with ThreadPoolExecutor(3) as ex:
        list(ex.map(lambda v: faire(v, 'son' in sys.argv[1:]), choix))


if __name__ == '__main__':
    main()
